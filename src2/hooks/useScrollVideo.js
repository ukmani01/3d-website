import { useState, useEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { VIDEO_TIMELINE_CONFIG } from '../data/products';
import { formatTimecode, prefersReducedMotion } from '../utils/helpers';

gsap.registerPlugin(ScrollTrigger);

function resolveCheckpoint(currentSeconds, duration) {
  const { referenceDuration, checkpoints } = VIDEO_TIMELINE_CONFIG;
  const safeDuration = duration > 0 ? duration : referenceDuration;
  const normalizedTime = (currentSeconds / safeDuration) * referenceDuration;

  for (let i = checkpoints.length - 1; i >= 0; i -= 1) {
    if (normalizedTime >= checkpoints[i].start) {
      return checkpoints[i];
    }
  }
  return checkpoints[0];
}

export function useScrollVideo({ containerRef, videoRef, progressBarRef, timecodeRef }) {
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [duration, setDuration] = useState(VIDEO_TIMELINE_CONFIG.referenceDuration);
  const [activeCheckpoint, setActiveCheckpoint] = useState(
    VIDEO_TIMELINE_CONFIG.checkpoints[0]
  );
  const [reducedMotion, setReducedMotion] = useState(() => prefersReducedMotion());

  const triggerRef = useRef(null);
  const targetTimeRef = useRef(0);
  const smoothedTimeRef = useRef(0);
  const durationRef = useRef(VIDEO_TIMELINE_CONFIG.referenceDuration);
  const lastCheckpointIdRef = useRef(VIDEO_TIMELINE_CONFIG.checkpoints[0].id);
  const rafIdRef = useRef(null);
  const isReadyRef = useRef(false);

  // Listen for reduced motion preference changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const syncDomHud = useCallback(
    (timeSec, totalSec) => {
      const ratio = totalSec > 0 ? Math.min(1, Math.max(0, timeSec / totalSec)) : 0;
      if (progressBarRef?.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      if (timecodeRef?.current) {
        timecodeRef.current.textContent = formatTimecode(timeSec);
      }
      const nextCheckpoint = resolveCheckpoint(timeSec, totalSec);
      if (nextCheckpoint.id !== lastCheckpointIdRef.current) {
        lastCheckpointIdRef.current = nextCheckpoint.id;
        setActiveCheckpoint(nextCheckpoint);
      }
    },
    [progressBarRef, timecodeRef]
  );

  // Video metadata & error lifecycle
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    let cancelled = false;

    const handleLoadedMetadata = () => {
      if (cancelled) return;
      const validDur =
        Number.isFinite(video.duration) && video.duration > 0.5
          ? video.duration
          : VIDEO_TIMELINE_CONFIG.referenceDuration;

      durationRef.current = validDur;
      isReadyRef.current = true;
      setDuration(validDur);
      setStatus('ready');

      video.pause();
      try {
        video.currentTime = 0.01;
      } catch {
        // Safe fallback if browser blocks initial seek before first paint
      }
      syncDomHud(0, validDur);
      ScrollTrigger.refresh();
    };

    const handleError = () => {
      if (cancelled) return;
      isReadyRef.current = false;
      setStatus('error');
      ScrollTrigger.refresh();
    };

    // Fallback timeout if metadata never resolves (e.g. missing local file)
    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled && !isReadyRef.current && video.readyState === 0) {
        setStatus('error');
      }
    }, 6500);

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('error', handleError);

    if (video.readyState >= 1) {
      handleLoadedMetadata();
    } else {
      video.load();
    }

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('error', handleError);
    };
  }, [videoRef, syncDomHud]);

  // GSAP ScrollTrigger pinning + smooth rAF scrubbing
  useEffect(() => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container) return undefined;

    // If video failed or user prefers reduced motion, never trap user in a long pin
    if (status === 'error' || reducedMotion) {
      if (triggerRef.current) {
        triggerRef.current.kill();
        triggerRef.current = null;
      }
      return undefined;
    }

    const ctx = gsap.context(() => {
      const getDistance = () =>
        window.innerWidth < 768
          ? VIDEO_TIMELINE_CONFIG.scrollDistanceMobile
          : VIDEO_TIMELINE_CONFIG.scrollDistanceDesktop;

      const st = ScrollTrigger.create({
        trigger: container,
        start: 'top top',
        end: () => `+=${getDistance()}`,
        pin: true,
        pinSpacing: true,
        scrub: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const total = durationRef.current || VIDEO_TIMELINE_CONFIG.referenceDuration;
          const desired = Math.min(total - 0.04, Math.max(0, self.progress * total));
          targetTimeRef.current = desired;
        },
      });

      triggerRef.current = st;
    }, container);

    const tick = () => {
      const total = durationRef.current || VIDEO_TIMELINE_CONFIG.referenceDuration;
      const target = targetTimeRef.current;
      const currentSmoothed = smoothedTimeRef.current;
      const diff = target - currentSmoothed;

      if (Math.abs(diff) > 0.002) {
        smoothedTimeRef.current = currentSmoothed + diff * 0.2;
      } else {
        smoothedTimeRef.current = target;
      }

      const nextTime = Math.min(total - 0.02, Math.max(0, smoothedTimeRef.current));
      syncDomHud(nextTime, total);

      if (
        video &&
        isReadyRef.current &&
        video.readyState >= 2 &&
        !video.seeking &&
        Math.abs(video.currentTime - nextTime) > 0.024
      ) {
        try {
          video.currentTime = nextTime;
        } catch {
          // Ignore intermittent decode seek exceptions on mobile browsers
        }
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      triggerRef.current = null;
      ctx.revert();
    };
  }, [containerRef, videoRef, status, reducedMotion, syncDomHud]);

  // Allow jumping to a specific checkpoint (works in both pinned & fallback modes)
  const jumpToCheckpoint = useCallback(
    (checkpointId) => {
      const targetCp = VIDEO_TIMELINE_CONFIG.checkpoints.find((c) => c.id === checkpointId);
      if (!targetCp) return;

      const total = durationRef.current || VIDEO_TIMELINE_CONFIG.referenceDuration;
      const progress = Math.min(
        0.995,
        Math.max(0, (targetCp.start + 0.25) / VIDEO_TIMELINE_CONFIG.referenceDuration)
      );
      const timeSec = progress * total;

      if (triggerRef.current && status === 'ready' && !reducedMotion) {
        const st = triggerRef.current;
        const targetScroll = st.start + (st.end - st.start) * progress;
        window.scrollTo({ top: targetScroll, behavior: 'smooth' });
        return;
      }

      // Direct jump in reduced-motion or fallback mode
      targetTimeRef.current = timeSec;
      smoothedTimeRef.current = timeSec;
      syncDomHud(timeSec, total);

      const video = videoRef.current;
      if (video && isReadyRef.current && video.readyState >= 2) {
        try {
          video.currentTime = timeSec;
        } catch {
          // safe ignore
        }
      }
    },
    [status, reducedMotion, syncDomHud, videoRef]
  );

  return {
    status,
    duration,
    activeCheckpoint,
    reducedMotion,
    jumpToCheckpoint,
  };
}
