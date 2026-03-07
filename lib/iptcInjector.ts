/**
 * IPTC IIM (Information Interchange Model) injector for JPEG images.
 *
 * Writes metadata into the APP13 (0xFF 0xED) segment using the
 * Photoshop 3.0 / IPTC-NAA standard so that CMS systems, search
 * engines, and stock platforms can read them independently of EXIF.
 *
 * Record 2 (Application Record) datasets used:
 *   05  ObjectName       → Title      (max 64 chars)
 *   25  Keywords         → Tags       (one dataset per keyword)
 *   116 CopyrightNotice  → Copyright  (max 128 chars)
 *   120 Caption/Abstract → Description (max 2000 chars)
 */

import { SEOMetadata } from '@/types';

// ─── helpers ────────────────────────────────────────────────────────────────

function concat(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

/**
 * Encode a single IPTC IIM dataset.
 * Format: 0x1C | record | dataset | lenHi | lenLo | value
 */
function encodeDataset(record: number, dataset: number, value: string): Uint8Array {
  const encoded = new TextEncoder().encode(value);
  const header = new Uint8Array(5);
  header[0] = 0x1c; // IPTC tag marker
  header[1] = record;
  header[2] = dataset;
  header[3] = (encoded.length >> 8) & 0xff;
  header[4] = encoded.length & 0xff;
  return concat(header, encoded);
}

// ─── public API ─────────────────────────────────────────────────────────────

/**
 * Build a complete JPEG APP13 segment containing IPTC-NAA data.
 * The segment is wrapped in a Photoshop 3.0 / 8BIM resource block
 * so that all compliant readers can parse it.
 */
export function buildIPTCSegment(metadata: SEOMetadata): Uint8Array {
  const datasets: Uint8Array[] = [];

  // ObjectName (Title) – dataset 5, max 64 chars
  if (metadata.title) {
    datasets.push(encodeDataset(2, 5, metadata.title.slice(0, 64)));
  }

  // Caption/Abstract (Description) – dataset 120, max 2000 chars
  if (metadata.description) {
    datasets.push(encodeDataset(2, 120, metadata.description.slice(0, 2000)));
  }

  // Keywords – dataset 25, repeatable, max 64 chars each
  for (const kw of metadata.tags) {
    if (kw.trim()) {
      datasets.push(encodeDataset(2, 25, kw.trim().slice(0, 64)));
    }
  }

  // By-line (Author/Creator) – dataset 80, max 32 chars
  // Read by Google Images, stock platforms, and CMS systems as dc:creator
  if (metadata.author) {
    datasets.push(encodeDataset(2, 80, metadata.author.slice(0, 32)));
  }

  // CopyrightNotice – dataset 116, max 128 chars
  if (metadata.copyright) {
    datasets.push(encodeDataset(2, 116, metadata.copyright.slice(0, 128)));
  }

  if (datasets.length === 0) return new Uint8Array(0);

  const iptcData = concat(...datasets);

  // ── Photoshop 3.0 wrapper ─────────────────────────────────────────────────
  // Header: "Photoshop 3.0\0"
  const ps3Header = new TextEncoder().encode('Photoshop 3.0\0');

  // 8BIM resource block
  const bim = new Uint8Array([0x38, 0x42, 0x49, 0x4d]); // "8BIM"
  const resourceId = new Uint8Array([0x04, 0x04]);        // IPTC-NAA
  const resourceName = new Uint8Array([0x00, 0x00]);      // empty Pascal string (even)

  // Data length: 4-byte big-endian
  const dataLen = new Uint8Array(4);
  new DataView(dataLen.buffer).setUint32(0, iptcData.length, false);

  // Pad to even byte boundary
  const padding = iptcData.length % 2 === 1 ? new Uint8Array([0x00]) : new Uint8Array(0);

  const resourceBlock = concat(bim, resourceId, resourceName, dataLen, iptcData, padding);
  const app13Content = concat(ps3Header, resourceBlock);

  // ── APP13 segment header ──────────────────────────────────────────────────
  // Total length field includes its own 2 bytes but NOT the 0xFF 0xED marker.
  const segmentLength = app13Content.length + 2;
  const segHeader = new Uint8Array([
    0xff,
    0xed,
    (segmentLength >> 8) & 0xff,
    segmentLength & 0xff,
  ]);

  return concat(segHeader, app13Content);
}

/**
 * Remove any existing APP13 (0xFF 0xED) segments from a JPEG binary buffer.
 * This avoids duplicate IPTC blocks when re-injecting.
 */
function removeExistingAPP13(bytes: Uint8Array): Uint8Array {
  const kept: Uint8Array[] = [];
  let i = 0;

  // Keep SOI (first 2 bytes)
  if (bytes.length < 2) return bytes;
  kept.push(bytes.slice(0, 2));
  i = 2;

  while (i < bytes.length - 1) {
    if (bytes[i] !== 0xff) {
      // Raw scan data (after SOS) – keep everything to end
      kept.push(bytes.slice(i));
      break;
    }

    const marker = bytes[i + 1];

    // EOI or SOS – keep from here to end
    if (marker === 0xd9 || marker === 0xda) {
      kept.push(bytes.slice(i));
      break;
    }

    // Markers without a length field (standalone)
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7)) {
      kept.push(bytes.slice(i, i + 2));
      i += 2;
      continue;
    }

    if (i + 3 >= bytes.length) break;
    const segLen = (bytes[i + 2] << 8) | bytes[i + 3];

    if (marker === 0xed) {
      // APP13 – discard
      i += 2 + segLen;
      continue;
    }

    // Keep every other segment
    kept.push(bytes.slice(i, i + 2 + segLen));
    i += 2 + segLen;
  }

  const total = kept.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const k of kept) {
    out.set(k, offset);
    offset += k.length;
  }
  return out;
}

/**
 * Find the byte offset right after all leading APP segments (APP0–APP15)
 * so we can insert APP13 in the correct position (after APP1/EXIF, before DQT).
 */
function findInsertPosition(bytes: Uint8Array): number {
  let i = 2; // skip SOI

  while (i < bytes.length - 3) {
    if (bytes[i] !== 0xff) break;
    const marker = bytes[i + 1];
    // APP0-APP15 range: 0xE0–0xEF
    if (marker < 0xe0 || marker > 0xef) break;
    const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
    i += 2 + segLen;
  }

  return i;
}

/**
 * Inject IPTC metadata into a JPEG data URL and return the updated data URL.
 * Existing APP13 segments are replaced to avoid duplicates.
 */
export function injectIPTCIntoJpeg(jpegDataUrl: string, metadata: SEOMetadata): string {
  // ── decode ────────────────────────────────────────────────────────────────
  const base64Part = jpegDataUrl.split(',')[1];
  const binaryStr = atob(base64Part);
  const original = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    original[i] = binaryStr.charCodeAt(i);
  }

  // ── remove old APP13, build segment, find insert point ───────────────────
  const cleaned = removeExistingAPP13(original);
  const iptcSegment = buildIPTCSegment(metadata);
  const insertPos = findInsertPosition(cleaned);

  // ── splice in ─────────────────────────────────────────────────────────────
  const result = new Uint8Array(cleaned.length + iptcSegment.length);
  result.set(cleaned.slice(0, insertPos), 0);
  result.set(iptcSegment, insertPos);
  result.set(cleaned.slice(insertPos), insertPos + iptcSegment.length);

  // ── encode back ──────────────────────────────────────────────────────────
  let out = '';
  for (let i = 0; i < result.length; i++) {
    out += String.fromCharCode(result[i]);
  }
  return 'data:image/jpeg;base64,' + btoa(out);
}
