import { X } from 'lucide-react';
import {
  CHARACTERS,
  type CharacterId,
} from '../game/characters';
import { PixelCharacterPortrait } from './PixelCharacterPortrait';

interface WardrobeModalProps {
  selectedId: CharacterId;
  onSelect: (id: CharacterId) => void;
  onClose: () => void;
}

export function WardrobeModal({
  selectedId,
  onSelect,
  onClose,
}: WardrobeModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wardrobe-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04100a]/86 p-4"
    >
      <div className="w-full max-w-xl bg-[#0a2216] border-2 border-[#266043] p-5 sm:p-6 shadow-[0_0_0_1px_rgba(92,212,152,0.18),8px_8px_0_#030c08] max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between gap-4 pb-3 mb-4 border-b border-[#1d4b34]">
          <div>
            <div className="text-[11px] font-mono-num uppercase tracking-[0.18em] text-[#96e3bd]">
              Langley Locker
            </div>
            <h2
              id="wardrobe-modal-title"
              className="font-pixel text-base sm:text-lg text-white tracking-wide mt-0.5"
            >
              OTTO, PRINCIPALS &amp; STAFF
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close character wardrobe"
            className="w-9 h-9 flex items-center justify-center bg-[#06170f] border-2 border-[#5cd498] text-white hover:bg-[#123a26] cursor-pointer font-mono-num font-bold"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#9cdcbc] mb-4">
          Pick your Saxon. Anyone other than Otto brings Pixel Otto along as your companion.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1">
          {CHARACTERS.map((char) => {
            const isSelected = char.id === selectedId;
            return (
              <button
                key={char.id}
                type="button"
                data-character-id={char.id}
                onClick={() => onSelect(char.id)}
                className={`p-3.5 text-left border-2 transition-all flex items-center gap-3.5 cursor-pointer ${
                  isSelected
                    ? 'bg-[#103523] border-[#5cd498] shadow-[inset_0_0_0_1px_rgba(92,212,152,0.28)]'
                    : 'bg-[#081a11] border-[#1d4b34] hover:border-[#fde047]/70 hover:bg-[#0c291b]'
                }`}
              >
                <div className="w-20 h-[5.5rem] shrink-0 bg-[#05120c] border border-[#1d4b34] flex items-center justify-center">
                  <PixelCharacterPortrait characterId={char.id} size={52} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-xs text-white truncate">
                      {char.name}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono-num uppercase tracking-wider text-[#fde047] mt-0.5">
                    {char.role} · {char.era}
                  </div>
                  <div className="text-[11px] text-[#8dccac] mt-1 truncate">
                    {char.accessoryLabel}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
