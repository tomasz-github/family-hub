import type { ReactNode } from 'react';
import type { RoadSignCode } from '../shared/roadSigns.ts';

interface RoadSignSvgProps {
  code: RoadSignCode;
  size?: number;
}

function WarningTriangle({
  children,
  inverted = false,
}: {
  children?: ReactNode;
  inverted?: boolean;
}) {
  const points = inverted ? '22,38 178,38 100,174' : '100,22 182,168 18,168';
  return (
    <g>
      <polygon
        points={points}
        fill="#FACC15"
        stroke="#DC2626"
        strokeWidth="16"
        strokeLinejoin="round"
      />
      {children}
    </g>
  );
}

function ProhibitionCircle({
  children,
  blueBg = false,
}: {
  children?: ReactNode;
  blueBg?: boolean;
}) {
  return (
    <g>
      <circle
        cx="100"
        cy="100"
        r="78"
        fill={blueBg ? '#0284C7' : '#FFFFFF'}
        stroke="#DC2626"
        strokeWidth="18"
      />
      {children}
    </g>
  );
}

function MandatoryCircle({ children }: { children: ReactNode }) {
  return (
    <g>
      <circle cx="100" cy="100" r="82" fill="#0284C7" />
      <circle
        cx="100"
        cy="100"
        r="76"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4"
      />
      {children}
    </g>
  );
}

function InfoSquare({ children }: { children: ReactNode }) {
  return (
    <g>
      <rect
        x="20"
        y="20"
        width="160"
        height="160"
        rx="18"
        fill="#0284C7"
        stroke="#1E3A8A"
        strokeWidth="2"
      />
      <rect
        x="27"
        y="27"
        width="146"
        height="146"
        rx="13"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="4"
      />
      {children}
    </g>
  );
}

