'use client';

import { useState, useEffect } from 'react';

interface AuthorInputProps {
  value: string;
  onChange: (value: string) => void;
}

type Platform = 'etsy' | 'pinterest' | 'website' | 'custom';

interface PlatformConfig {
  id: Platform;
  label: string;
  icon: string;
  placeholder: string;
  prefix: string;
  suffix: string;
  hint: string;
  example: string;
}

const PLATFORMS: PlatformConfig[] = [
  {
    id: 'etsy',
    label: 'Etsy Shop',
    icon: '🛍️',
    placeholder: 'MyShopName',
    prefix: '',
    suffix: ' on Etsy',
    hint: 'Shop name as it appears on Etsy',
    example: 'HandmadeByAmal on Etsy',
  },
  {
    id: 'pinterest',
    label: 'Pinterest',
    icon: '📌',
    placeholder: 'yourhandle',
    prefix: '@',
    suffix: ' on Pinterest',
    hint: 'Your Pinterest username',
    example: '@mystore on Pinterest',
  },
  {
    id: 'website',
    label: 'Website',
    icon: '🌐',
    placeholder: 'example.com',
    prefix: '',
    suffix: '',
    hint: 'Your domain name',
    example: 'mystore.com',
  },
  {
    id: 'custom',
    label: 'Custom',
    icon: '✏️',
    placeholder: 'Your name or brand',
    prefix: '',
    suffix: '',
    hint: 'Any name you want to appear as creator',
    example: 'John Doe Photography',
  },
];

const STORAGE_KEY = 'author_config';

interface StoredConfig {
  platform: Platform;
  handle: string;
  remember: boolean;
}

export default function AuthorInput({ value, onChange }: AuthorInputProps) {
  const [platform, setPlatform] = useState<Platform>('etsy');
  const [handle, setHandle] = useState('');
  const [remember, setRemember] = useState(false);

  // ── Load from localStorage on mount ─────────────────────────────────────
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved: StoredConfig = JSON.parse(raw);
      if (!saved.remember) return;

      setPlatform(saved.platform);
      setHandle(saved.handle);
      setRemember(true);

      // Rebuild the full author string
      const cfg = PLATFORMS.find((p) => p.id === saved.platform)!;
      const full = buildAuthor(cfg, saved.handle);
      onChange(full);
    } catch {
      /* ignore corrupt data */
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const buildAuthor = (cfg: PlatformConfig, raw: string): string => {
    if (!raw.trim()) return '';
    const cleaned = raw.trim();
    const withPrefix = cfg.prefix && !cleaned.startsWith(cfg.prefix)
      ? cfg.prefix + cleaned
      : cleaned;
    return withPrefix + cfg.suffix;
  };

  const handlePlatformChange = (p: Platform) => {
    setPlatform(p);
    const cfg = PLATFORMS.find((x) => x.id === p)!;
    const full = buildAuthor(cfg, handle);
    onChange(full);
    if (remember) save(p, handle);
  };

  const handleHandleChange = (raw: string) => {
    setHandle(raw);
    const cfg = PLATFORMS.find((x) => x.id === platform)!;
    const full = buildAuthor(cfg, raw);
    onChange(full);
    if (remember) save(platform, raw);
  };

  const handleRememberChange = (checked: boolean) => {
    setRemember(checked);
    if (checked) {
      save(platform, handle);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const save = (p: Platform, h: string) => {
    const data: StoredConfig = { platform: p, handle: h, remember: true };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  };

  const activeCfg = PLATFORMS.find((p) => p.id === platform)!;
  const preview = buildAuthor(activeCfg, handle);

  return (
    <div className="bg-card rounded-lg p-6 border border-gray-800">
      <h2 className="text-lg font-semibold mb-1 text-white">Author / Creator</h2>
      <p className="text-xs text-gray-500 mb-4">
        Written to EXIF Artist · IPTC By-line · XMP dc:creator — read by Google Images &amp; stock platforms
      </p>

      {/* ── Platform selector ── */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {PLATFORMS.map((p) => (
          <button
            key={p.id}
            onClick={() => handlePlatformChange(p.id)}
            className={`py-2 px-2 rounded-lg border text-sm font-medium transition-all flex flex-col items-center gap-1 ${
              platform === p.id
                ? 'bg-accent/20 border-accent text-white'
                : 'bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500'
            }`}
          >
            <span className="text-lg">{p.icon}</span>
            <span className="text-xs">{p.label}</span>
          </button>
        ))}
      </div>

      {/* ── Handle input ── */}
      <div className="mb-3">
        <label className="block text-sm text-gray-400 mb-2">
          {activeCfg.label} name
        </label>
        <div className="flex items-center gap-0">
          {activeCfg.prefix && (
            <span className="px-3 py-3 bg-gray-800 border border-r-0 border-gray-700 rounded-l-lg text-gray-400 text-sm">
              {activeCfg.prefix}
            </span>
          )}
          <input
            type="text"
            value={handle}
            onChange={(e) => handleHandleChange(e.target.value)}
            placeholder={activeCfg.placeholder}
            className={`flex-1 px-4 py-3 bg-gray-900 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent ${
              activeCfg.prefix ? 'rounded-r-lg' : 'rounded-lg'
            }`}
          />
        </div>
        <p className="text-xs text-gray-600 mt-1">{activeCfg.hint}</p>
      </div>

      {/* ── Preview ── */}
      {preview ? (
        <div className="mb-4 px-3 py-2 bg-gray-900/60 border border-gray-700 rounded-lg flex items-center gap-2">
          <span className="text-xs text-gray-500">Preview:</span>
          <span className="text-sm text-accent font-mono">{preview}</span>
        </div>
      ) : (
        <div className="mb-4 px-3 py-2 bg-gray-900/30 border border-dashed border-gray-700 rounded-lg">
          <span className="text-xs text-gray-600">e.g. {activeCfg.example}</span>
        </div>
      )}

      {/* ── Remember checkbox ── */}
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="rememberAuthor"
          checked={remember}
          onChange={(e) => handleRememberChange(e.target.checked)}
          className="w-4 h-4 rounded border-gray-700 bg-gray-900 text-accent focus:ring-accent"
        />
        <label htmlFor="rememberAuthor" className="text-sm text-gray-400">
          Remember in this browser
        </label>
        <span className="text-xs text-gray-600 ml-1">🔒 stays local</span>
      </div>
    </div>
  );
}
