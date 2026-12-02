import { Calendar, Layers, Play, X } from 'lucide-react';
import type { PromptCategory } from '../data/langleyQuestions';
import {
  getDailyNumber,
  getDateKeyDaysAgo,
  type DailyHistoryMap,
  metersToYards,
} from '../game/engine';

interface ArchiveAndPacksModalProps {
  tab: 'archive' | 'packs';
  todayKey: string;
  history: DailyHistoryMap;
  onStartArchive: (archiveDateKey: string) => void;
  onStartPack: (category: PromptCategory | 'All') => void;
  onSwitchTab: (tab: 'archive' | 'packs') => void;
  onClose: () => void;
}

const PACK_OPTIONS: Array<{
  category: PromptCategory | 'All';
  title: string;
  subtitle: string;
}> = [
  {
    category: 'All',
    title: 'ALL LANGLEY VAULT',
    subtitle: 'Full shuffle across principals, coaches, clubs, courses, & lore',
  },
  {
    category: 'Teachers',
    title: 'FACULTY & SPONSORS',
    subtitle: 'Department chairs, orchestra & band directors, and club advisors',
  },
  {
    category: 'Athletics',
    title: 'SAXONS ATHLETICS',
    subtitle: 'VHSL varsity sports, coaches, and Virginia state championship banners',
  },
  {
    category: 'Clubs',
    title: 'CLUBS & HONOR SOCIETIES',
    subtitle: 'Team 611 Robotics, Model UN, Science Olympiad, HOSA & service orgs',
  },
  {
    category: 'Courses',
    title: 'COURSES & FINE ARTS',
    subtitle: 'AP Capstone sequences, world languages, & Saxon Stage ensembles',
  },
  {
    category: 'Traditions',
    title: 'PRINCIPALS & LANDMARKS',
    subtitle: '1965–present principals, Chain Bridge Cup, alumni, & 6520 Georgetown Pike',
  },
  {
    category: 'Community',
    title: 'MCLEAN & NOVA',
    subtitle: 'Fairfax County schools, Potomac bridges, and landmarks near Georgetown Pike',
  },
  {
    category: 'School Life',
    title: 'SCHOOL LIFE',
    subtitle: 'Band instruments, school spaces, and everyday high school trivia',
  },
];

export function ArchiveAndPacksModal({
  tab,
  todayKey,
  history,
  onStartArchive,
  onStartPack,
  onSwitchTab,
  onClose,
}: ArchiveAndPacksModalProps) {
  const archiveDates = Array.from({ length: 14 }, (_, idx) =>
    getDateKeyDaysAgo(todayKey, idx + 1),
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="archive-packs-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04100a]/86 p-4"
    >
      <div className="w-full max-w-lg bg-[#0a2216] border-2 border-[#266043] p-5 sm:p-6 shadow-[0_0_0_1px_rgba(92,212,152,0.18),8px_8px_0_#030c08] max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between gap-4 pb-3 mb-4 border-b border-[#1d4b34]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSwitchTab('archive')}
              className={`px-3 py-1.5 font-mono-num text-xs font-bold tracking-wider uppercase border flex items-center gap-1.5 cursor-pointer ${
                tab === 'archive'
                  ? 'bg-[#103523] border-[#5cd498] text-[#96e3bd]'
                  : 'bg-[#06170f] border-[#1d4b34] text-[#8dccac] hover:text-white'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              ARCHIVE
            </button>
            <button
              type="button"
              onClick={() => onSwitchTab('packs')}
              className={`px-3 py-1.5 font-mono-num text-xs font-bold tracking-wider uppercase border flex items-center gap-1.5 cursor-pointer ${
                tab === 'packs'
                  ? 'bg-[#103523] border-[#fde047] text-[#fde047]'
                  : 'bg-[#06170f] border-[#1d4b34] text-[#8dccac] hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              THEMED PACKS
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 flex items-center justify-center bg-[#06170f] border-2 border-[#5cd498] text-white hover:bg-[#123a26] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2 id="archive-packs-title" className="sr-only">
          {tab === 'archive' ? 'Daily Run Archive' : 'Themed Packs'}
        </h2>

        {tab === 'archive' ? (
          <div className="space-y-2 overflow-y-auto pr-1">
            {archiveDates.map((dKey) => {
              const num = getDailyNumber(dKey);
              const saved = history[dKey];
              return (
                <button
                  key={dKey}
                  type="button"
                  onClick={() => onStartArchive(dKey)}
                  className="w-full p-3.5 bg-[#081a11] border border-[#1d4b34] hover:border-[#5cd498] hover:bg-[#0c291b] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div>
                    <div className="font-pixel text-xs text-white">
                      RUN #{num}
                    </div>
                    <div className="text-[11px] font-mono-num text-[#7ec09f] mt-0.5">
                      {dKey}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {saved ? (
                      <span className="font-mono-num text-xs font-bold text-[#fde047]">
                        {metersToYards(saved.totalDepth).toLocaleString()} yds ({saved.totalPoints} pts)
                      </span>
                    ) : (
                      <span className="font-mono-num text-[11px] uppercase tracking-wider text-[#5cd498]">
                        UNPLAYED
                      </span>
                    )}
                    <Play className="w-3.5 h-3.5 text-[#96e3bd]" />
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5 overflow-y-auto pr-1">
            {PACK_OPTIONS.map((pack) => (
              <button
                key={pack.category}
                type="button"
                onClick={() => onStartPack(pack.category)}
                className="w-full p-3.5 bg-[#081a11] border border-[#1d4b34] hover:border-[#fde047] hover:bg-[#0c291b] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="font-pixel text-xs text-[#fde047]">
                    {pack.title}
                  </div>
                  <div className="text-xs text-[#9cdcbc] mt-1">
                    {pack.subtitle}
                  </div>
                </div>
                <Play className="w-4 h-4 text-[#fde047] shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
