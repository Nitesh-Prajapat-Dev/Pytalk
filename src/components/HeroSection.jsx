import { useState, useEffect } from 'react';
import MagicRings from './MagicRings/MagicRings';

export default function HeroSection() {
  const phrases = [
    'PyTalk',
    '{Click}\nTo Feel\nThe\n{Waves}'
  ];

  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [typingSpeed, setTypingSpeed] = useState(100);
  
  // Rotation animation state
  const [rotation, setRotation] = useState(0);

  // Magic Rings Rotation swinging effect loop
  useEffect(() => {
    let animationFrameId;
    let currentRotation = 0;
    let direction = 1; // 1 = increasing, -1 = decreasing
    const speed = 0.15; // Adjustable speed factor

    const updateRotation = () => {
      currentRotation += direction * speed;

      if (direction === 1 && currentRotation >= 40) {
        currentRotation = 40;
        direction = -1;
      } else if (direction === -1 && currentRotation <= -40) {
        currentRotation = -40;
        direction = 1;
      }

      setRotation(currentRotation);
      animationFrameId = requestAnimationFrame(updateRotation);
    };

    animationFrameId = requestAnimationFrame(updateRotation);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Alternating typewriter effect logic
  useEffect(() => {
    let timer;
    const fullText = phrases[currentPhraseIndex];

    const handleType = () => {
      if (!isDeleting) {
        setDisplayedText(fullText.substring(0, displayedText.length + 1));
        setTypingSpeed(75);

        if (displayedText === fullText) {
          timer = setTimeout(() => setIsDeleting(true), 3000);
          return;
        }
      } else {
        setDisplayedText(fullText.substring(0, displayedText.length - 1));
        setTypingSpeed(30);

        if (displayedText === '') {
          setIsDeleting(false);
          setCurrentPhraseIndex((prev) => (prev + 1) % phrases.length);
          setTypingSpeed(150);
          return;
        }
      }

      timer = setTimeout(handleType, typingSpeed);
    };

    timer = setTimeout(handleType, typingSpeed);
    return () => clearTimeout(timer);
  }, [displayedText, isDeleting, currentPhraseIndex, typingSpeed]);

  const handleScroll = () => {
    document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Split lines to keep raw indentation and multiline arrangement
  const textLines = displayedText.split('\n');
  const isMultiLine = currentPhraseIndex === 1;

  return (
    <section className="hero" id="hero">
      {/* MagicRings background */}
      <div className="hero__bg">
        <MagicRings
          color="#6366F1"
          colorTwo="#FFD43B"
          ringCount={8}
          speed={1.0}
          attenuation={9}
          lineThickness={2}
          baseRadius={0.28}
          radiusStep={0.08}
          scaleRate={0.08}
          opacity={0.90}
          blur={0}
          noiseAmount={0.1}
          rotation={rotation} /* Bound to state */
          ringGap={1.55}
          fadeIn={0.8}
          fadeOut={0.6}
          followMouse={false}
          mouseInfluence={0.0}
          hoverScale={1.15}
          parallax={0.05}
          clickBurst={true}
        />
      </div>

      {/* Radial overlay so text is readable */}
      <div className="hero__overlay" />

      {/* Content */}
      <div className="hero__content" style={{ minHeight: '300px' }}>
        <div 
          className="hero__title-wrapper" 
          style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            justifyContent: 'center', 
            alignItems: 'center',
            textAlign: 'center'
          }}
        >
          {textLines.map((line, idx) => (
            <h1 
              key={idx} 
              className="hero__text-line" 
              style={{
                fontSize: isMultiLine ? 'clamp(1.1rem, 3.5vw, 2.3rem)' : 'clamp(3rem, 9vw, 6.8rem)',
                lineHeight: isMultiLine ? '1.25' : '1.1',
                whiteSpace: 'pre-wrap',
                margin: 0,
                textAlign: 'center',
                alignSelf: 'center',
                // Only show blink caret on the last typed line item
                borderRight: idx === textLines.length - 1 ? '3px solid var(--color-accent)' : 'none'
              }}
            >
              {line}
            </h1>
          ))}
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="hero__scroll" onClick={handleScroll}>
        <svg viewBox="0 0 24 24" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 13l5 5 5-5" />
          <path d="M7 7l5 5 5-5" />
        </svg>
      </div>
    </section>
  );
}