export function RoadSignSvg({ code, size = 210 }: RoadSignSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label="Znak drogowy"
      className="mx-auto drop-shadow-sm select-none"
    >
      {/* A-1: Niebezpieczny zakręt w prawo */}
      {code === 'A-1' && (
        <WarningTriangle>
          <path
            d="M84 150 L84 114 Q84 96 102 90 L118 85"
            fill="none"
            stroke="#111827"
            strokeWidth="13"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="134,80 107,71 114,98" fill="#111827" />
        </WarningTriangle>
      )}

      {/* A-2: Niebezpieczny zakręt w lewo */}
      {code === 'A-2' && (
        <WarningTriangle>
          <path
            d="M116 150 L116 114 Q116 96 98 90 L82 85"
            fill="none"
            stroke="#111827"
            strokeWidth="13"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="66,80 93,71 86,98" fill="#111827" />
        </WarningTriangle>
      )}

      {/* A-7: Ustąp pierwszeństwa */}
      {code === 'A-7' && <WarningTriangle inverted />}

      {/* A-9: Przejazd kolejowy z zaporami */}
      {code === 'A-9' && (
        <WarningTriangle>
          <rect x="52" y="114" width="96" height="8" rx="2" fill="#111827" />
          <rect x="52" y="138" width="96" height="8" rx="2" fill="#111827" />
          <path
            d="M64 106 L64 152 M82 106 L82 152 M100 106 L100 152 M118 106 L118 152 M136 106 L136 152"
            stroke="#111827"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </WarningTriangle>
      )}

      {/* A-10: Przejazd kolejowy bez zapór */}
      {code === 'A-10' && (
        <WarningTriangle>
          {/* Smoke */}
          <circle cx="80" cy="84" r="6" fill="#111827" />
          <circle cx="94" cy="76" r="8" fill="#111827" />
          <circle cx="110" cy="72" r="9" fill="#111827" />
          {/* Chimney & boiler */}
          <rect x="70" y="96" width="10" height="20" fill="#111827" />
          <rect x="64" y="112" width="48" height="24" rx="4" fill="#111827" />
          {/* Cabin */}
          <rect x="108" y="98" width="24" height="38" rx="2" fill="#111827" />
          <rect x="114" y="104" width="12" height="12" fill="#FACC15" />
          {/* Cowcatcher & wheels */}
          <polygon points="64,136 54,148 68,148" fill="#111827" />
          <circle cx="76" cy="144" r="7" fill="#111827" />
          <circle cx="96" cy="144" r="7" fill="#111827" />
          <circle cx="120" cy="144" r="8" fill="#111827" />
        </WarningTriangle>
      )}

      {/* A-17: Dzieci */}
      {code === 'A-17' && (
        <WarningTriangle>
          {/* Taller child */}
          <circle cx="86" cy="86" r="7" fill="#111827" />
          <path
            d="M86 95 L82 122 L70 148 M82 122 L95 148 M86 100 L70 112 M86 100 L103 108"
            stroke="#111827"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Smaller child */}
          <circle cx="116" cy="96" r="6" fill="#111827" />
          <path
            d="M116 104 L114 126 L104 148 M114 126 L126 148 M116 108 L103 114 M116 108 L129 120"
            stroke="#111827"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </WarningTriangle>
      )}

      {/* A-29: Sygnały świetlne */}
      {code === 'A-29' && (
        <WarningTriangle>
          <rect x="85" y="76" width="30" height="74" rx="8" fill="#111827" />
          <circle cx="100" cy="91" r="8" fill="#DC2626" />
          <circle cx="100" cy="113" r="8" fill="#F59E0B" />
          <circle cx="100" cy="135" r="8" fill="#16A34A" />
        </WarningTriangle>
      )}

      {/* A-30: Inne niebezpieczeństwo */}
      {code === 'A-30' && (
        <WarningTriangle>
          <rect x="93" y="74" width="14" height="50" rx="7" fill="#111827" />
          <circle cx="100" cy="140" r="8.5" fill="#111827" />
        </WarningTriangle>
      )}

      {/* B-1: Zakaz ruchu w obu kierunkach */}
      {code === 'B-1' && <ProhibitionCircle />}

      {/* B-2: Zakaz wjazdu */}
      {code === 'B-2' && (
        <g>
          <circle cx="100" cy="100" r="82" fill="#DC2626" />
          <rect x="38" y="86" width="124" height="28" rx="4" fill="#FFFFFF" />
        </g>
      )}

      {/* B-9: Zakaz wjazdu rowerów */}
      {code === 'B-9' && (
        <ProhibitionCircle>
          <circle
            cx="68"
            cy="118"
            r="19"
            fill="none"
            stroke="#111827"
            strokeWidth="6.5"
          />
          <circle
            cx="132"
            cy="118"
            r="19"
            fill="none"
            stroke="#111827"
            strokeWidth="6.5"
          />
          <path
            d="M68 118 L92 88 L122 88 L132 118 M92 88 L100 118 L68 118 M87 76 L99 76 M118 76 L128 76 L122 88"
            fill="none"
            stroke="#111827"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </ProhibitionCircle>
      )}

      {/* B-20: STOP */}
      {code === 'B-20' && (
        <g>
          <polygon
            points="66,18 134,18 182,66 182,134 134,182 66,182 18,134 18,66"
            fill="#DC2626"
          />
          <polygon
            points="69,25 131,25 175,69 175,131 131,175 69,175 25,131 25,69"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="5"
          />
          <text
            x="100"
            y="115"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="44"
            fontWeight="900"
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="2"
          >
            STOP
          </text>
        </g>
      )}

      {/* B-21: Zakaz skręcania w lewo */}
      {code === 'B-21' && (
        <ProhibitionCircle>
          <path
            d="M116 144 L116 98 Q116 82 98 82 L76 82"
            fill="none"
            stroke="#111827"
            strokeWidth="13"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="56,82 84,65 84,99" fill="#111827" />
          <line
            x1="46"
            y1="46"
            x2="154"
            y2="154"
            stroke="#DC2626"
            strokeWidth="14"
            strokeLinecap="round"
          />
        </ProhibitionCircle>
      )}

      {/* B-22: Zakaz skręcania w prawo */}
      {code === 'B-22' && (
        <ProhibitionCircle>
          <path
            d="M84 144 L84 98 Q84 82 102 82 L124 82"
            fill="none"
            stroke="#111827"
            strokeWidth="13"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="144,82 116,65 116,99" fill="#111827" />
          <line
            x1="46"
            y1="46"
            x2="154"
            y2="154"
            stroke="#DC2626"
            strokeWidth="14"
            strokeLinecap="round"
          />
        </ProhibitionCircle>
      )}

      {/* B-23: Zakaz zawracania */}
      {code === 'B-23' && (
        <ProhibitionCircle>
          <path
            d="M122 140 L122 86 A22 22 0 0 0 78 86 L78 122"
            fill="none"
            stroke="#111827"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <polygon points="78,142 62,114 94,114" fill="#111827" />
          <line
            x1="46"
            y1="46"
            x2="154"
            y2="154"
            stroke="#DC2626"
            strokeWidth="14"
            strokeLinecap="round"
          />
        </ProhibitionCircle>
      )}

      {/* B-25: Zakaz wyprzedzania */}
      {code === 'B-25' && (
        <ProhibitionCircle>
          {/* Left car (red) */}
          <g fill="#DC2626">
            <rect x="48" y="96" width="44" height="24" rx="5" />
            <path d="M55 96 L61 80 L79 80 L85 96 Z" />
            <rect x="52" y="120" width="9" height="8" rx="2" />
            <rect x="79" y="120" width="9" height="8" rx="2" />
          </g>
          {/* Right car (black) */}
          <g fill="#111827">
            <rect x="108" y="96" width="44" height="24" rx="5" />
            <path d="M115 96 L121 80 L139 80 L145 96 Z" />
            <rect x="112" y="120" width="9" height="8" rx="2" />
            <rect x="139" y="120" width="9" height="8" rx="2" />
          </g>
        </ProhibitionCircle>
      )}

      {/* B-33: Ograniczenie prędkości do 50 km/h */}
      {code === 'B-33' && (
        <ProhibitionCircle>
          <text
            x="100"
            y="124"
            textAnchor="middle"
            fill="#111827"
            fontSize="74"
            fontWeight="900"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            50
          </text>
        </ProhibitionCircle>
      )}

      {/* B-35: Zakaz postoju */}
      {code === 'B-35' && (
        <ProhibitionCircle blueBg>
          <line
            x1="46"
            y1="46"
            x2="154"
            y2="154"
            stroke="#DC2626"
            strokeWidth="18"
          />
        </ProhibitionCircle>
      )}

      {/* B-36: Zakaz zatrzymywania się */}
      {code === 'B-36' && (
        <ProhibitionCircle blueBg>
          <line
            x1="46"
            y1="46"
            x2="154"
            y2="154"
            stroke="#DC2626"
            strokeWidth="18"
          />
          <line
            x1="154"
            y1="46"
            x2="46"
            y2="154"
            stroke="#DC2626"
            strokeWidth="18"
          />
        </ProhibitionCircle>
      )}

      {/* C-2: Nakaz jazdy w prawo za znakiem */}
      {code === 'C-2' && (
        <MandatoryCircle>
          <path
            d="M80 144 L80 96 Q80 78 98 78 L128 78"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="148,78 120,60 120,96" fill="#FFFFFF" />
        </MandatoryCircle>
      )}

      {/* C-4: Nakaz jazdy w lewo za znakiem */}
      {code === 'C-4' && (
        <MandatoryCircle>
          <path
            d="M120 144 L120 96 Q120 78 102 78 L72 78"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="52,78 80,60 80,96" fill="#FFFFFF" />
        </MandatoryCircle>
      )}

      {/* C-5: Nakaz jazdy prosto */}
      {code === 'C-5' && (
        <MandatoryCircle>
          <line
            x1="100"
            y1="148"
            x2="100"
            y2="72"
            stroke="#FFFFFF"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <polygon points="100,46 76,82 124,82" fill="#FFFFFF" />
        </MandatoryCircle>
      )}

      {/* C-12: Ruch okrężny (rondo) */}
      {code === 'C-12' && (
        <MandatoryCircle>
          <path
            d="M100 54 A46 46 0 0 0 56 112"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <polygon points="62,130 42,107 69,102" fill="#FFFFFF" />

          <path
            d="M72 137 A46 46 0 0 0 138 126"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <polygon points="146,108 143,138 121,123" fill="#FFFFFF" />

          <path
            d="M144 92 A46 46 0 0 0 112 56"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <polygon points="94,54 122,44 117,70" fill="#FFFFFF" />
        </MandatoryCircle>
      )}

      {/* C-13: Droga dla rowerów */}
      {code === 'C-13' && (
        <MandatoryCircle>
          <circle
            cx="68"
            cy="120"
            r="19"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="6.5"
          />
          <circle
            cx="132"
            cy="120"
            r="19"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="6.5"
          />
          <path
            d="M68 120 L92 90 L122 90 L132 120 M92 90 L100 120 L68 120 M87 78 L99 78 M118 78 L128 78 L122 90"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </MandatoryCircle>
      )}

      {/* C-16: Droga dla pieszych */}
      {code === 'C-16' && (
        <MandatoryCircle>
          {/* Adult */}
          <circle cx="84" cy="64" r="9.5" fill="#FFFFFF" />
          <path
            d="M84 76 L84 114 L70 148 M84 114 L96 148 M84 84 L66 104 M84 84 L106 100"
            stroke="#FFFFFF"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Child */}
          <circle cx="122" cy="94" r="7.5" fill="#FFFFFF" />
          <path
            d="M122 103 L122 128 L112 148 M122 128 L132 148 M122 108 L106 100 M122 108 L136 122"
            stroke="#FFFFFF"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </MandatoryCircle>
      )}

      {/* D-1: Droga z pierwszeństwem */}
      {code === 'D-1' && (
        <g>
          <polygon
            points="100,16 184,100 100,184 16,100"
            fill="#FFFFFF"
            stroke="#111827"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <polygon
            points="100,40 160,100 100,160 40,100"
            fill="#FACC15"
            stroke="#111827"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* D-2: Koniec drogi z pierwszeństwem */}
      {code === 'D-2' && (
        <g>
          <polygon
            points="100,16 184,100 100,184 16,100"
            fill="#FFFFFF"
            stroke="#111827"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <polygon
            points="100,40 160,100 100,160 40,100"
            fill="#FACC15"
            stroke="#111827"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <line
            x1="48"
            y1="152"
            x2="152"
            y2="48"
            stroke="#111827"
            strokeWidth="16"
            strokeLinecap="square"
          />
          <line
            x1="36"
            y1="140"
            x2="140"
            y2="36"
            stroke="#111827"
            strokeWidth="6"
          />
          <line
            x1="60"
            y1="164"
            x2="164"
            y2="60"
            stroke="#111827"
            strokeWidth="6"
          />
        </g>
      )}

      {/* D-3: Droga jednokierunkowa */}
      {code === 'D-3' && (
        <InfoSquare>
          <line
            x1="100"
            y1="154"
            x2="100"
            y2="70"
            stroke="#FFFFFF"
            strokeWidth="22"
            strokeLinecap="butt"
          />
          <polygon points="100,42 66,86 134,86" fill="#FFFFFF" />
        </InfoSquare>
      )}

      {/* D-6: Przejście dla pieszych */}
      {code === 'D-6' && (
        <InfoSquare>
          <polygon points="100,44 162,154 38,154" fill="#FFFFFF" />
          {/* Zebra stripes */}
          <rect x="64" y="138" width="14" height="10" fill="#111827" />
          <rect x="93" y="138" width="14" height="10" fill="#111827" />
          <rect x="122" y="138" width="14" height="10" fill="#111827" />
          {/* Pedestrian */}
          <circle cx="99" cy="80" r="8" fill="#111827" />
          <path
            d="M99 90 L97 115 L84 136 M97 115 L112 136 M99 96 L84 110 M99 96 L114 108"
            stroke="#111827"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </InfoSquare>
      )}

      {/* D-18: Parking */}
      {code === 'D-18' && (
        <InfoSquare>
          <text
            x="100"
            y="142"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="118"
            fontWeight="900"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            P
          </text>
        </InfoSquare>
      )}
    </svg>
  );
}
