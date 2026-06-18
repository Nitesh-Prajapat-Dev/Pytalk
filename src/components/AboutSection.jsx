import { useEffect, useRef } from 'react';

export default function AboutSection() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.15 }
    );

    const elements = sectionRef.current?.querySelectorAll('.fade-slide-up');
    elements?.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  return (
    <section className="about" id="about" ref={sectionRef}>
      <div className="section-container">
        <div className="about__header fade-slide-up">
          <span className="about__label">About</span>
          <h2 className="about__title">What&apos;s Pytalk All About?</h2>
          <p className="about__desc">
            Ever wished your Python scripts could <em>hear</em> you rant and <em>talk</em> back?
            Yeah, we did too. Pytalk is a gloriously unhinged experiment where microphones meet
            machine learning, text meets vocal cords (well, pyttsx3), and databases quietly log
            everything like a nosy neighbour. Built with love, caffeine, and a suspicious amount
            of PyAudio callbacks. Welcome to the future — it speaks Python. 🐍🎤
          </p>
        </div>

        <div className="about__cards">
          {/* Card 1 — Voice to Text */}
          <div className="about__card fade-slide-up">
            <svg className="about__card-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="22" y="8" width="20" height="34" rx="10" />
              <path d="M16 30c0 8.8 7.2 16 16 16s16-7.2 16-16" />
              <line x1="32" y1="46" x2="32" y2="56" />
              <line x1="24" y1="56" x2="40" y2="56" />
            </svg>
            <h3 className="about__card-title">Audio → Text</h3>
            <p className="about__card-text">
              Hit record, say your piece, and watch PyAudio + SpeechRecognition turn your glorious
              monologue into cold, hard text. Every transcript gets logged to SQLite so your words
              are immortalised forever (or until you delete the DB).
            </p>
          </div>

          {/* Card 2 — Text to Voice */}
          <div className="about__card fade-slide-up">
            <svg className="about__card-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 20v24l16 12V8L8 20z" />
              <path d="M24 8l16-4v56l-16-4" />
              <path d="M44 22c3 3 5 7 5 10s-2 7-5 10" />
              <path d="M50 16c5 5 8 11 8 16s-3 11-8 16" />
            </svg>
            <h3 className="about__card-title">Text → Speech</h3>
            <p className="about__card-text">
              Type anything — a motivational quote, a grocery list, or your deepest shower thought
              — and pyttsx3 will speak it out loud through your speakers. Every input is saved in
              the database because we&apos;re thorough like that.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
