// Web Audio API Synthesizer for high-quality Apple-inspired chimes and ambient shielding.

let audioCtx: AudioContext | null = null;
let ambientSource: ScriptProcessorNode | OscillatorNode[] | null = null;
let ambientGainNode: GainNode | null = null;
let currentNoiseType: 'pink' | 'binaural' | 'none' = 'none';

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// Generates a crystal glass chime (ascending pentatonic harmonics)
export function playAscendingChime() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // Harmonic frequencies for an uplifting sound: E5, A5, C#6
    const freqs = [659.25, 880.00, 1109.73];
    
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      
      // Crisp bell-like exponential decay
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.08 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 1.2);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 1.3);
    });
  } catch (error) {
    console.warn('Audio Context not allowed or initialized yet', error);
  }
}

// Generates a calming deep chime for rest blocks
export function playDescendingChime() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    // Rich descending frequencies: C#5, A4, E4
    const freqs = [554.37, 440.00, 329.63];
    
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15, now + idx * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 1.5);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 1.6);
    });
  } catch (error) {
    console.warn('Audio Context not allowed or initialized yet', error);
  }
}

// Plays a single clean click for timer toggles
export function playHapticClick() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1500, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.04);
    
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.05);
  } catch {
    // Fail silently for subtle haptics
  }
}

// Noise algorithms:
// Pink Noise has a spectral density of 1/f. It sounds like a natural rain/waterfall.
function createPinkNoiseNode(ctx: AudioContext): ScriptProcessorNode {
  const bufferSize = 4096;
  const node = ctx.createScriptProcessor(bufferSize, 1, 1);
  
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  
  node.onaudioprocess = (e) => {
    const output = e.outputBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      
      // McCartney's Pink Noise algorithm
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      
      output[i] = pink * 0.11; // normalise volume slightly
    }
  };
  
  return node;
}

// Alpha Binaural Beats (100Hz Left, 110Hz Right -> 10Hz brainwave entrainment)
function startBinauralBeats(ctx: AudioContext): OscillatorNode[] {
  // Create left channel oscillator (100Hz)
  const oscL = ctx.createOscillator();
  oscL.frequency.value = 100;
  oscL.type = 'sine';

  const pannerL = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (pannerL) pannerL.pan.setValueAtTime(-1, ctx.currentTime);

  // Create right channel oscillator (110Hz - for 10Hz brain stimulation)
  const oscR = ctx.createOscillator();
  oscR.frequency.value = 110;
  oscR.type = 'sine';

  const pannerR = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (pannerR) pannerR.pan.setValueAtTime(1, ctx.currentTime);

  // Connect low-volume calming synth
  const oscGain = ctx.createGain();
  oscGain.gain.setValueAtTime(0.04, ctx.currentTime); // very subtle background hum

  if (pannerL && pannerR) {
    oscL.connect(pannerL);
    pannerL.connect(oscGain);

    oscR.connect(pannerR);
    pannerR.connect(oscGain);
  } else {
    oscL.connect(oscGain);
    oscR.connect(oscGain);
  }

  oscL.start();
  oscR.start();

  return [oscL, oscR];
}

export function startAmbientNoise(type: 'pink' | 'binaural' | 'none', volumePercent: number = 30) {
  try {
    const ctx = getAudioContext();
    
    // Stop any existing ambient first
    stopAmbientNoise();
    
    if (type === 'none') {
      currentNoiseType = 'none';
      return;
    }
    
    currentNoiseType = type;
    
    ambientGainNode = ctx.createGain();
    // Normalize volume curve
    ambientGainNode.gain.setValueAtTime((volumePercent / 100) * 0.5, ctx.currentTime);
    
    if (type === 'pink') {
      const node = createPinkNoiseNode(ctx);
      node.connect(ambientGainNode);
      ambientSource = node;
    } else if (type === 'binaural') {
      const oscs = startBinauralBeats(ctx);
      oscs.forEach(osc => osc.connect(ambientGainNode!));
      ambientSource = oscs;
    }
    
    ambientGainNode.connect(ctx.destination);
  } catch (error) {
    console.error('Failed to play ambient synthesis', error);
  }
}

export function setNoiseVolume(volumePercent: number) {
  if (ambientGainNode && audioCtx) {
    ambientGainNode.gain.setValueAtTime((volumePercent / 100) * 0.5, audioCtx.currentTime);
  }
}

export function stopAmbientNoise() {
  try {
    if (ambientSource) {
      if (Array.isArray(ambientSource)) {
        // Binaural oscillators
        ambientSource.forEach(osc => {
          try { osc.stop(); } catch {}
          try { osc.disconnect(); } catch {}
        });
      } else {
         // Pink noise ScriptProcessorNode
         ambientSource.disconnect();
      }
      ambientSource = null;
    }
    
    if (ambientGainNode) {
      ambientGainNode.disconnect();
      ambientGainNode = null;
    }
    currentNoiseType = 'none';
  } catch (error) {
    console.error('Failed to stop ambient noise', error);
  }
}

export function getCurrentAmbientType() {
  return currentNoiseType;
}
