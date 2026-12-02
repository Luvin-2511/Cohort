import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import './PublicLanding.css';
import StaggerButton from './StaggerButton';

import { Zap, Bot, Terminal, FolderOpen, Search, Rocket, ArrowRight } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const FEATURES = [
  { icon: Zap, title: 'Instant Feedback', desc: 'See your changes instantly. Hot-reloading preview updates every time you save — no refresh needed. Pure speed.' },
  { icon: Bot, title: 'AI Pair Programmer', desc: 'Describe what you want. Ember writes production-ready code, debugs errors, and scaffolds components for you.' },
  { icon: Terminal, title: 'Full Root Access', desc: 'Full Node.js cloud shell right in your browser. Install any package, run any script. Zero local configuration.' },
  { icon: FolderOpen, title: 'Deep Workspace', desc: 'VS Code-grade file tree with syntax highlighting for 40+ languages. Effortless multi-file editing.' },
  { icon: Search, title: 'Global Search', desc: 'Full-text search across all files in your sandbox. Find any line of code in milliseconds.' },
  { icon: Rocket, title: 'Ship in Seconds', desc: 'Deploy your sandbox straight to the edge. Share a live URL with the world instantly.' },
];

const STEPS = [
  { num: '01', title: 'Connect', desc: 'One click with Google. No forms. No passwords. Instant access.' },
  { num: '02', title: 'Provision', desc: 'Name it. Ember spins up a dedicated live cloud sandbox in under 2 seconds.' },
  { num: '03', title: 'Generate', desc: 'Talk to the AI. Tell it to build your UI, fix your bugs, and scaffold your logic.' },
  { num: '04', title: 'Deploy', desc: 'Preview live. Push to production with a single click. Share your vision.' },
];

