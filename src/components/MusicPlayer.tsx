import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Music, Pause, Play } from "lucide-react";
import { wedding } from "../config";

export type MusicPlayerHandle = {
  start: () => void;
};

const MusicPlayer = forwardRef<MusicPlayerHandle, { visible: boolean }>(
  function MusicPlayer({ visible }, ref) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [playing, setPlaying] = useState(false);
    const [unavailable, setUnavailable] = useState(false);

    useImperativeHandle(ref, () => ({
      start() {
        const el = audioRef.current;
        if (!el || unavailable) return;
        el.play()
          .then(() => setPlaying(true))
          .catch(() => setPlaying(false));
      },
    }));

    const toggle = () => {
      const el = audioRef.current;
      if (!el || unavailable) return;
      if (playing) {
        el.pause();
        setPlaying(false);
      } else {
        el.play()
          .then(() => setPlaying(true))
          .catch(() => setPlaying(false));
      }
    };

    return (
      <>
        <audio
          ref={audioRef}
          src={wedding.music.src}
          loop
          preload="auto"
          onError={() => {
            setUnavailable(true);
            setPlaying(false);
          }}
        />

        {visible && !unavailable && (
          <motion.button
            type="button"
            onClick={toggle}
            aria-label={playing ? `Pause ${wedding.music.title}` : `Play ${wedding.music.title}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full border border-[#d9a441]/45 bg-[#1d060a]/85 px-4 py-2.5 text-[#f6e2ae] shadow-[0_8px_30px_rgba(0,0,0,0.55)] backdrop-blur-md transition-colors hover:border-[#d9a441]/80 active:scale-95"
          >
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full border border-[#d9a441]/50 bg-[#d9a441]/15"
              style={playing ? { animation: "spin-slow 6s linear infinite" } : undefined}
            >
              <Music size={12} className="text-[#e8c874]" />
            </span>
            <span className="text-[11px] uppercase tracking-[0.22em]">
              {wedding.music.title}
            </span>
            {playing ? (
              <Pause size={12} className="text-[#d9a441]" />
            ) : (
              <Play size={12} className="text-[#d9a441]" />
            )}
          </motion.button>
        )}
      </>
    );
  }
);

export default MusicPlayer;
