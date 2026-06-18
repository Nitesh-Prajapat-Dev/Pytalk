import { useState, useRef, useEffect } from 'react';

export default function TextToAudioSection() {
  const [text, setText] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const audioRef = useRef(null);

  // Web Audio Visualiser Refs
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const animationFrameRef = useRef(null);

  // Intersection observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => e.isIntersecting && e.target.classList.add('visible'));
      },
      { threshold: 0.1 }
    );
    const els = sectionRef.current?.querySelectorAll('.fade-slide-up');
    els?.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const cleanupAudio = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  useEffect(() => {
    return () => cleanupAudio();
  }, []);

  // Volume history for moving recorder wave
  const historyRef = useRef(new Array(80).fill(4));

  // Visualise the playing audio on canvas
  const startVisualiser = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Check if AudioContext needs setup
    if (!audioContextRef.current && audioRef.current) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaElementSource(audioRef.current);
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
      sourceRef.current = source;
    }

    const analyser = analyserRef.current;
    if (!analyser) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationFrameRef.current = requestAnimationFrame(draw);
      analyser.getByteTimeDomainData(dataArray);

      ctx.clearRect(0, 0, width, height);

      // Calculate Root Mean Square (RMS) for absolute audio volume intensity
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const val = (dataArray[i] - 128) / 128; // Normalize to [-1.0, 1.0]
        sum += val * val;
      }
      const currentVolume = Math.sqrt(sum / dataArray.length);

      // Scale height
      const targetHeight = Math.max(currentVolume * height * 2.8, 4);

      // Push and shift
      historyRef.current.push(targetHeight);
      historyRef.current.shift();

      // PyPI sky-blue to yellow gradient
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, '#006DAD');
      gradient.addColorStop(0.5, '#4B8BBE');
      gradient.addColorStop(1, '#FFD43B');
      ctx.fillStyle = gradient;

      // Draw all historical bars centered vertically (moving recorder wave)
      const barWidth = width / historyRef.current.length;
      for (let i = 0; i < historyRef.current.length; i++) {
        const barHeight = historyRef.current[i];
        const x = i * barWidth;
        ctx.fillRect(x, height / 2 - barHeight / 2, barWidth - 1.5, barHeight);
      }
    };

    draw();
  };

  // Set initial flat/idle scrolling wave lines on mount/render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    let animId;
    const drawIdle = () => {
      animId = requestAnimationFrame(drawIdle);
      ctx.clearRect(0, 0, w, h);

      // Idle scrolling noise
      const targetHeight = 4 + Math.sin(Date.now() * 0.005) * 2;
      historyRef.current.push(targetHeight);
      historyRef.current.shift();
      
      const gradient = ctx.createLinearGradient(0, 0, w, 0);
      gradient.addColorStop(0, 'rgba(0, 109, 173, 0.15)');
      gradient.addColorStop(0.5, 'rgba(75, 139, 190, 0.15)');
      gradient.addColorStop(1, 'rgba(255, 212, 59, 0.15)');
      ctx.fillStyle = gradient;

      const barWidth = w / historyRef.current.length;
      for (let i = 0; i < historyRef.current.length; i++) {
        const barHeight = historyRef.current[i];
        const x = i * barWidth;
        ctx.fillRect(x, h / 2 - barHeight / 2, barWidth - 1.5, barHeight);
      }
    };

    if (!isSpeaking) {
      drawIdle();
    }
    
    return () => cancelAnimationFrame(animId);
  }, [isSpeaking]);

  const handleSubmit = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    cleanupAudio();
    setIsSpeaking(true);
    setStatusMsg('Generating audio waves...');

    try {
      const res = await fetch('/api/text-to-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = await res.json();

      if (data.audio_url) {
        setStatusMsg('Speaking...');
        
        // Load the new wave file into Audio element
        // Add random query param to prevent browser caching old WAV files
        const audioUrl = `${data.audio_url}?t=${Date.now()}`;
        
        const audio = new Audio(audioUrl);
        audioRef.current = audio;

        audio.oncanplaythrough = () => {
          audio.play();
          startVisualiser();
        };

        audio.onended = () => {
          setIsSpeaking(false);
          setStatusMsg('Speech finished successfully. ✨');
          cleanupAudio();
          // Draw a reset line
          const canvas = canvasRef.current;
          if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
          }
        };

        audio.onerror = () => {
          setIsSpeaking(false);
          setStatusMsg('Error playing audio in browser (pyttsx3 played locally).');
        };
      } else {
        setIsSpeaking(false);
        setStatusMsg('Speech synthesis logged on backend.');
      }
    } catch (err) {
      setIsSpeaking(false);
      setStatusMsg('Failed to connect to backend server.');
    }
  };

  return (
    <section className="feature" id="tts" ref={sectionRef}>
      <div className="section-container">
        <div className="feature__header fade-slide-up">
          <span className="feature__label">Feature 02</span>
          <h2 className="feature__title">Text → Speech</h2>
        </div>

        <div className="feature__panel fade-slide-up">
          {/* LEFT PANEL — Text Input (50% Width) */}
          <div className="feature__left">
            <p className="tts-label">Enter the thought to make the sound</p>
            <textarea
              className="tts-input"
              placeholder="Type something inspiring, funny, or utterly random..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button className="tts-submit" onClick={handleSubmit} disabled={isSpeaking}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M19.07 4.93a10 10 0 010 14.14" />
                <path d="M15.54 8.46a5 5 0 010 7.07" />
              </svg>
              {isSpeaking ? 'Speaking...' : 'Speak It Out'}
            </button>
          </div>

          {/* RIGHT PANEL — Symmetrical Waves (50% Width) */}
          <div className="feature__right">
            <div className="tts-wave-canvas-wrap">
              <canvas ref={canvasRef} width="400" height="140" />
            </div>
            {statusMsg && <p className="tts-status">{statusMsg}</p>}
            {!statusMsg && !isSpeaking && (
              <p className="tts-status" style={{ opacity: 0.4 }}>
                Audio waveform will play here
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
