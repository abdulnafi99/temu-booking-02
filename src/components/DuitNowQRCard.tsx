import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';

interface DuitNowQRCardProps {
  merchantName: string;
  merchantId: string;
  amountRM: number;
  referenceCode: string;
  compact?: boolean;
}

/**
 * Generates a deterministic 21x21 QR-like visual matrix with authentic finder patterns
 * seeded from the booking reference and amount.
 */
function buildDeterministicMatrix(seedText: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      const inCenterLogo = r >= 8 && r <= 12 && c >= 8 && c <= 12;
      if (inTopLeft || inTopRight || inBottomLeft || inCenterLogo) continue;

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619) >>> 0;
      grid[r][c] = (hash & 7) < 4;
    }
  }

  return grid;
}

export const DuitNowQRCard: React.FC<DuitNowQRCardProps> = ({
  merchantName,
  merchantId,
  amountRM,
  referenceCode,
  compact = false,
}) => {
  const [copied, setCopied] = useState(false);
  const matrix = useMemo(
    () => buildDeterministicMatrix(`${merchantId}|${referenceCode}|${amountRM.toFixed(2)}`),
    [merchantId, referenceCode, amountRM]
  );

  const handleCopyRef = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(referenceCode).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadQR = () => {
    const cell = 10;
    const pad = 20;
    const dim = matrix.length * cell + pad * 2;
    const rects = matrix
      .flatMap((row, r) =>
        row.map((on, c) =>
          on
            ? `<rect x="${pad + c * cell}" y="${pad + r * cell}" width="${cell}" height="${cell}" rx="2" fill="#0F172A" />`
            : ''
        )
      )
      .join('');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${dim}" height="${dim + 64}" viewBox="0 0 ${dim} ${dim + 64}">
      <rect width="100%" height="100%" rx="20" fill="#FFFFFF"/>
      <rect x="0" y="0" width="100%" height="44" rx="12" fill="#ED2E67"/>
      <text x="${dim / 2}" y="28" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-weight="700" font-size="14">DuitNow QR · RM ${amountRM.toFixed(2)}</text>
      <g transform="translate(0, 44)">${rects}</g>
      <text x="${dim / 2}" y="${dim + 52}" text-anchor="middle" fill="#475569" font-family="monospace" font-size="11">${merchantName} · ${referenceCode}</text>
    </svg>`;

    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DuitNow-QR-${referenceCode}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#ED2E67]/25 bg-white shadow-sm">
      {/* Authentic DuitNow Malaysia header strip */}
      <div className="flex items-center justify-between bg-[#ED2E67] px-4 py-3 text-white">
        <div>
          <p className="font-display text-sm font-bold tracking-tight">DuitNow QR</p>
          <p className="text-[11px] text-white/85">Malaysia National QR</p>
        </div>
        <div className="text-right font-mono tabular-nums">
          <p className="text-base font-bold">RM {amountRM.toFixed(2)}</p>
        </div>
      </div>

      <div className={`flex flex-col items-center ${compact ? 'p-4' : 'p-5'}`}>
        <div className="relative rounded-2xl border border-slate-200 bg-white p-3">
          <svg
            viewBox="0 0 210 210"
            className={compact ? 'h-40 w-40' : 'h-48 w-48'}
            role="img"
            aria-label={`Kod QR DuitNow untuk ${referenceCode}`}
          >
            <rect width="210" height="210" fill="#FFFFFF" />
            {matrix.map((row, r) =>
              row.map((on, c) =>
                on ? (
                  <rect
                    key={`${r}-${c}`}
                    x={c * 10 + 1}
                    y={r * 10 + 1}
                    width={8}
                    height={8}
                    rx={2}
                    fill="#0F172A"
                  />
                ) : null
              )
            )}
            {/* Center DuitNow emblem */}
            <rect x="82" y="82" width="46" height="46" rx="10" fill="#ED2E67" />
            <text
              x="105"
              y="109"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="800"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              DN
            </text>
          </svg>
        </div>

        <div className="mt-4 w-full space-y-1.5 text-center">
          <p className="font-display text-sm font-semibold text-slate-900">{merchantName}</p>
          <p className="font-mono text-xs text-slate-500 tabular-nums">
            ID: {merchantId} · Ruj: {referenceCode}
          </p>
          <p className="text-xs text-slate-500">
            Imbas menggunakan MAE, CIMB OCTO, Touch &apos;n Go eWallet, atau mana-mana aplikasi bank Malaysia.
          </p>
        </div>

        <div className="mt-4 flex w-full items-center gap-2">
          <button
            type="button"
            onClick={handleCopyRef}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 min-h-[40px] cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Disalin</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Salin Rujukan</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadQR}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#ED2E67]/30 bg-[#ED2E67]/8 px-3 py-2 text-xs font-medium text-[#BE185D] transition-colors hover:bg-[#ED2E67]/15 min-h-[40px] cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Simpan QR</span>
          </button>
        </div>
      </div>
    </div>
  );
};
