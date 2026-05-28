import React, { useState } from 'react';
import { Volume2, VolumeX, Sparkles, Binary } from 'lucide-react';
import { startAmbientNoise, stopAmbientNoise, setNoiseVolume } from '../utils/audio';

interface SoundSelectorProps {
  isPlaying: boolean;
}

export const SoundSelector: React.FC<SoundSelectorProps> = ({ isPlaying }) => {
  const [selected, setSelected] = useState<'none' | 'pink' | 'binaural'>('none');
  const [volume, setVolume] = useState(30);

  const handleSelect = (type: 'none' | 'pink' | 'binaural') => {
    setSelected(type);
    if (!isPlaying) return; // Only start active synthesis if the timer is actually running to avoid sudden ambient noise when idle
    
    if (type === 'none') {
      stopAmbientNoise();
    } else {
      startAmbientNoise(type, volume);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setVolume(val);
    setNoiseVolume(val);
  };

  // If the timer starts playing externally and they have noise pre-selected, let's trigger it.
  React.useEffect(() => {
    if (isPlaying && selected !== 'none') {
      startAmbientNoise(selected, volume);
    } else if (!isPlaying) {
      stopAmbientNoise();
    }
    return () => {
      stopAmbientNoise();
    };
  }, [isPlaying, selected]);

  return (
    <div className="w-full flex flex-col gap-3 py-3" id="sound-masking-selector">
      <div className="flex items-center justify-between pb-1 border-b border-white/5">
        <h3 className="text-xs font-semibold tracking-wider text-white/50 uppercase font-mono">
          Blindagem Sensorial (Áudio Ambient)
        </h3>
        {selected !== 'none' && !isPlaying && (
          <span className="text-[10px] text-[#007AFF] font-mono italic">
            Aciona ao iniciar o timer
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2" id="ambient-tiles">
        {/* Silence Option */}
        <button
          type="button"
          onClick={() => handleSelect('none')}
          className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all duration-200 cursor-pointer ${
            selected === 'none'
              ? 'bg-[#F5F5F7] border-[#F5F5F7] text-black shadow-lg shadow-white/5'
              : 'bg-white/5 border border-white/10 text-white/70 hover:bg-white/10'
          }`}
          id="sound-opt-silence"
        >
          <VolumeX className="w-4 h-4 mb-1" />
          <span className="text-xs font-medium">Silêncio</span>
          <span className="text-[10px] opacity-65">Padrão</span>
        </button>

        {/* Pink Noise / Rain Option */}
        <button
          type="button"
          onClick={() => handleSelect('pink')}
          className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all duration-200 cursor-pointer ${
            selected === 'pink'
              ? 'bg-[#007AFF] border-[#007AFF] text-white shadow-xl shadow-[#007AFF]/20'
              : 'bg-white/5 border border-white/10 text-white/70 hover:bg-white/10'
          }`}
          id="sound-opt-pink"
        >
          <Sparkles className="w-4 h-4 mb-1 animate-pulse" />
          <span className="text-xs font-medium">Ruído Rosa</span>
          <span className="text-[10px] opacity-80">Chuva</span>
        </button>

        {/* Binaural beats option */}
        <button
          type="button"
          onClick={() => handleSelect('binaural')}
          className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all duration-200 cursor-pointer ${
            selected === 'binaural'
              ? 'bg-[#007AFF] border-[#007AFF] text-white shadow-xl shadow-[#007AFF]/20'
              : 'bg-white/5 border border-white/10 text-white/70 hover:bg-white/10'
          }`}
          id="sound-opt-binaural"
        >
          <Binary className="w-4 h-4 mb-1" />
          <span className="text-xs font-medium">Alfa 10Hz</span>
          <span className="text-[10px] opacity-80">Binaural</span>
        </button>
      </div>

      {selected !== 'none' && (
        <div className="flex items-center gap-3 bg-white/5 p-2 px-3 rounded-xl border border-white/10">
          <Volume2 className="w-4 h-4 text-white/50" />
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={handleVolumeChange}
            className="flex-1 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#007AFF]"
            id="ambient-volume-slider"
          />
          <span className="text-xs text-white/60 font-mono w-6 text-right">
            {volume}%
          </span>
        </div>
      )}
    </div>
  );
};
