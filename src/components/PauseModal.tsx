interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
}

export function PauseModal({
  onResume,
  onRestart,
  onQuitToTitle,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04100a]/86 p-4"
    >
      <div className="w-full max-w-sm bg-[#0a2216] border-2 border-[#266043] p-6 shadow-[0_0_0_1px_rgba(92,212,152,0.18),8px_8px_0_#030c08]">
        <h2
          id="pause-modal-title"
          className="font-pixel text-lg text-[#fde047] mb-2"
        >
          RUN PAUSED
        </h2>
        <p className="text-xs sm:text-sm text-[#9cdcbc] mb-6 leading-relaxed">
          Timer frozen. Resume when you are ready to get back in the game.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            autoFocus
            onClick={onResume}
            className="w-full py-3 px-4 bg-[#0b2619] hover:bg-[#123e28] text-white font-mono-num font-bold text-xs tracking-[0.2em] uppercase border-2 border-[#5cd498] shadow-[0_0_12px_rgba(92,212,152,0.24)] cursor-pointer"
          >
            RESUME RUN
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 px-4 bg-[#081a11] hover:border-[#fde047] text-[#fde047] font-mono-num text-xs font-bold tracking-wider uppercase border border-[#1d4b34] cursor-pointer"
          >
            RESTART RUN
          </button>
          <button
            type="button"
            onClick={onQuitToTitle}
            className="w-full py-2.5 px-4 bg-[#06170f] hover:border-[#5cd498] text-[#cbe1d6] font-mono-num text-xs tracking-wider uppercase border border-[#1d4b34] cursor-pointer"
          >
            RETURN HOME
          </button>
        </div>
      </div>
    </div>
  );
}
