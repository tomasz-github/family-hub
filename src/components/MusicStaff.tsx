import type { NoteId } from '../shared/types.ts';

interface MusicStaffProps {
  noteId: NoteId;
  revealedLabel?: string | null;
  isCorrectHighlight?: boolean;
}

// Diatonic steps relative to bottom staff line (E4 = 0)
const NOTE_STEP_MAP: Record<NoteId, number> = {
  C4: -2,
  D4: -1,
  E4: 0,
  F4: 1,
  G4: 2,
  A4: 3,
  H4: 4,
  C5: 5,
  D5: 6,
  E5: 7,
  F5: 8,
  G5: 9,
  A5: 10,
  H5: 11,
};

export function MusicStaff({
  noteId,
  revealedLabel = null,
  isCorrectHighlight = false,
}: MusicStaffProps) {
  const step = NOTE_STEP_MAP[noteId];
  const stepSpacing = 14; // half of 28px line spacing
  const bottomLineY = 186; // E4 line
  const noteY = bottomLineY - step * stepSpacing;
  const noteX = 320;
  const stemUp = step < 4; // Below middle line H4 -> stem up; H4 and above -> stem down

  const staffLinesY = [0, 2, 4, 6, 8].map((s) => bottomLineY - s * stepSpacing);

  // Determine ledger lines needed
  const ledgerLinesY: number[] = [];
  if (step <= -2) {
    ledgerLinesY.push(bottomLineY - -2 * stepSpacing); // C4 ledger line
  }
  if (step >= 10) {
    ledgerLinesY.push(bottomLineY - 10 * stepSpacing); // A5 ledger line (also under H5)
  }

  const noteColor = isCorrectHighlight ? '#059669' : '#0F172A';

  return (
    <div className="w-full max-w-[540px] mx-auto select-none">
      <svg
        viewBox="0 0 520 250"
        className="w-full h-auto block"
        role="img"
        aria-label={
          revealedLabel
            ? `Pięciolinia w kluczu wiolinowym z nutą ${revealedLabel}`
            : 'Pięciolinia w kluczu wiolinowym z nutą do odgadnięcia'
        }
      >
        {/* Subtle warm staff background */}
        <rect
          x="8"
          y="10"
          width="504"
          height="230"
          rx="20"
          fill="#FFFFFF"
          stroke="#E2E8F0"
          strokeWidth="2"
        />

        {/* 5 Staff lines (E4, G4, H4, D5, F5) */}
        {staffLinesY.map((ly, idx) => (
          <line
            key={idx}
            x1="44"
            y1={ly}
            x2="476"
            y2={ly}
            stroke="#334155"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ))}

        {/* Authentic vector Treble Clef (Klucz wiolinowy) centered on G4 line (y=158) */}
        <g transform="translate(64, 50) scale(1.12)">
          <path
            d="M 28 118
               C 16 118, 9 109, 12 99
               C 15 90, 26 88, 32 95
               C 36 100, 34 109, 27 111
               C 25 112, 23 111, 22 109
               C 28 106, 29 99, 25 96
               C 20 92, 14 97, 15 104
               C 16 112, 26 116, 35 111
               C 47 105, 51 87, 41 76
               C 32 67, 17 70, 12 82
               C 6 95, 13 113, 29 119
               C 42 124, 55 115, 57 100
               C 59 83, 45 68, 31 58
               C 23 52, 20 42, 24 28
               C 27 16, 36 5, 42 4
               C 47 4, 49 11, 46 24
               C 42 39, 27 56, 20 68
               C 12 81, 10 95, 17 107
               M 37 11
               L 35 138
               C 34 148, 28 153, 21 151
               C 15 149, 13 142, 17 137
               C 21 133, 27 135, 27 140
               C 27 143, 24 145, 22 145"
            fill="none"
            stroke="#0F172A"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* G4 curl accent dot */}
          <circle cx="29" cy="96" r="3.4" fill="#0F172A" />
        </g>

        {/* Ledger lines for C4, A5, H5 */}
        {ledgerLinesY.map((ly, idx) => (
          <line
            key={`ledger-${idx}`}
            x1={noteX - 28}
            y1={ly}
            x2={noteX + 28}
            y2={ly}
            stroke="#0F172A"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        ))}

        {/* Highlight halo when answer is revealed */}
        {isCorrectHighlight && (
          <circle cx={noteX} cy={noteY} r="28" fill="#10B981" fillOpacity="0.18" />
        )}

        {/* Note stem (quarter note) */}
        <line
          x1={stemUp ? noteX + 14.5 : noteX - 14.5}
          y1={noteY}
          x2={stemUp ? noteX + 14.5 : noteX - 14.5}
          y2={stemUp ? noteY - 60 : noteY + 60}
          stroke={noteColor}
          strokeWidth="3.6"
          strokeLinecap="round"
        />

        {/* Notehead (classic tilted oval) */}
        <ellipse
          cx={noteX}
          cy={noteY}
          rx="16"
          ry="11.5"
          transform={`rotate(-18 ${noteX} ${noteY})`}
          fill={noteColor}
        />

        {/* Revealed note label next to notehead */}
        {revealedLabel && (
          <g transform={`translate(${noteX + 46}, ${noteY})`}>
            <rect
              x="0"
              y="-20"
              width="74"
              height="40"
              rx="10"
              fill="#ECFDF5"
              stroke="#10B981"
              strokeWidth="2"
            />
            <text
              x="37"
              y="7"
              textAnchor="middle"
              fill="#065F46"
              fontSize="22"
              fontWeight="800"
              fontFamily="JetBrains Mono, monospace"
            >
              {revealedLabel}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
