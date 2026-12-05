import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function usePrefersReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(query).matches
  );
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const handler = (e) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return reduced;
}

/**
 * Pins `sectionRef` and maps scroll progress to `videoRef.currentTime`.
 * - The video never plays on its own (one muted prime-and-pause to unlock decoding on iOS).
 * - Target time is smoothed in a GSAP ticker and the video is only re-seeked
 *   when the previous seek has finished, which prevents seek queues and jitter.
 */
export function useScrollVideo({ sectionRef, videoRef, scrollScreens = 5, reducedMotion = false, onTime }) {
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [duration, setDuration] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const stRef = useRef(null);
  const onTimeRef = useRef(onTime);
  const reducedRef = useRef(reducedMotion);

  useEffect(() => {
    onTimeRef.current = onTime;
  }, [onTime]);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  // ── Video loading / metadata / error handling ──
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return undefined;
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.loop = false;

    let dead = false;
    let primed = false;
    let priming = false;

    const readMeta = () => {
      if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
    };
    const finishPrime = () => {
      priming = false;
      if (dead) return;
      try {
        v.currentTime = 0;
      } catch {
        /* ignore */
      }
      setStatus('ready');
    };
    const onReady = () => {
      readMeta();
      if (primed) {
        setStatus('ready');
        return;
      }
      primed = true;
      priming = true;
      let p;
      try {
        p = v.play();
      } catch {
        p = null;
      }
      if (p && p.then) {
        p.then(() => {
          v.pause();
          finishPrime();
        }).catch(finishPrime);
      } else {
        v.pause();
        finishPrime();
      }
    };
    const onPlay = () => {
      if (!priming) v.pause(); // never let the video run on its own
    };
    const onError = () => {
      if (!dead) setStatus('error');
    };

    v.addEventListener('loadedmetadata', readMeta);
    v.addEventListener('durationchange', readMeta);
    v.addEventListener('loadeddata', onReady);
    v.addEventListener('canplay', onReady);
    v.addEventListener('play', onPlay);
    v.addEventListener('error', onError);

    if (v.error) onError();
    else if (v.readyState >= 2) onReady();

    return () => {
      dead = true;
      v.removeEventListener('loadedmetadata', readMeta);
      v.removeEventListener('durationchange', readMeta);
      v.removeEventListener('loadeddata', onReady);
      v.removeEventListener('canplay', onReady);
      v.removeEventListener('play', onPlay);
      v.removeEventListener('error', onError);
    };
  }, [videoRef, attempt]);

  // ── Pin + scroll → currentTime ──
  useEffect(() => {
    const section = sectionRef.current;
    const v = videoRef.current;
    if (status !== 'ready' || !section || !v || !duration) return undefined;

    const state = { target: 0, current: 0, notified: -1 };
    const maxTime = Math.max(0, duration - 0.05);
    let dead = false;

    const ctx = gsap.context(() => {
      stRef.current = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: () => `+=${Math.round(window.innerHeight * scrollScreens)}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          state.target = self.progress * duration;
          section.style.setProperty('--p', self.progress.toFixed(4));
        },
      });
    }, section);

    const st = stRef.current;
    if (st) {
      state.target = st.progress * duration;
      state.current = state.target;
      section.style.setProperty('--p', st.progress.toFixed(4));
    }

    const tick = (_time, deltaTime) => {
      const dt = Math.min(deltaTime, 100) / 1000;
      const diff = state.target - state.current;
      if (reducedRef.current || Math.abs(diff) < 0.004) state.current = state.target;
      else state.current += diff * (1 - Math.exp(-dt * 9));

      const t = clamp(state.current, 0, maxTime);
      if (!v.seeking && Math.abs(v.currentTime - t) > 0.02) v.currentTime = t;
      if (Math.abs(t - state.notified) > 0.02) {
        state.notified = t;
        if (onTimeRef.current) onTimeRef.current(t, duration);
      }
    };
    gsap.ticker.add(tick);

    // Layout can shift after fonts / images load: re-measure the pin.
    const refresh = () => {
      if (!dead) ScrollTrigger.refresh();
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener('load', refresh);

    return () => {
      dead = true;
      gsap.ticker.remove(tick);
      window.removeEventListener('load', refresh);
      ctx.revert();
      stRef.current = null;
    };
  }, [status, duration, sectionRef, videoRef, scrollScreens]);

  const seekTo = useCallback(
    (seconds) => {
      const st = stRef.current;
      if (!st || !duration) return;
      const p = clamp(seconds / duration, 0, 1);
      const y = st.start + p * (st.end - st.start);
      window.scrollTo({ top: y, behavior: reducedRef.current ? 'auto' : 'smooth' });
    },
    [duration]
  );

  const retry = useCallback(() => {
    const v = videoRef.current;
    setStatus('loading');
    setAttempt((a) => a + 1);
    if (v) v.load();
  }, [videoRef]);

  return { status, duration, seekTo, retry };
}
