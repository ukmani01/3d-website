import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown } from 'lucide-react';
import { scrollToSection, prefersReducedMotion } from '../utils/helpers';

gsap.registerPlugin(ScrollTrigger);

/**
 * CHAPTER 03 — ENTER THE MOTION
 * Prepares the visitor for the scroll-controlled cinematic fashion film.
 */
export default function ExperienceIntro() {
  const sectionRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.motion-intro-reveal', {
        y: 36,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section id="experience" ref={sectionRef} className="motion-intro-section">
      <div className="container-narrow motion-intro-inner">
        <span className="eyebrow motion-intro-reveal">Chapter 03 · Enter the Motion</span>

        <h2 className="motion-intro-headline motion-intro-reveal">
          FASHION IS NOT ONLY SEEN.
          <br />
          <span className="italic-display">IT IS EXPERIENCED.</span>
        </h2>

        <p className="motion-intro-copy motion-intro-reveal">
          The film ahead responds directly to your gesture. Scroll downward to advance frame by
          frame, pause at any silhouette to freeze time, or scroll upward to rewind the movement.
        </p>

        <div className="motion-cue-grid motion-intro-reveal" aria-label="Scroll interaction guide">
          <div className="motion-cue-item">
            <span className="mono-index">01</span>
            <div>
              <strong>Scroll Down</strong>
              <span>Advance the fashion film</span>
            </div>
          </div>
          <div className="motion-cue-item">
            <span className="mono-index">02</span>
            <div>
              <strong>Pause Anywhere</strong>
              <span>Freeze fabric in mid-motion</span>
            </div>
          </div>
          <div className="motion-cue-item">
            <span className="mono-index">03</span>
            <div>
              <strong>Select Live</strong>
              <span>Products sync to each scene</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="motion-enter-btn motion-intro-reveal"
          onClick={() => scrollToSection('film', 0)}
        >
          <span>Begin the Film</span>
          <ArrowDown size={15} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
