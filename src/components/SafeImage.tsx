import { Shirt } from 'lucide-react';
import { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = 'relative overflow-hidden bg-[#f2ebe3]',
  fallbackLabel,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={containerClassName}>
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className={className}
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-[#6b5b51] bg-gradient-to-br from-[#f8f3ee] via-[#f2ebe3] to-[#f3e4e5]">
          <Shirt className="w-8 h-8 stroke-[1.25] text-[#b28c54]" aria-hidden="true" />
          <span className="text-sm font-serif tracking-wide text-center text-[#342923]">
            {fallbackLabel || alt}
          </span>
        </div>
      )}
    </div>
  );
}
