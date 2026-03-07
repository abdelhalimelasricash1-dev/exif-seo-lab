/**
 * WebP RIFF metadata injector – simplified & robust version.
 *
 * Receives canvas dimensions from the caller (imageConverter.ts) so we never
 * need to parse the VP8 bitstream.  The only RIFF work we do is:
 *   1. Locate / strip any existing XMP  chunk.
 *   2. Wrap simple VP8 / VP8L in a VP8X extended container.
 *   3. Append the new XMP  chunk.
 *
 * Reference: https://developers.google.com/speed/webp/docs/riff_container
 */

import { SEOMetadata } from '@/types';
import { encodeXMP } from './xmpBuilder';

// ─── RIFF low-level helpers ──────────────────────────────────────────────────

function readU32LE(b: Uint8Array, i: number): number {
  return b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24);
}

function writeU32LE(v: number, b: Uint8Array, i: number): void {
  b[i]     = v & 0xff;
  b[i + 1] = (v >> 8)  & 0xff;
  b[i + 2] = (v >> 16) & 0xff;
  b[i + 3] = (v >> 24) & 0xff;
}

function writeU24LE(v: number, b: Uint8Array, i: number): void {
  b[i]     = v & 0xff;
  b[i + 1] = (v >> 8)  & 0xff;
  b[i + 2] = (v >> 16) & 0xff;
}

function cc4(b: Uint8Array, i: number): string {
  return String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
}

function enc4(s: string): Uint8Array {
  return new Uint8Array([s.charCodeAt(0), s.charCodeAt(1), s.charCodeAt(2), s.charCodeAt(3)]);
}

function join(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, a) => n + a.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}

// ─── Chunk I/O ───────────────────────────────────────────────────────────────

interface RiffChunk { id: string; data: Uint8Array }

/** Read all chunks from a WebP RIFF buffer (skips the 12-byte RIFF/WEBP header). */
function readChunks(buf: Uint8Array): RiffChunk[] {
  const chunks: RiffChunk[] = [];
  let i = 12; // skip RIFF[4] + size[4] + WEBP[4]
  while (i + 8 <= buf.length) {
    const id   = cc4(buf, i);
    const size = readU32LE(buf, i + 4);
    chunks.push({ id, data: buf.slice(i + 8, i + 8 + size) });
    i += 8 + size + (size & 1); // advance past chunk + padding byte
  }
  return chunks;
}

/** Encode a single RIFF chunk: id[4] + size[4-LE] + data + optional pad. */
function writeChunk(id: string, data: Uint8Array): Uint8Array {
  const sz = new Uint8Array(4);
  writeU32LE(data.length, sz, 0);
  const pad = data.length & 1 ? new Uint8Array(1) : new Uint8Array(0);
  return join(enc4(id), sz, data, pad);
}

/** Reassemble chunks into a full WebP RIFF file. */
function assembleWebP(chunks: RiffChunk[]): Uint8Array {
  const body = join(...chunks.map(c => writeChunk(c.id, c.data)));
  const header = new Uint8Array(12);
  enc4('RIFF').forEach((b, i) => (header[i] = b));
  writeU32LE(body.length + 4, header, 4); // RIFF size = body + 'WEBP' (4)
  enc4('WEBP').forEach((b, i) => (header[8 + i] = b));
  return join(header, body);
}

// ─── VP8X chunk builder ──────────────────────────────────────────────────────

/*
 * VP8X flags (32-bit LE, only low byte used):
 *   bit 1 (0x02) = ICC
 *   bit 2 (0x04) = Alpha
 *   bit 3 (0x08) = EXIF
 *   bit 4 (0x10) = XMP
 *   bit 5 (0x20) = Animation
 */
const FLAG_XMP = 0x10;

function makeVP8XData(flags: number, width: number, height: number): Uint8Array {
  const d = new Uint8Array(10);
  writeU32LE(flags, d, 0);          // 4-byte flags field
  writeU24LE(width  - 1, d, 4);     // canvas width  − 1 (24-bit LE)
  writeU24LE(height - 1, d, 7);     // canvas height − 1 (24-bit LE)
  return d;
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Inject XMP metadata into a WebP data URL.
 *
 * @param webpDataUrl  - data URL produced by canvas.toDataURL('image/webp')
 * @param metadata     - SEO metadata to embed
 * @param canvasWidth  - original canvas pixel width  (avoids VP8 bitstream parsing)
 * @param canvasHeight - original canvas pixel height
 */
export function injectXMPIntoWebP(
  webpDataUrl: string,
  metadata: SEOMetadata,
  canvasWidth: number,
  canvasHeight: number,
): string {
  try {
    // ── Decode ──────────────────────────────────────────────────────────────
    const b64 = webpDataUrl.split(',')[1];
    const bin = atob(b64);
    const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);

    if (cc4(buf, 0) !== 'RIFF' || cc4(buf, 8) !== 'WEBP') {
      console.warn('[XMP] Not a valid WebP – skipping injection');
      return webpDataUrl;
    }

    const xmpData   = encodeXMP(metadata);
    const xmpChunk: RiffChunk = { id: 'XMP ', data: xmpData };

    let chunks = readChunks(buf);
    const firstId = chunks[0]?.id ?? '';

    // ── Case 1: already VP8X extended ────────────────────────────────────────
    if (firstId === 'VP8X') {
      // Set XMP flag in the existing VP8X data
      const vp8x = new Uint8Array(chunks[0].data); // copy
      vp8x[0] = vp8x[0] | FLAG_XMP;
      chunks[0] = { id: 'VP8X', data: vp8x };

      // Remove any old XMP  chunk, then push the new one at the end
      chunks = chunks.filter(c => c.id !== 'XMP ');
      chunks.push(xmpChunk);

      return encode(assembleWebP(chunks));
    }

    // ── Case 2: simple VP8 (lossy) or VP8L (lossless) ────────────────────────
    if (firstId === 'VP8 ' || firstId === 'VP8L') {
      const alphaFlag = firstId === 'VP8L' ? 0x04 : 0x00;
      const vp8xChunk: RiffChunk = {
        id  : 'VP8X',
        data: makeVP8XData(FLAG_XMP | alphaFlag, canvasWidth, canvasHeight),
      };

      // New order: VP8X → original image chunk → XMP
      const newChunks: RiffChunk[] = [vp8xChunk, chunks[0], xmpChunk];

      return encode(assembleWebP(newChunks));
    }

    console.warn('[XMP] Unknown first chunk:', firstId, '– skipping');
    return webpDataUrl;

  } catch (err) {
    console.error('[XMP] Injection failed:', err);
    return webpDataUrl;
  }
}

function encode(buf: Uint8Array): string {
  let s = '';
  for (let i = 0; i < buf.length; i++) s += String.fromCharCode(buf[i]);
  return 'data:image/webp;base64,' + btoa(s);
}
