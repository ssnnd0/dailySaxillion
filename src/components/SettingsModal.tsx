import { X } from 'lucide-react';
import type { SaxillionSettings } from '../game/engine';

interface SettingsModalProps {
  settings: SaxillionSettings;
  onToggleSetting: (key: keyof SaxillionSettings) => void;
  onClose: () => void;
}

const SETTING_ROWS: Array<{
  key: keyof SaxillionSettings;
  label: string;
  description: string;
}> = [
  {
    key: 'lowPowerMode',
    label: 'LOW-POWER MODE',
    description: 'Lighter graphics, removes scanlines, and fewer background animations.',
  },
  {
    key: 'colorblindMode',
    label: 'COLORBLIND MODE',
    description: 'Brighter text and distinct markers for rarity tiers.',
  },
  {
    key: 'answerCorrections',
    label: 'ANSWER CORRECTIONS',
    description: 'Preview typo corrections before scoring. Off accepts them immediately.',
  },
  {
    key: 'clearRejected',
    label: 'CLEAR REJECTED ENTRIES',
    description: 'Empty the answer box automatically after an invalid attempt.',
  },
  {
    key: 'cursorTrail',
    label: 'CURSOR TRAIL',
    description: 'A fading green and gold pixel trail that follows your mouse.',
  },
  {
    key: 'shareLink',
    label: 'SHARE LINK',
    description: 'Include a link under your shared run grid results.',
  },
];

export function SettingsModal({
  settings,
  onToggleSetting,
  onClose,
}: SettingsModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04100a]/86 p-4"
    >
      <div className="w-full max-w-md bg-[#0a2216] border-2 border-[#266043] p-5 sm:p-6 shadow-[0_0_0_1px_rgba(92,212,152,0.18),8px_8px_0_#030c08]">
        <div className="flex items-center justify-between gap-4 pb-3 mb-4 border-b border-[#1d4b34]">
          <h2
            id="settings-modal-title"
            className="font-pixel text-base sm:text-lg text-white tracking-wide"
          >
            SETTINGS
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 flex items-center justify-center bg-[#06170f] border-2 border-[#5cd498] text-white hover:bg-[#123a26] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-[#18402c]">
          {SETTING_ROWS.map((row) => {
            const isOn = settings[row.key];
            return (
              <div
                key={row.key}
                className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="font-pixel text-xs text-white tracking-wider">
                    {row.label}
                  </div>
                  <p className="text-xs text-[#88c8a8] mt-1 leading-relaxed">
                    {row.description}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={row.label}
                  data-setting={row.key}
                  onClick={() => onToggleSetting(row.key)}
                  className={`w-16 h-8 shrink-0 p-1 border transition-colors flex items-center cursor-pointer ${
                    isOn
                      ? 'bg-[#0f4229] border-[#5cd498] justify-end shadow-[0_0_10px_rgba(92,212,152,0.28)]'
                      : 'bg-[#06140d] border-[#25553d] justify-start'
                  }`}
                >
                  <span
                    className={`px-2 py-0.5 text-[10px] font-mono-num font-bold tracking-wider ${
                      isOn
                        ? 'bg-[#5cd498] text-[#061b11]'
                        : 'bg-[#5a9276] text-[#091d13]'
                    }`}
                  >
                    {isOn ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
