import React from 'react';
import { AVATAR_ACCESSORIES } from '../data/gamification';
import { UserProgress } from '../types/learning';

interface OwlMascotProps {
  equipped?: UserProgress['equippedAccessories'];
  mood?: 'happy' | 'excited' | 'thinking' | 'speaking';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function getEmoji(id: string | null | undefined): string | null {
  if (!id) return null;
  return AVATAR_ACCESSORIES.find((a) => a.id === id)?.emoji ?? null;
}

export const OwlMascot: React.FC<OwlMascotProps> = ({
  equipped,
  mood = 'happy',
  size = 'md',
  className = '',
}) => {
  const hat = getEmoji(equipped?.hat);
  const glasses = getEmoji(equipped?.glasses);
  const neck = getEmoji(equipped?.neck);
  const buddy = getEmoji(equipped?.buddy);

  const sizeClasses = {
    sm: 'w-14 h-14',
    md: 'w-24 h-24',
    lg: 'w-36 h-36',
  }[size];

  const hatSize = {
    sm: 'text-lg -top-2',
    md: 'text-3xl -top-4',
    lg: 'text-5xl -top-6',
  }[size];

  const glassesSize = {
    sm: 'text-base top-4',
    md: 'text-3xl top-6',
    lg: 'text-4xl top-10',
  }[size];

  const neckSize = {
    sm: 'text-sm bottom-1',
    md: 'text-2xl bottom-2',
    lg: 'text-3xl bottom-3',
  }[size];

  const buddySize = {
    sm: 'text-base -right-2 bottom-0',
    md: 'text-2xl -right-3 bottom-1',
    lg: 'text-4xl -right-4 bottom-2',
  }[size];

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${sizeClasses} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 200 200"
        className={`w-full h-full drop-shadow-md ${
          mood === 'excited' ? 'animate-float' : ''
        }`}
      >
        {/* Soft aura */}
        <circle cx="100" cy="108" r="82" fill="#E0E7FF" opacity="0.55" />
        {/* Ear tufts */}
        <polygon points="52,66 42,32 78,52" fill="#4338CA" />
        <polygon points="148,66 158,32 122,52" fill="#4338CA" />
        {/* Body */}
        <ellipse cx="100" cy="116" rx="54" ry="58" fill="#6366F1" />
        {/* Belly */}
        <ellipse cx="100" cy="126" rx="36" ry="40" fill="#EEF2FF" />
        {/* Wings */}
        <ellipse
          cx="44"
          cy="120"
          rx="14"
          ry="30"
          transform={mood === 'excited' ? 'rotate(28 44 120)' : 'rotate(14 44 120)'}
          fill="#4F46E5"
        />
        <ellipse
          cx="156"
          cy="120"
          rx="14"
          ry="30"
          transform={mood === 'excited' ? 'rotate(-28 156 120)' : 'rotate(-14 156 120)'}
          fill="#4F46E5"
        />
        {/* Eyes */}
        <circle cx="78" cy="86" r="22" fill="#FFFFFF" />
        <circle cx="122" cy="86" r="22" fill="#FFFFFF" />
        <circle
          cx={mood === 'thinking' ? 82 : 80}
          cy={mood === 'thinking' ? 82 : 87}
          r="11"
          fill="#1E1B4B"
        />
        <circle
          cx={mood === 'thinking' ? 126 : 120}
          cy={mood === 'thinking' ? 82 : 87}
          r="11"
          fill="#1E1B4B"
        />
        <circle cx="84" cy="82" r="4" fill="#FFFFFF" />
        <circle cx="124" cy="82" r="4" fill="#FFFFFF" />
        {/* Rosy cheeks */}
        <ellipse cx="58" cy="103" rx="8" ry="5" fill="#FDA4AF" opacity="0.7" />
        <ellipse cx="142" cy="103" rx="8" ry="5" fill="#FDA4AF" opacity="0.7" />
        {/* Beak */}
        <polygon
          points={mood === 'speaking' ? '92,96 108,96 100,114' : '92,96 108,96 100,110'}
          fill="#F59E0B"
        />
        {mood === 'speaking' && (
          <ellipse cx="100" cy="108" rx="5" ry="4" fill="#B45309" />
        )}
        {/* Belly star */}
        <polygon
          points="100,126 106,138 119,140 109,149 112,162 100,156 88,162 91,149 81,140 94,138"
          fill="#FBBF24"
        />
        {/* Feet */}
        <ellipse cx="82" cy="174" rx="12" ry="6" fill="#F59E0B" />
        <ellipse cx="118" cy="174" rx="12" ry="6" fill="#F59E0B" />
      </svg>

      {hat && (
        <span
          className={`absolute left-1/2 -translate-x-1/2 leading-none drop-shadow ${hatSize}`}
        >
          {hat}
        </span>
      )}
      {glasses && (
        <span
          className={`absolute left-1/2 -translate-x-1/2 leading-none drop-shadow ${glassesSize}`}
        >
          {glasses}
        </span>
      )}
      {neck && (
        <span
          className={`absolute left-1/2 -translate-x-1/2 leading-none drop-shadow ${neckSize}`}
        >
          {neck}
        </span>
      )}
      {buddy && (
        <span className={`absolute leading-none animate-float drop-shadow ${buddySize}`}>
          {buddy}
        </span>
      )}
    </div>
  );
};
