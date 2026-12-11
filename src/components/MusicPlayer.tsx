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
  mute?: () => void;
  unMute?: () => void;
  isMuted?: () => boolean;
  setVolume?: (volume: number) => void;
  getCurrentTime?: () => number;
  getPlayerState?: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getIframe?: () => HTMLIFrameElement;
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
    const audioRef = useRef<HTMLAudioElement>(null);
    const mountRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const readyRef = useRef(false);
    const pendingStartRef = useRef(false);
    const startedOnceRef = useRef(false);
    const unmuteTimerRef = useRef<number | null>(null);

    const [playing, setPlaying] = useState(false);
    const [errored, setErrored] = useState(false);

    const musicConfig: {
      title: string;
      youtubeId: string;
      startSeconds: number;
      src?: string;
    } = wedding.music;
    const localSrc = musicConfig.src;
    const startSeconds = musicConfig.startSeconds ?? 0;

    const clearUnmuteTimer = () => {
      if (unmuteTimerRef.current !== null) {
        window.clearInterval(unmuteTimerRef.current);
        unmuteTimerRef.current = null;
      }
    };

    // Keep audio muted/zeroed until YouTube actually finishes seeking past startSeconds,
    // so the 0s-8s birds intro is never heard before the seek completes.
    const playFromOffsetCleanly = () => {
      const player = playerRef.current;
      if (!player) return;

      if (startSeconds <= 0) {
        player.unMute?.();
        player.setVolume?.(100);
        player.playVideo();
        return;
      }

      const current = player.getCurrentTime?.() ?? 0;
      if (startedOnceRef.current && current >= startSeconds - 0.4) {
        player.unMute?.();
        player.setVolume?.(100);
        player.playVideo();
        return;
      }

      startedOnceRef.current = true;
      player.mute?.();
      player.setVolume?.(0);
      player.seekTo(startSeconds, true);
      player.playVideo();

      clearUnmuteTimer();
      let attempts = 0;
      unmuteTimerRef.current = window.setInterval(() => {
        attempts += 1;
        const p = playerRef.current;
        if (!p) {
          clearUnmuteTimer();
          return;
        }
        const t = p.getCurrentTime?.() ?? 0;
        const state = p.getPlayerState?.();
        const isPlayingState = state === (window.YT?.PlayerState?.PLAYING ?? 1);
        // Never unmute while still in the 0s..startSeconds birds intro;
        // wait until playback is actively PLAYING past startSeconds.
        if (isPlayingState && t >= startSeconds + 0.25) {
          clearUnmuteTimer();
          p.unMute?.();
          p.setVolume?.(100);
          setPlaying(true);
          window.setTimeout(() => {
            const currentPlayer = playerRef.current;
            if (
              currentPlayer &&
              currentPlayer.getPlayerState?.() === (window.YT?.PlayerState?.PLAYING ?? 1)
            ) {
              setPlaying(!(currentPlayer.isMuted?.() ?? false));
            }
          }, 300);
        } else if (attempts === 40 && t < startSeconds - 0.5) {
          p.seekTo(startSeconds, true);
        } else if (attempts >= 160) {
          clearUnmuteTimer();
        }
      }, 50);
    };

    useEffect(() => {
      if (localSrc) return;
      let cancelled = false;

      const initPlayer = () => {
        if (cancelled || !mountRef.current || !window.YT?.Player || playerRef.current) {
          return;
        }
        playerRef.current = new window.YT.Player(mountRef.current, {
          videoId: wedding.music.youtubeId,
          playerVars: {
            autoplay: 0,
            mute: startSeconds > 0 ? 1 : 0,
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
              if (cancelled || !playerRef.current) return;
              readyRef.current = true;
              const iframe = playerRef.current.getIframe?.();
              if (iframe) {
                iframe.setAttribute("allow", "autoplay; encrypted-media");
              }
              if (pendingStartRef.current) {
                pendingStartRef.current = false;
                playFromOffsetCleanly();
              }
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const states = window.YT?.PlayerState;
              const PLAYING = states?.PLAYING ?? 1;
              const PAUSED = states?.PAUSED ?? 2;
              const ENDED = states?.ENDED ?? 0;

              if (event.data === PLAYING) {
                const current = playerRef.current?.getCurrentTime?.() ?? startSeconds;
                if (startSeconds > 0 && current < startSeconds - 0.5) {
                  playerRef.current?.mute?.();
                  playerRef.current?.setVolume?.(0);
                  playerRef.current?.seekTo(startSeconds, true);
                  setPlaying(false);
                  return;
                }
                if (unmuteTimerRef.current !== null) {
                  if (current >= startSeconds + 0.25) {
                    clearUnmuteTimer();
                    playerRef.current?.unMute?.();
                    playerRef.current?.setVolume?.(100);
                    setPlaying(true);
                    window.setTimeout(() => {
                      const currentPlayer = playerRef.current;
                      if (
                        currentPlayer &&
                        currentPlayer.getPlayerState?.() === (window.YT?.PlayerState?.PLAYING ?? 1)
                      ) {
                        setPlaying(!(currentPlayer.isMuted?.() ?? false));
                      }
                    }, 300);
                    return;
                  } else {
                    setPlaying(false);
                    return;
                  }
                }
                const muted = playerRef.current?.isMuted?.() ?? false;
                setPlaying(!muted);
              } else if (event.data === PAUSED) {
                setPlaying(false);
              } else if (event.data === ENDED && playerRef.current) {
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
        clearUnmuteTimer();
        readyRef.current = false;
        playerRef.current?.destroy();
        playerRef.current = null;
      };
    }, [localSrc, startSeconds]);

    useImperativeHandle(ref, () => ({
      start() {
        if (localSrc) {
          const el = audioRef.current;
          if (!el) return;
          if (startSeconds > 0 && el.currentTime < startSeconds) {
            el.currentTime = startSeconds;
          }
          el.play()
            .then(() => setPlaying(true))
            .catch(() => setPlaying(false));
          return;
        }

        if (errored) return;
        if (readyRef.current && playerRef.current) {
          playFromOffsetCleanly();
        } else {
          pendingStartRef.current = true;
        }
      },
    }));

    const toggle = () => {
      if (localSrc) {
        const el = audioRef.current;
        if (!el) return;
        if (playing) {
          el.pause();
          setPlaying(false);
        } else {
          el.play()
            .then(() => setPlaying(true))
            .catch(() => setPlaying(false));
        }
        return;
      }

      if (errored || !readyRef.current || !playerRef.current) return;
      if (playing) {
        clearUnmuteTimer();
        playerRef.current.pauseVideo();
      } else {
        playFromOffsetCleanly();
      }
    };

    return (
      <>
        {localSrc ? (
          <audio
            ref={audioRef}
            src={localSrc}
            loop
            preload="auto"
            onError={() => {
              setErrored(true);
              setPlaying(false);
            }}
          />
        ) : (
          /* Keep non-occluded 200x200 frame inside viewport so browsers permit audio playback */
          <div
            aria-hidden
            className="pointer-events-none fixed bottom-0 right-0 z-0 h-[200px] w-[200px] overflow-hidden opacity-[0.01]"
          >
            <div ref={mountRef} className="h-full w-full" />
          </div>
        )}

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
