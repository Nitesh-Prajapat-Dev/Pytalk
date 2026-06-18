import { useState, useRef, useEffect, useCallback } from 'react';

export default function AudioToTextSection() {
  const [isRecording, setIsRecording] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | recording | processing | done | error
  const [transcript, setTranscript] = useState('');
  const [displayText, setDisplayText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const pollRef = useRef(null);
  const typeTimerRef = useRef(null);
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);

  // Audio Context and Stream References for Web Audio Visualiser
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const sourceRef = useRef(null);
  const animationFrameRef = useRef(null);
  const localStreamRef = useRef(null);

  // Intersection observer for scroll animations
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

  // Typewriter reveal effect for transcription text
  useEffect(() => {
    if (!transcript) return;
    let i = 0;
    setDisplayText('');
    clearInterval(typeTimerRef.current);
    typeTimerRef.current = setInterval(() => {
      setDisplayText(transcript.slice(0, i + 1));
      i++;
      if (i >= transcript.length) clearInterval(typeTimerRef.current);
    }, 30);
    return () => clearInterval(typeTimerRef.current);
  }, [transcript]);

  // Clean up audio streams and loops
  const cleanupAudio = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupAudio();
      clearInterval(pollRef.current);
      clearInterval(typeTimerRef.current);
    };
  }, []);

  // Volume history for moving recorder wave
  const historyRef = useRef(new Array(70).fill(4));

  // Real-time canvas drawing loop based on mic input
  const drawWave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const analyser = analyserRef.current;
    const dataArray = dataArrayRef.current;

    const width = canvas.width;
    const height = canvas.height;

    const draw = () => {
      animationFrameRef.current = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, width, height);

      // Light background tint
      ctx.fillStyle = 'rgba(0, 109, 173, 0.01)';
      ctx.fillRect(0, 0, width, height);

      let currentVolume = 0;

      if (analyser && dataArray) {
        analyser.getByteTimeDomainData(dataArray);

        // Calculate Root Mean Square (RMS) for absolute audio volume intensity
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const val = (dataArray[i] - 128) / 128; // Normalize to [-1.0, 1.0]
          sum += val * val;
        }
        currentVolume = Math.sqrt(sum / dataArray.length);
      }

      // Add a bit of smooth noise if recording is active but quiet
      let targetHeight = 4;
      if (analyser) {
        targetHeight = Math.max(currentVolume * height * 2.2, 4 + Math.random() * 2);
      } else {
        // Subtle ripple idle wave
        targetHeight = 4 + Math.sin(Date.now() * 0.005) * 2;
      }

      // Push to history array and shift
      historyRef.current.push(targetHeight);
      historyRef.current.shift();

      // PyPI sky-blue to yellow gradient
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, '#006DAD');
      gradient.addColorStop(0.5, '#4B8BBE');
      gradient.addColorStop(1, '#FFD43B');
      ctx.fillStyle = gradient;

      // Draw all historical bars centered vertically to look like a voice memo wave
      const barWidth = width / historyRef.current.length;
      
      for (let i = 0; i < historyRef.current.length; i++) {
        const barHeight = historyRef.current[i];
        const x = i * barWidth;
        // Symmetrical centering
        ctx.fillRect(x, height / 2 - barHeight / 2, barWidth - 1.5, barHeight);
      }
    };

    draw();
  };

  // Start Web Audio Context with Microphone access
  const startMicVisualiser = async () => {
    try {
      cleanupAudio();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;

      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      dataArrayRef.current = dataArray;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      sourceRef.current = source;

      drawWave();
    } catch (err) {
      console.warn('Microphone visual access denied. Waveform falls back to idle.', err);
      drawWave(); // fallbacks to flat line
    }
  };

  // Poll backend speech translation progress
  const startPolling = useCallback(() => {
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch('/api/recording-status');
        const data = await res.json();
        if (data.status === 'processing') {
          setStatus('processing');
          setStatusMsg('Materialising the audio waves...');
        }
        if (data.status === 'done' || data.status === 'error') {
          clearInterval(pollRef.current);
          setIsRecording(false);
          setStatus(data.status);
          setTranscript(data.transcript || '');
          setStatusMsg('');
          cleanupAudio();
        }
      } catch {
        // Continue polling
      }
    }, 800);
  }, []);

  const handleMicClick = async () => {
    if (isRecording) {
      // Send stop signal
      await fetch('/api/stop-recording', { method: 'POST' });
      setStatusMsg('Materialising the audio waves...');
      return;
    }

    setTranscript('');
    setDisplayText('');
    setStatus('recording');
    setIsRecording(true);
    setStatusMsg('Vibing the audio...');

    try {
      await fetch('/api/start-recording', { method: 'POST' });
      await startMicVisualiser();
      startPolling();
    } catch {
      setStatus('error');
      setIsRecording(false);
      setStatusMsg('Failed to connect to Python backend');
      cleanupAudio();
    }
  };

  return (
    <section className="feature" id="stt" ref={sectionRef}>
      <div className="section-container">
        <div className="feature__header fade-slide-up">
          <span className="feature__label">Feature 01</span>
          <h2 className="feature__title">Audio → Text</h2>
        </div>

        <div className="feature__panel fade-slide-up">
          {/* LEFT PANEL — Voice Recording + Live Waves (50% Width) */}
          <div className="feature__left">
            <button
              className={`mic-btn ${isRecording ? 'recording' : ''}`}
              onClick={handleMicClick}
              aria-label={isRecording ? 'Stop recording' : 'Start recording'}
            >
              {isRecording && <span className="mic-btn__ring" />}
              {isRecording ? (
                <svg viewBox="0 0 24 24">
                  <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24">
                  <rect x="9" y="2" width="6" height="12" rx="3" />
                  <path d="M5 10a7 7 0 0014 0" />
                  <line x1="12" y1="17" x2="12" y2="22" />
                  <line x1="8" y1="22" x2="16" y2="22" />
                </svg>
              )}
            </button>

            {/* Real Wave Canvas */}
            <div className="wave-canvas-wrap">
              <canvas ref={canvasRef} width="360" height="90" />
            </div>

            <p className="status-text">
              {isRecording ? 'Listening via PyAudio...' : status === 'idle' ? 'Click the mic to begin' : ''}
            </p>
          </div>

          {/* RIGHT PANEL — Speech Transcript (50% Width) */}
          <div className="feature__right">
            {status === 'idle' && (
              <p className="status-text" style={{ opacity: 0.4 }}>
                Your audio text translation will appear here
              </p>
            )}

            {(status === 'recording' || status === 'processing') && (
              <p className="status-text vibing">{statusMsg}</p>
            )}

            {(status === 'done' || status === 'error') && displayText && (
              <p className={`transcript-text ${displayText.length < transcript.length ? 'typing' : ''}`}>
                {displayText}
              </p>
            )}

            {status === 'error' && !transcript && (
              <p className="status-text" style={{ color: '#dc2626' }}>
                Could not connect to microphone. Verify setup.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
