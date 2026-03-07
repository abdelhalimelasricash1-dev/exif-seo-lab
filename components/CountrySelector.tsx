'use client';

import { CountryCode } from '@/types';
import { countryConfigs } from '@/lib/countryConfigs';

interface CountrySelectorProps {
  selectedCountry: CountryCode | null;
  onSelect: (code: CountryCode) => void;
  customCity: string;
  onCustomCityChange: (city: string) => void;
}

const countryList: CountryCode[] = ['IT', 'SA', 'MA', 'ES', 'FR', 'US', 'DE', 'AE'];

export default function CountrySelector({
  selectedCountry,
  onSelect,
  customCity,
  onCustomCityChange,
}: CountrySelectorProps) {
  const selectedConfig = selectedCountry ? countryConfigs[selectedCountry] : null;

  return (
    <div className="bg-card rounded-lg p-6 border border-gray-800">
      <h2 className="text-lg font-semibold mb-4 text-white">Step 2: Target Country</h2>
      
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        {countryList.map((code) => {
          const config = countryConfigs[code];
          const isSelected = selectedCountry === code;
          
          return (
            <button
              key={code}
              onClick={() => onSelect(code)}
              className={`p-3 rounded-lg border transition-all ${
                isSelected
                  ? 'bg-accent/20 border-accent text-white'
                  : 'bg-gray-900 border-gray-700 text-gray-300 hover:border-gray-600'
              }`}
            >
              <span className="text-2xl block mb-1">{config.flag}</span>
              <span className="text-sm font-medium">{config.name}</span>
            </button>
          );
        })}
      </div>

      {selectedConfig && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 bg-gray-800 rounded-full text-xs text-gray-300">
              🔍 {selectedConfig.searchEngine}
            </span>
            <span className="px-3 py-1 bg-gray-800 rounded-full text-xs text-gray-300">
              🗣️ {selectedConfig.language}
            </span>
          </div>
          
          <p className="text-sm text-gray-400 italic">
            💡 {selectedConfig.seoTips}
          </p>

          <div>
            <label className="block text-sm text-gray-400 mb-2">
              Custom city (optional)
            </label>
            <input
              type="text"
              value={customCity}
              onChange={(e) => onCustomCityChange(e.target.value)}
              placeholder={`e.g., ${selectedCountry === 'IT' ? 'Milano' : selectedCountry === 'US' ? 'New York' : selectedCountry === 'FR' ? 'Paris' : 'City name'}`}
              className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            />
          </div>
        </div>
      )}
    </div>
  );
}
