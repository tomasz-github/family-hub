import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
}

export function QrCodeSvg({ value, size = 240, className = '' }: QrCodeSvgProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    QRCode.toString(value, {
      type: 'svg',
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((svg) => {
        if (!cancelled) {
          setSvgMarkup(svg);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSvgMarkup('');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [value]);

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-label={`Kod QR dołączenia: ${value}`}
    >
      {svgMarkup ? (
        <div
          className="w-full h-full [&>svg]:w-full [&>svg]:h-full [&>svg]:block"
          dangerouslySetInnerHTML={{ __html: svgMarkup }}
        />
      ) : (
        <div className="text-xs text-slate-500 text-center">Generowanie kodu QR…</div>
      )}
    </div>
  );
}
