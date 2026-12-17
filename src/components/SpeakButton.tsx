import React, { useState } from 'react';
import { Volume2, Turtle } from 'lucide-react';
import { speakEnglish } from '../utils/audio';

interface SpeakButtonProps {
  text: string;
  rate?: number;
  label?: string;
  slowMode?: boolean;
  variant?: 'primary' | 'soft' | 'amber' | 'icon';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const SpeakButton: React.FC<SpeakButtonProps> = ({
  text,
  rate = 0.9,
  label,
  slowMode = false,
  variant = 'primary',
  size = 'md',
  className = '',
}) => {
  const [speaking, setSpeaking] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const effectiveRate = slowMode ? 0.65 : rate;
    speakEnglish(text, {
      rate: effectiveRate,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
  };

  const variantClasses = {
    primary:
      'bg-indigo-600 hover:bg-indigo-500 text-white border-b-4 border-indigo-800 shadow-sm',
    soft:
      'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-2 border-indigo-200',
    amber:
      'bg-amber-400 hover:bg-amber-300 text-amber-950 border-b-4 border-amber-600 shadow-sm',
    icon:
      'bg-white hover:bg-indigo-50 text-indigo-600 border-2 border-indigo-200 shadow-sm',
  }[variant];

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm rounded-xl gap-1.5',
    md: 'px-4 py-2.5 text-base rounded-2xl gap-2',
    lg: 'px-6 py-3.5 text-lg rounded-2xl gap-2.5',
  }[size];

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label ? `${label}: ${text}` : `Dengarkan pengucapan ${text}`}
      className={`btn-chunky inline-flex items-center justify-center font-bold cursor-pointer select-none ${variantClasses} ${sizeClasses} ${className}`}
    >
      {slowMode ? (
        <Turtle className="w-4 h-4 shrink-0" />
      ) : (
        <Volume2 className={`w-5 h-5 shrink-0 ${speaking ? 'animate-pulse' : ''}`} />
      )}

      {speaking && (
        <span className="inline-flex items-end gap-0.5 h-3.5" aria-hidden="true">
          <span className="w-1 h-full bg-current rounded-full sound-bar-1" />
          <span className="w-1 h-full bg-current rounded-full sound-bar-2" />
          <span className="w-1 h-full bg-current rounded-full sound-bar-3" />
        </span>
      )}

      {label && <span>{label}</span>}
    </button>
  );
};