export default function PublicLanding() {
  const [showSignIn, setShowSignIn] = useState(false);
  const container = useRef(null);
  const cursorRef = useRef(null);
  const stepsWrapper = useRef(null);
  const stepsContainer = useRef(null);

  const handleLogin = (e) => {
    if (e) e.preventDefault();
    window.location.href = 'http://localhost/api/auth/google';
  };

  // Custom Cursor Logic (Smooth Magnetic)
  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    let hasMouse = false;

    // Smooth GSAP cursor followers
    const xTo = gsap.quickTo(cursor, "left", { duration: 0.2, ease: "power3" });
    const yTo = gsap.quickTo(cursor, "top", { duration: 0.2, ease: "power3" });

    const onMouseMoveOnce = () => {
      if (!hasMouse) {
        hasMouse = true;
        cursor.classList.add("visible");
      }
    };

    const onMouseMove = (e) => {
      xTo(e.clientX);
      yTo(e.clientY);
    };

    window.addEventListener("mousemove", onMouseMoveOnce, { once: false });
    document.addEventListener("mousemove", onMouseMove);

    const interactiveElements = document.querySelectorAll("a, button, label, input");

    const handleMouseEnter = () => cursor.classList.add("big");
    const handleMouseLeave = () => cursor.classList.remove("big");

    interactiveElements.forEach((el) => {
      el.addEventListener("mouseenter", handleMouseEnter);
      el.addEventListener("mouseleave", handleMouseLeave);
    });

    return () => {
      window.removeEventListener("mousemove", onMouseMoveOnce);
      document.removeEventListener("mousemove", onMouseMove);
      interactiveElements.forEach((el) => {
        el.removeEventListener("mouseenter", handleMouseEnter);
        el.removeEventListener("mouseleave", handleMouseLeave);
      });
    };
  }, [showSignIn]);

  // Crazy GSAP Animations
  useGSAP(() => {
    const tl = gsap.timeline();

    // Intro Loader Screen
    tl.to('.pl-loader-col', {
      scaleY: 0,
      duration: 0.8,
      stagger: 0.1,
      ease: 'power4.inOut'
    })
      .set('.pl-loader', { display: 'none' })
      // SVG Based Hero Revealing (No basic Y translates)
      .fromTo('.pl-nav', { opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0px)', duration: 1, ease: 'power4.out' }, '-=0.2')
      .fromTo('#chromatic-blur',
        { attr: { stdDeviation: '80 0' } },
        { attr: { stdDeviation: '0 0' }, duration: 1.5, ease: 'power4.out' },
        '-=0.6'
      )
      .fromTo('.hero-word',
        { opacity: 0 },
        { opacity: 1, duration: 0.1, stagger: 0.1 },
        '-=1.5'
      )
      .fromTo('#smear-blur',
        { attr: { stdDeviation: '50 0' } },
        { attr: { stdDeviation: '0 0' }, duration: 1.5, ease: 'power4.out' },
        '-=1.2'
      )
      .fromTo('.pl-hero-sub, .pl-hero-actions',
        { opacity: 0 },
        { opacity: 1, duration: 0.8, stagger: 0.2 },
        '-=1.5'
      );

    // Live Glitch Animation on SVG Filter
    gsap.to('#turbulence', {
      attr: { baseFrequency: '0.08 0.15' },
      duration: 0.1,
      repeat: -1,
      yoyo: true,
      ease: 'steps(2)'
    });

    // Hero Texture Parallax
    gsap.to('.pl-hero-texture', {
      yPercent: 30,
      ease: "none",
      scrollTrigger: {
        trigger: ".pl-hero",
        start: "top top",
        end: "bottom top",
        scrub: true
      }
    });

    // Horizontal Scroll for Steps
    const steps = gsap.utils.toArray('.pl-step');
    gsap.to(stepsWrapper.current, {
      x: () => -(stepsWrapper.current.scrollWidth - window.innerWidth),
      ease: "none",
      scrollTrigger: {
        trigger: stepsContainer.current,
        pin: true,
        scrub: 1,
        end: () => "+=" + stepsWrapper.current.scrollWidth
      }
    });

    // Fast Blob Reveals on Scroll (No Y transforms)
    ['process', 'platform', 'cta'].forEach(id => {
      const triggerEl = id === 'cta' ? '.pl-cta' : `#${id}`;

      const targetClass = id === 'cta' ? '.pl-cta-h2' : (id === 'process' ? '.pl-steps-title' : '.pl-section-title');
      gsap.fromTo(targetClass,
        { opacity: 0 },
        { opacity: 1, duration: 0.5, scrollTrigger: { trigger: triggerEl, start: 'top 75%' } }
      );

      gsap.to(`#blur-${id}`, {
        attr: { stdDeviation: 0 },
        duration: 1.2,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: triggerEl,
          start: 'top 75%'
        }
      });
    });

    // Stagger feature cards (Blur & 3D tilt reveal, no Y translation)
    gsap.fromTo('.pl-feature-card', {
      opacity: 0,
      filter: 'blur(20px)',
      rotationX: -20,
    }, {
      scrollTrigger: {
        trigger: '.pl-features-grid',
        start: 'top 80%',
      },
      opacity: 1,
      filter: 'blur(0px)',
      rotationX: 0,
      transformPerspective: 1000,
      duration: 1.2,
      stagger: 0.1,
      ease: 'power4.out'
    });

    // Parallax CTA background
    gsap.to('.pl-cta-texture', {
      yPercent: 20,
      rotation: 15,
      ease: "none",
      scrollTrigger: {
        trigger: ".pl-cta",
        start: "top bottom",
        end: "bottom top",
        scrub: true
      }
    });

  }, { scope: container });

  return (
    <div className="pl-root" ref={container}>
      {/* ── SVG FILTERS ── */}
      <svg style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          {/* Gooey Filter for Cursor / Dynamic Elements */}
          <filter id="goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -10" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>

          {/* Distortion/Glitch Filter */}
          <filter id="glitch" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence id="turbulence" type="fractalNoise" baseFrequency="0.08" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="6" xChannelSelector="R" yChannelSelector="G" />
          </filter>

          {/* Chromatic Aberration Burst */}
          <filter id="chromatic">
            <feGaussianBlur id="chromatic-blur" in="SourceGraphic" stdDeviation="0" result="blurred" />

            <feOffset dx="6" dy="0" in="blurred" result="red-shift" />
            <feOffset dx="-6" dy="0" in="blurred" result="blue-shift" />
            <feOffset dx="0" dy="0" in="blurred" result="green-shift" />

            <feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" in="red-shift" result="red" />
            <feColorMatrix type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" in="green-shift" result="green" />
            <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" in="blue-shift" result="blue" />

            <feBlend mode="screen" in="red" in2="green" result="rg" />
            <feBlend mode="screen" in="rg" in2="blue" />
          </filter>

          {/* Horizontal Smear Reveal */}
          <filter id="smear">
            <feGaussianBlur id="smear-blur" in="SourceGraphic" stdDeviation="0" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -5" />
          </filter>

          {/* Fast GSAP Blob Text Reveals */}
          {['process', 'platform', 'cta'].map(id => (
            <filter id={`blob-reveal-${id}`} key={id}>
              <feGaussianBlur id={`blur-${id}`} in="SourceGraphic" stdDeviation="20" result="blur" />
              <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 30 -10" result="goo" />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
          ))}
        </defs>
      </svg>

      {/* ── INTRO LOADER ── */}
      <div className="pl-loader">
        <div className="pl-loader-col"></div>
        <div className="pl-loader-col"></div>
        <div className="pl-loader-col"></div>
        <div className="pl-loader-col"></div>
        <div className="pl-loader-col"></div>
      </div>

      {/* Custom Cursor */}
      <div className="pl-cursor" ref={cursorRef} style={{ filter: 'url(#goo)' }}></div>

      {/* ── NAV ── */}
      <nav className="pl-nav">
        <a href="#" className="pl-brand" onClick={e => e.preventDefault()}>Ember</a>
        <div className="pl-nav-links">
          <a href="#process" className="pl-nav-link">Process</a>
          <a href="#platform" className="pl-nav-link">Platform</a>
        </div>
        <StaggerButton className="pl-nav-cta" onClick={() => setShowSignIn(true)}>
          Start Building
        </StaggerButton>
      </nav>

      {/* ── HERO ── */}
      <section className="pl-hero">
        <div className="pl-hero-texture"></div>

        {/* Left: Headline + copy + CTAs */}
        <div className="pl-hero-left">
          <h1 className="pl-hero-h1">
            <span className="hero-line">
              <span className="hero-word" style={{ filter: 'url(#chromatic)' }}>CREATE.</span>
            </span>
            <span className="hero-line">
              <span className="hero-word" style={{ filter: 'url(#chromatic)' }}>DEPLOY.</span>
            </span>
            <span className="hero-line">
              <span className="hero-word gradient" style={{ filter: 'url(#glitch)' }}>DESTROY.</span>
            </span>
          </h1>
          <p className="pl-hero-sub" style={{ filter: 'url(#smear)' }}>
            This is Ember. Your IDE, reborn in the cloud. Describe your vision, get a live sandbox, and watch the AI build it. No local setup. No limits.
          </p>
          <div className="pl-hero-actions" style={{ filter: 'url(#smear)' }}>
            <StaggerButton className="pl-btn-primary" onClick={() => setShowSignIn(true)}>
              Unleash the Alpha
            </StaggerButton>
            <a href="#process" className="pl-btn-outline">
              See the flow
            </a>
          </div>
        </div>

        {/* Right: IDE Mockup */}
        <div className="pl-hero-visual">
          <div className="pl-hero-window">
            {/* Window chrome */}
            <div className="pl-hw-bar">
              <div className="pl-hw-dot" style={{ background: '#FF5F57' }} />
              <div className="pl-hw-dot" style={{ background: '#FFBD2E' }} />
              <div className="pl-hw-dot" style={{ background: '#28C840' }} />
              <span className="pl-hw-tab">explorer</span>
              <span className="pl-hw-tab active">App.jsx</span>
              <span className="pl-hw-tab">index.css</span>
            </div>
            {/* Fake code */}
            <div className="pl-hw-body">
              {[
                { n: 1, c: <><span className="kw">import</span> {'{'} useState {'}'} <span className="kw">from</span> <span className="str">'react'</span></> },
                { n: 2, c: <><span className="kw">import</span> <span className="nm">EmberAI</span> <span className="kw">from</span> <span className="str">'@ember/ai'</span></> },
                { n: 3, c: '' },
                { n: 4, c: <><span className="cm">// AI-generated component ✦</span></> },
                { n: 5, c: <><span className="kw">export default function</span> <span className="fn">App</span>() {'{'}</> },
                { n: 6, c: <>&nbsp;&nbsp;<span className="kw">const</span> [<span className="nm">code</span>, <span className="nm">setCode</span>] = <span className="fn">useState</span>(<span className="str">''</span>)</> },
                { n: 7, c: '' },
                { n: 8, c: <>&nbsp;&nbsp;<span className="kw">const</span> <span className="fn">generate</span> = <span className="kw">async</span> () =&gt; {'{'}</> },
                { n: 9, c: <>&nbsp;&nbsp;&nbsp;&nbsp;<span className="kw">const</span> res = <span className="kw">await</span> <span className="nm">EmberAI</span>.<span className="fn">prompt</span>(<span className="nm">code</span>)</> },
                { n: 10, c: <>&nbsp;&nbsp;&nbsp;&nbsp;<span className="fn">setCode</span>(res.<span className="nm">output</span>)</> },
                { n: 11, c: <>&nbsp;&nbsp;{'}'}</> },
                { n: 12, c: '' },
                { n: 13, c: <>&nbsp;&nbsp;<span className="kw">return</span> &lt;<span className="fn">IDE</span> <span className="nm">onGenerate</span>={'{'}<span className="fn">generate</span>{'}'} /&gt;</> },
                { n: 14, c: '}' },
              ].map(({ n, c }) => (
                <div className="ln" key={n}>
                  <span className="ln-num">{n}</span>
                  <span>{c}</span>
                </div>
              ))}
            </div>
            {/* Status bar */}
            <div className="pl-hw-status">
              <span><span className="pl-hw-status-dot" />Sandbox Live · Node 20</span>
              <span>JavaScript · UTF-8</span>
              <span>Ln 14, Col 1</span>
            </div>
          </div>
          {/* Mini stats */}
          <div className="pl-hw-stats">
            <div className="pl-hw-stat">
              <span className="pl-hw-stat-val">&lt;2s</span>
              <span className="pl-hw-stat-lbl">Spin-up time</span>
            </div>
            <div className="pl-hw-stat">
              <span className="pl-hw-stat-val">∞</span>
              <span className="pl-hw-stat-lbl">No local setup</span>
            </div>
            <div className="pl-hw-stat">
              <span className="pl-hw-stat-val">AI</span>
              <span className="pl-hw-stat-lbl">Always on</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── HORIZONTAL SCROLL: PROCESS ── */}
      <section className="pl-steps-container" ref={stepsContainer} id="process">
        <h2 className="pl-steps-title" style={{ filter: 'url(#blob-reveal-process)' }}>The <br />Process</h2>
        <div className="pl-steps-wrapper" ref={stepsWrapper}>
          {STEPS.map((s) => (
            <div className="pl-step" key={s.num}>
              <div className="pl-step-num">{s.num}</div>
              <h3 className="pl-step-title">{s.title}</h3>
              <p className="pl-step-desc">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="pl-section" id="platform">
        <h2 className="pl-section-title" style={{ filter: 'url(#blob-reveal-platform)' }}>The <span>Arsenal</span></h2>
        <div className="pl-features-grid">
          {FEATURES.map((f) => (
            <div
              className="pl-feature-card"
              key={f.title}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                e.currentTarget.style.setProperty('--mouse-x', `${x}px`);
                e.currentTarget.style.setProperty('--mouse-y', `${y}px`);
              }}
            >
              <div className="pl-feature-card-glow"></div>
              <div className="pl-feature-card-content">
                <div className="pl-feature-icon"><f.icon size={48} strokeWidth={1} /></div>
                <h3 className="pl-feature-title">{f.title}</h3>
                <p className="pl-feature-desc">{f.desc}</p>
                <div className="pl-feature-arrow"><ArrowRight size={28} /></div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA BANNER ── */}
      <section className="pl-cta">
        <div className="pl-cta-texture"></div>
        <h2 className="pl-cta-h2" style={{ filter: 'url(#blob-reveal-cta)' }}>READY FOR WAR?</h2>
        <StaggerButton className="pl-cta-btn" onClick={() => setShowSignIn(true)}>
          Enter the Sandbox
        </StaggerButton>
      </section>

      {/* ── SIGN-IN MODAL ── */}
      {showSignIn && (
        <div className="pl-modal-overlay" onClick={() => setShowSignIn(false)}>
          <div className="pl-modal" onClick={e => e.stopPropagation()}>
            <button className="pl-modal-close" onClick={() => setShowSignIn(false)}>✕</button>
            <h2 className="pl-modal-title">Identify</h2>
            <p className="pl-modal-sub">Authenticate to provision your cloud sandbox and unleash AI development.</p>
            <a href="http://localhost/api/auth/google" className="pl-google-btn" onClick={handleLogin}>
              <svg width="20" height="20" viewBox="0 0 48 48">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              Google Auth
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
