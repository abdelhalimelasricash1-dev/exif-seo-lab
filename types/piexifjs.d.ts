declare module 'piexifjs' {
  // All IFD tag dictionaries are open-ended: piexifjs exposes numeric tag IDs
  // as properties. We type them as Record<string, number> so TypeScript accepts
  // any valid tag name (Artist, GPSLatitude, etc.) without needing an exhaustive list.
  type TagDict = Record<string, number>;

  interface Piexif {
    load: (dataUrl: string) => Record<string, Record<number, unknown>>;
    dump: (exifObj: Record<string, Record<number, unknown>>) => string;
    insert: (exifStr: string, dataUrl: string) => string;
    remove: (dataUrl: string) => string;
    ImageIFD: TagDict;
    ExifIFD: TagDict;
    GPSIFD: TagDict;
    InteropIFD: TagDict;
    GPSHelper: {
      degToDmsRational: (degFloat: number) => [[number, number], [number, number], [number, number]];
      dmsRationalToDeg: (dmsArray: [[number, number], [number, number], [number, number]], ref: string) => number;
    };
  }

  const piexifjs: Piexif;
  export default piexifjs;
}
