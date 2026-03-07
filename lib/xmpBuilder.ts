/**
 * XMP (Extensible Metadata Platform) packet builder.
 *
 * Generates an XMP/XML document compatible with:
 *   - Windows Explorer Details tab (reads dc:title, photoshop:Headline,
 *     dc:subject, dc:rights, dc:description)
 *   - Adobe products, CMS systems, stock platforms
 *
 * Namespaces used:
 *   dc          → http://purl.org/dc/elements/1.1/        (Dublin Core)
 *   photoshop   → http://ns.adobe.com/photoshop/1.0/      (Photoshop)
 *   xmpRights   → http://ns.adobe.com/xap/1.0/rights/    (Rights)
 */

import { SEOMetadata } from '@/types';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Build a complete XMP XML packet string for the given metadata.
 *
 * Windows Explorer Details field → XMP property mapping:
 *   Title        → dc:title                (Alt/x-default)
 *   Subject      → photoshop:Headline      (plain string)
 *   Tags         → dc:subject              (Bag of strings)
 *   Comments     → dc:description          (Alt/x-default)
 *   Copyright    → dc:rights + xmpRights:WebStatement
 */
export function buildXMPPacket(metadata: SEOMetadata): string {
  const title       = escapeXml(metadata.title       || '');
  const description = escapeXml(metadata.description || '');
  const copyright   = escapeXml(metadata.copyright   || '');
  const subject     = escapeXml(metadata.subject      || metadata.title || '');
  const author      = escapeXml(metadata.author       || '');

  const kwItems = metadata.tags
    .filter(t => t.trim())
    .map(t => `          <rdf:li>${escapeXml(t.trim())}</rdf:li>`)
    .join('\n');

  return `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="XMP Core 6.0">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about=""
      xmlns:dc="http://purl.org/dc/elements/1.1/"
      xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"
      xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/">

      <!-- Title: Windows "Title" field -->
      <dc:title>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${title}</rdf:li>
        </rdf:Alt>
      </dc:title>

      <!-- Headline: Windows "Subject" field -->
      <photoshop:Headline>${subject}</photoshop:Headline>

      <!-- Description: Windows "Comments" field -->
      <dc:description>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${description}</rdf:li>
        </rdf:Alt>
      </dc:description>

      <!-- Keywords: Windows "Tags" field -->
${kwItems ? `      <dc:subject>
        <rdf:Bag>
${kwItems}
        </rdf:Bag>
      </dc:subject>` : ''}

      <!-- Author/Creator: Google Images + stock platforms read this -->
${author ? `      <dc:creator>
        <rdf:Seq>
          <rdf:li>${author}</rdf:li>
        </rdf:Seq>
      </dc:creator>

      <photoshop:Credit>${author}</photoshop:Credit>` : ''}

      <!-- Copyright -->
      <dc:rights>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${copyright}</rdf:li>
        </rdf:Alt>
      </dc:rights>
      <xmpRights:WebStatement>${copyright}</xmpRights:WebStatement>

    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}

/** Encode an XMP packet to a UTF-8 Uint8Array. */
export function encodeXMP(metadata: SEOMetadata): Uint8Array {
  return new TextEncoder().encode(buildXMPPacket(metadata));
}
