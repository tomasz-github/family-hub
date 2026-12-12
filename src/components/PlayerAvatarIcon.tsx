import type { PlayerAvatar } from '../shared/types.ts';

interface PlayerAvatarIconProps {
  avatar: PlayerAvatar;
  color: string;
  size?: number;
  className?: string;
}

export function PlayerAvatarIcon({
  avatar,
  color,
  size = 44,
  className = '',
}: PlayerAvatarIconProps) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-2xl shrink-0 shadow-sm ${className}`}
      style={{ width: size, height: size, backgroundColor: color }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 40 40"
        className="w-[74%] h-[74%]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {avatar === 'fox' && (
          <g>
            <path d="M8 10L15 16L10 24L8 10Z" fill="#FFFFFF" />
            <path d="M32 10L25 16L30 24L32 10Z" fill="#FFFFFF" />
            <circle cx="20" cy="22" r="10" fill="#FFFFFF" />
            <circle cx="16.5" cy="21" r="1.6" fill="#0F172A" />
            <circle cx="23.5" cy="21" r="1.6" fill="#0F172A" />
            <path d="M18 25.5L20 27.5L22 25.5H18Z" fill="#0F172A" />
          </g>
        )}
        {avatar === 'owl' && (
          <g>
            <rect x="10" y="10" width="20" height="21" rx="9" fill="#FFFFFF" />
            <circle cx="15.5" cy="18.5" r="3.6" stroke="#0F172A" strokeWidth="1.8" />
            <circle cx="24.5" cy="18.5" r="3.6" stroke="#0F172A" strokeWidth="1.8" />
            <circle cx="15.5" cy="18.5" r="1.4" fill="#0F172A" />
            <circle cx="24.5" cy="18.5" r="1.4" fill="#0F172A" />
            <path d="M18.5 23L20 25.5L21.5 23H18.5Z" fill="#F59E0B" />
          </g>
        )}
        {avatar === 'bear' && (
          <g>
            <circle cx="12" cy="13" r="4.5" fill="#FFFFFF" />
            <circle cx="28" cy="13" r="4.5" fill="#FFFFFF" />
            <circle cx="20" cy="22" r="10.5" fill="#FFFFFF" />
            <circle cx="16.5" cy="20" r="1.5" fill="#0F172A" />
            <circle cx="23.5" cy="20" r="1.5" fill="#0F172A" />
            <ellipse cx="20" cy="24.5" rx="3.5" ry="2.5" fill="#CBD5E1" />
            <circle cx="20" cy="23.5" r="1.3" fill="#0F172A" />
          </g>
        )}
        {avatar === 'cat' && (
          <g>
            <path d="M9 9L16 15L10 21L9 9Z" fill="#FFFFFF" />
            <path d="M31 9L24 15L30 21L31 9Z" fill="#FFFFFF" />
            <circle cx="20" cy="22" r="10" fill="#FFFFFF" />
            <circle cx="16.5" cy="21" r="1.5" fill="#0F172A" />
            <circle cx="23.5" cy="21" r="1.5" fill="#0F172A" />
            <path d="M18.5 24.5L20 26L21.5 24.5H18.5Z" fill="#EF4444" />
          </g>
        )}
        {avatar === 'frog' && (
          <g>
            <circle cx="13.5" cy="14" r="4.2" fill="#FFFFFF" />
            <circle cx="26.5" cy="14" r="4.2" fill="#FFFFFF" />
            <ellipse cx="20" cy="23" rx="11.5" ry="9" fill="#FFFFFF" />
            <circle cx="13.5" cy="14" r="1.8" fill="#0F172A" />
            <circle cx="26.5" cy="14" r="1.8" fill="#0F172A" />
            <path d="M15 24.5C17 27 23 27 25 24.5" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {avatar === 'lion' && (
          <g>
            <circle cx="20" cy="20" r="13" fill="#FFFFFF" fillOpacity="0.4" />
            <circle cx="20" cy="20.5" r="9.5" fill="#FFFFFF" />
            <circle cx="16.5" cy="19.5" r="1.5" fill="#0F172A" />
            <circle cx="23.5" cy="19.5" r="1.5" fill="#0F172A" />
            <path d="M18.5 23.5H21.5L20 25.5L18.5 23.5Z" fill="#0F172A" />
          </g>
        )}
        {avatar === 'panda' && (
          <g>
            <circle cx="11.5" cy="12.5" r="4" fill="#0F172A" />
            <circle cx="28.5" cy="12.5" r="4" fill="#0F172A" />
            <circle cx="20" cy="21.5" r="10.5" fill="#FFFFFF" />
            <ellipse cx="16" cy="20.5" rx="2.6" ry="3.2" fill="#0F172A" />
            <ellipse cx="24" cy="20.5" rx="2.6" ry="3.2" fill="#0F172A" />
            <circle cx="16" cy="20" r="1" fill="#FFFFFF" />
            <circle cx="24" cy="20" r="1" fill="#FFFFFF" />
            <circle cx="20" cy="24.5" r="1.4" fill="#0F172A" />
          </g>
        )}
        {avatar === 'rabbit' && (
          <g>
            <rect x="13" y="6" width="4.5" height="12" rx="2.2" fill="#FFFFFF" />
            <rect x="22.5" y="6" width="4.5" height="12" rx="2.2" fill="#FFFFFF" />
            <circle cx="20" cy="24" r="9.5" fill="#FFFFFF" />
            <circle cx="16.5" cy="22.5" r="1.5" fill="#0F172A" />
            <circle cx="23.5" cy="22.5" r="1.5" fill="#0F172A" />
            <circle cx="20" cy="25.5" r="1.4" fill="#EC4899" />
          </g>
        )}
      </svg>
    </div>
  );
}
