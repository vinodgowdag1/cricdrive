import React from 'react';

export const CricDriveLogo = ({ size = 'md', showText = true, className = '' }) => {
  const sizeMap = {
    sm: { img: 'w-8 h-8', title: 'text-lg', sub: 'text-[9px]' },
    md: { img: 'w-10 h-10', title: 'text-2xl', sub: 'text-[10px]' },
    lg: { img: 'w-14 h-14', title: 'text-3xl', sub: 'text-xs' },
    xl: { img: 'w-20 h-20', title: 'text-4xl sm:text-5xl', sub: 'text-sm' }
  };

  const currentSize = sizeMap[size] || sizeMap.md;

  return (
    <div className={`flex items-center space-x-3 group cursor-pointer select-none ${className}`}>
      {/* 3D Realistic Logo Icon Container with Ambient Glow */}
      <div className="relative flex items-center justify-center">
        <div className="absolute inset-0 bg-yellow-400/30 rounded-full blur-md group-hover:bg-yellow-400/60 transition-all duration-300 animate-pulse" />
        <img
          src="/logo.svg"
          alt="CricDrive 3D Logo"
          className={`${currentSize.img} relative z-10 filter drop-shadow-[0_8px_16px_rgba(0,0,0,0.6)] transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}
        />
      </div>

      {/* 3D Embossed Metallic Text Brand */}
      {showText && (
        <div className="flex flex-col">
          <div className={`font-extrabold font-heading tracking-wider flex items-center ${currentSize.title}`}>
            <span className="text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">CRIC</span>
            <span className="bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(247,184,1,0.5)] font-black">
              DRIVE
            </span>
          </div>
          <span className={`text-emerald-400/90 font-semibold tracking-widest uppercase -mt-1 ${currentSize.sub}`}>
            Pro Cricket Scoring
          </span>
        </div>
      )}
    </div>
  );
};
