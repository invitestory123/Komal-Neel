import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Music, Pause, Play } from "lucide-react";
import { wedding } from "../config";

export type MusicPlayerHandle = {
  start: () => void;
};

type YTPlayerInstance = {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime?: () => number;
  destroy: () => void;
};

type YTGlobal = {
  Player: new (
    el: HTMLElement | string,
    opts: {
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
};

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YT_SCRIPT_ID = "youtube-iframe-api";

const MusicPlayer = forwardRef<MusicPlayerHandle, { visible: boolean }>(
  function MusicPlayer({ visible }, ref) {
    const mountRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const readyRef = useRef(false);
    const pendingStartRef = useRef(false);

    const [playing, setPlaying] = useState(false);
    const [errored, setErrored] = useState(false);

    const startSeconds = wedding.music.startSeconds ?? 0;

    useEffect(() => {
      let cancelled = false;

      const initPlayer = () => {
        if (cancelled || !mountRef.current || !window.YT?.Player || playerRef.current) {
          return;
        }
        playerRef.current = new window.YT.Player(mountRef.current, {
          videoId: wedding.music.youtubeId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            start: startSeconds,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (cancelled) return;
              readyRef.current = true;
              if (pendingStartRef.current && playerRef.current) {
                pendingStartRef.current = false;
                playerRef.current.seekTo(startSeconds, true);
                playerRef.current.playVideo();
              }
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const states = window.YT?.PlayerState;
              const PLAYING = states?.PLAYING ?? 1;
              const PAUSED = states?.PAUSED ?? 2;
              const ENDED = states?.ENDED ?? 0;

              if (event.data === PLAYING) {
                setPlaying(true);
              } else if (event.data === PAUSED) {
                setPlaying(false);
              } else if (event.data === ENDED && playerRef.current) {
                // Loop back to the configured 08s start offset
                playerRef.current.seekTo(startSeconds, true);
                playerRef.current.playVideo();
              }
            },
            onError: () => {
              if (cancelled) return;
              setErrored(true);
              setPlaying(false);
            },
          },
        });
      };

      if (window.YT?.Player) {
        initPlayer();
      } else {
        const prevReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          prevReady?.();
          initPlayer();
        };
        if (!document.getElementById(YT_SCRIPT_ID)) {
          const script = document.createElement("script");
          script.id = YT_SCRIPT_ID;
          script.src = "https://www.youtube.com/iframe_api";
          script.async = true;
          script.onerror = () => {
            if (!cancelled) setErrored(true);
          };
          document.head.appendChild(script);
        }
      }

      return () => {
        cancelled = true;
        readyRef.current = false;
        playerRef.current?.destroy();
        playerRef.current = null;
      };
    }, [startSeconds]);

    useImperativeHandle(ref, () => ({
      start() {
        if (errored) return;
        if (readyRef.current && playerRef.current) {
          playerRef.current.seekTo(startSeconds, true);
          playerRef.current.playVideo();
        } else {
          pendingStartRef.current = true;
        }
      },
    }));

    const toggle = () => {
      if (errored || !readyRef.current || !playerRef.current) return;
      if (playing) {
        playerRef.current.pauseVideo();
      } else {
        playerRef.current.playVideo();
      }
    };

    return (
      <>
        {/* Keep non-hidden 200x200 frame so browsers & YouTube permit audio playback */}
        <div
          aria-hidden
          className="pointer-events-none fixed bottom-0 right-0 -z-10 h-[200px] w-[200px] overflow-hidden opacity-[0.001]"
        >
          <div ref={mountRef} className="h-full w-full" />
        </div>

        {visible && !errored && (
          <motion.button
            type="button"
            onClick={toggle}
            aria-label={playing ? `Pause ${wedding.music.title}` : `Play ${wedding.music.title}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full border border-[#d9a441]/45 bg-[#1d060a]/85 px-3 py-2 text-[#f6e2ae] shadow-[0_8px_30px_rgba(0,0,0,0.55)] backdrop-blur-md transition-colors hover:border-[#d9a441]/80 active:scale-95 sm:bottom-5 sm:right-5 sm:gap-2.5 sm:px-4 sm:py-2.5"
          >
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full border border-[#d9a441]/50 bg-[#d9a441]/15 sm:h-6 sm:w-6"
              style={playing ? { animation: "spin-slow 6s linear infinite" } : undefined}
            >
              <Music size={11} className="text-[#e8c874]" />
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] sm:text-[11px] sm:tracking-[0.22em]">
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
