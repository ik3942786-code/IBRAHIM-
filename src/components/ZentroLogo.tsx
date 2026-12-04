import React from 'react';

interface ZentroLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export const ZentroLogo: React.FC<ZentroLogoProps> = ({
  size = 'md',
  showText = true,
  className = '',
}) => {
  const iconDimensions =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-16 w-16' : 'h-9 w-9';

  const textSize =
    size === 'sm'
      ? 'text-sm tracking-[0.16em]'
      : size === 'lg'
        ? 'text-2xl tracking-[0.2em]'
        : 'text-base tracking-[0.18em]';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className={`relative flex shrink-0 items-center justify-center ${iconDimensions}`}>
        <div className="absolute inset-0 rounded-xl bg-purple-600/35 blur-md" />
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative h-full w-full drop-shadow-[0_0_12px_rgba(168,85,247,0.55)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="zentroFrame" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E113A" />
              <stop offset="100%" stopColor="#090612" />
            </linearGradient>
            <linearGradient id="zentroStroke" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#C084FC" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#5B21B6" />
            </linearGradient>
            <linearGradient id="zentroZ" x1="18" y1="18" x2="46" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5F3FF" />
              <stop offset="55%" stopColor="#C084FC" />
              <stop offset="100%" stopColor="#9333EA" />
            </linearGradient>
          </defs>

          <rect
            x="3"
            y="3"
            width="58"
            height="58"
            rx="16"
            fill="url(#zentroFrame)"
            stroke="url(#zentroStroke)"
            strokeWidth="2"
          />

          <path
            d="M14 10H22M42 54H50"
            stroke="#A855F7"
            strokeOpacity="0.55"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          <path
            d="M20 20H44L21 44H44"
            stroke="url(#zentroZ)"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <circle cx="44" cy="20" r="2.5" fill="#F3E8FF" />
          <circle cx="20" cy="44" r="2.5" fill="#A855F7" />
        </svg>
      </div>

      {showText && (
        <span
          className={`font-display font-semibold uppercase whitespace-nowrap shrink-0 bg-gradient-to-r from-white via-purple-100 to-purple-400 bg-clip-text text-transparent ${textSize}`}
        >
          ZENTRO <span className="text-purple-400">AI</span>
        </span>
      )}
    </div>
  );
};
