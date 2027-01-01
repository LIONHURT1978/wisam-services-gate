import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, className = '' }) => {
  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap select-none ${className}`}>
      <svg
        width={compact ? 28 : 32}
        height={compact ? 28 : 32}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="9" fill="url(#wisam_grad)" />
        <path
          d="M9 11.5L13.5 24.5L18 14.5L22.5 24.5L27 11.5"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="10" r="2" fill="#E0E7FF" />
        <defs>
          <linearGradient id="wisam_grad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0F172A" />
            <stop offset="0.55" stopColor="#1D4ED8" />
            <stop offset="1" stopColor="#6D28D9" />
          </linearGradient>
        </defs>
      </svg>
      {!compact && (
        <span
          className="font-bold tracking-tight text-slate-900 dark:text-white text-[17px]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          WISAM SERVICES
        </span>
      )}
    </span>
  );
};
