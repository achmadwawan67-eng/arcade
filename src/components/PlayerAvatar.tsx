import React, { useState } from 'react';

interface PlayerAvatarProps {
  avatarUrl: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'w-7 h-7 text-xs',
  md: 'w-9 h-9 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

const EMBLEM_CONFIG: Record<
  string,
  { bg: string; stroke: string; shape: 'diamond' | 'hex' | 'prism' | 'crest' }
> = {
  'avatar:cobalt': { bg: '#1E3A8A', stroke: '#93C5FD', shape: 'diamond' },
  'avatar:emerald': { bg: '#064E3B', stroke: '#6EE7B7', shape: 'hex' },
  'avatar:amber': { bg: '#78350F', stroke: '#FCD34D', shape: 'prism' },
  'avatar:crimson': { bg: '#7F1D1D', stroke: '#FCA5A5', shape: 'crest' },
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  avatarUrl,
  name,
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeCls = SIZE_CLASSES[size];
  const emblem = EMBLEM_CONFIG[avatarUrl];

  if (emblem) {
    return (
      <div
        className={`${sizeCls} rounded-lg flex items-center justify-center shrink-0 border border-white/10 ${className}`}
        style={{ backgroundColor: emblem.bg }}
        aria-label={name}
      >
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          {emblem.shape === 'diamond' && (
            <path
              d="M16 4L27 16L16 28L5 16L16 4Z"
              stroke={emblem.stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          )}
          {emblem.shape === 'hex' && (
            <path
              d="M16 3L26 9V23L16 29L6 23V9L16 3Z"
              stroke={emblem.stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          )}
          {emblem.shape === 'prism' && (
            <path
              d="M16 4L28 25H4L16 4Z"
              stroke={emblem.stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          )}
          {emblem.shape === 'crest' && (
            <path
              d="M7 6H25V16C25 22.5 16 28 16 28C16 28 7 22.5 7 16V6Z"
              stroke={emblem.stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          )}
          <circle cx="16" cy="16" r="3" fill={emblem.stroke} />
        </svg>
      </div>
    );
  }

  if (!imgFailed && avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeCls} rounded-lg object-cover shrink-0 border border-slate-700/80 bg-slate-800 ${className}`}
      />
    );
  }

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'KA';

  return (
    <div
      className={`${sizeCls} rounded-lg bg-slate-800 border border-slate-700 text-slate-200 font-semibold flex items-center justify-center shrink-0 ${className}`}
      aria-label={name}
    >
      {initials}
    </div>
  );
};
