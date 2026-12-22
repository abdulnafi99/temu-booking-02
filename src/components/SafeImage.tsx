import React, { useState } from 'react';
import { CalendarDays } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  fallbackTitle,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-teal-50/60 to-slate-200/70 p-6 text-center ${className}`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/80 text-teal-700 shadow-sm">
          <CalendarDays className="h-6 w-6" />
        </div>
        <span className="mt-3 font-display text-sm font-semibold text-slate-700">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
