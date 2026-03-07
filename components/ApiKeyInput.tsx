'use client';

import { useState, useEffect } from 'react';

interface ApiKeyInputProps {
  value: string;
  onChange: (value: string) => void;
}

export default function ApiKeyInput({ value, onChange }: ApiKeyInputProps) {
  const [showKey, setShowKey] = useState(false);
  const [rememberKey, setRememberKey] = useState(false);

  useEffect(() => {
    const savedKey = localStorage.getItem('groq_api_key');
    if (savedKey) {
      onChange(savedKey);
      setRememberKey(true);
    }
  }, [onChange]);

  const handleKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    
    if (rememberKey) {
      localStorage.setItem('groq_api_key', newValue);
    }
  };

  const handleRememberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRememberKey(e.target.checked);
    if (e.target.checked) {
      localStorage.setItem('groq_api_key', value);
    } else {
      localStorage.removeItem('groq_api_key');
    }
  };

  return (
    <div className="bg-card rounded-lg p-6 border border-gray-800">
      <h2 className="text-lg font-semibold mb-4 text-white">Step 1: API Key</h2>
      <div className="space-y-4">
        <div>
          <label className="block text-sm text-gray-400 mb-2">
            Your Groq API Key
          </label>
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={value}
              onChange={handleKeyChange}
              placeholder="Enter your Groq API key (gsk_...)"
              className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent pr-12"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
            >
              {showKey ? '👁️' : '👁️‍🗨️'}
            </button>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <a
            href="https://console.groq.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-accent hover:underline"
          >
            Get API key at console.groq.com
          </a>
        </div>
        
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="rememberKey"
            checked={rememberKey}
            onChange={handleRememberChange}
            className="w-4 h-4 rounded border-gray-700 bg-gray-900 text-accent focus:ring-accent"
          />
          <label htmlFor="rememberKey" className="text-sm text-gray-400">
            Remember key in this browser
          </label>
        </div>
        
        <p className="text-sm text-gray-500">🔒 Key stays in your browser only</p>
      </div>
    </div>
  );
}
