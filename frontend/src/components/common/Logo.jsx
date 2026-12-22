'use client';
import React from 'react';

export default function Logo({ size = 'default', showText = true, lightMode = false }) {
  const iconSizes = {
    small: 'w-7 h-7',
    default: 'w-9 h-9',
    large: 'w-12 h-12',
    hero: 'w-16 h-16'
  };

  const textSizes = {
    small: 'text-lg',
    default: 'text-xl',
    large: 'text-2xl',
    hero: 'text-4xl'
  };

  return (
    <div className="flex items-center gap-3 select-none">
      {/* Interlocking Geometric Shield Logo Icon */}
      <div className={`relative ${iconSizes[size] || iconSizes.default} flex items-center justify-center flex-shrink-0`}>
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-sm transition-transform duration-300 hover:scale-105"
        >
          {/* Outer Shield Facet 1 (Deep Blue) */}
          <path
            d="M50 8L88 22V52C88 74 50 92 50 92C50 92 12 74 12 52V22L50 8Z"
            fill="url(#shield-gradient-bg)"
            stroke={lightMode ? "#3B82F6" : "#2563EB"}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />

          {/* Interlocking Geometric Inner Angle Facet */}
          <path
            d="M50 14L82 26V50C82 68 50 84 50 84V14Z"
            fill="url(#shield-gradient-light)"
            opacity="0.35"
          />

          {/* Precision Subtle Checkmark Badge */}
          <path
            d="M34 50L45 61L66 38"
            stroke="#FFFFFF"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Subtle Accent Node */}
          <circle cx="50" cy="24" r="3.5" fill="#60A5FA" />

          {/* Gradients */}
          <defs>
            <linearGradient id="shield-gradient-bg" x1="12" y1="8" x2="88" y2="92" gradientUnits="userSpaceOnUse">
              <stop stopColor="#1E40AF" />
              <stop offset="0.5" stopColor="#1D4ED8" />
              <stop offset="1" stopColor="#0F172A" />
            </linearGradient>
            <linearGradient id="shield-gradient-light" x1="50" y1="14" x2="82" y2="84" gradientUnits="userSpaceOnUse">
              <stop stopColor="#60A5FA" />
              <stop offset="1" stopColor="#2563EB" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {showText && (
        <span className={`font-bold tracking-tight leading-none ${textSizes[size] || textSizes.default} ${lightMode ? 'text-white' : 'text-slate-900'}`}>
          Certi<span className="text-blue-600">Flow</span>
        </span>
      )}
    </div>
  );
}
