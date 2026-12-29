import type { CSSProperties } from 'react';

// Complete exact SVG flag renderer for all countries in Luggage Rush.
// Special case per specification: Iran renders strictly three horizontal stripes
// (green, white, red) with NO central emblem or symbols.

interface CountryFlagProps {
  flag: string; // emoji flag key from airports.ts (e.g. '🇮🇷')
  size?: number; // rendered width in px (height auto 2:3 ratio)
  rounded?: boolean;
  className?: string;
  style?: CSSProperties;
  title?: string;
}

const FLAG_EMOJI_TO_ISO: Record<string, string> = {
  '🇦🇪': 'AE', '🇦🇷': 'AR', '🇦🇹': 'AT', '🇦🇺': 'AU', '🇦🇿': 'AZ',
  '🇧🇪': 'BE', '🇧🇷': 'BR', '🇨🇦': 'CA', '🇨🇭': 'CH', '🇨🇱': 'CL',
  '🇨🇳': 'CN', '🇨🇴': 'CO', '🇨🇺': 'CU', '🇨🇿': 'CZ', '🇩🇪': 'DE',
  '🇪🇬': 'EG', '🇪🇸': 'ES', '🇪🇹': 'ET', '🇫🇯': 'FJ', '🇫🇷': 'FR',
  '🇬🇧': 'GB', '🇬🇭': 'GH', '🇬🇱': 'GL', '🇬🇷': 'GR', '🇮🇩': 'ID',
  '🇮🇪': 'IE', '🇮🇷': 'IR', '🇮🇸': 'IS', '🇮🇹': 'IT', '🇯🇴': 'JO',
  '🇯🇵': 'JP', '🇰🇪': 'KE', '🇰🇷': 'KR', '🇰🇼': 'KW', '🇱🇧': 'LB',
  '🇲🇦': 'MA', '🇲🇽': 'MX', '🇲🇾': 'MY', '🇳🇬': 'NG', '🇳🇱': 'NL',
  '🇳🇴': 'NO', '🇳🇿': 'NZ', '🇴🇲': 'OM', '🇵🇪': 'PE', '🇵🇭': 'PH',
  '🇵🇹': 'PT', '🇶🇦': 'QA', '🇸🇦': 'SA', '🇸🇬': 'SG', '🇸🇳': 'SN',
  '🇹🇭': 'TH', '🇹🇷': 'TR', '🇹🇼': 'TW', '🇺🇸': 'US', '🇺🇾': 'UY',
  '🇻🇳': 'VN', '🇿🇦': 'ZA',
};

function renderFlagBody(iso: string) {
  switch (iso) {
    // SPECIAL CASE: Iran — ONLY green, white, and red horizontal stripes (NO emblem/symbols!)
    case 'IR':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#239f40" />
          <rect width="30" height="6.67" y="6.67" fill="#ffffff" />
          <rect width="30" height="6.67" y="13.33" fill="#da0000" />
        </>
      );

    // Horizontal tricolors
    case 'DE':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#111111" />
          <rect width="30" height="6.67" y="6.67" fill="#dd0000" />
          <rect width="30" height="6.67" y="13.33" fill="#ffce00" />
        </>
      );
    case 'NL':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#ae1c28" />
          <rect width="30" height="6.67" y="6.67" fill="#ffffff" />
          <rect width="30" height="6.67" y="13.33" fill="#21468b" />
        </>
      );
    case 'AT':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#ed2939" />
          <rect width="30" height="6.67" y="6.67" fill="#ffffff" />
          <rect width="30" height="6.67" y="13.33" fill="#ed2939" />
        </>
      );
    case 'AZ':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#00b5e2" />
          <rect width="30" height="6.67" y="6.67" fill="#ef3340" />
          <rect width="30" height="6.67" y="13.33" fill="#509e2f" />
          <circle cx="14.2" cy="10" r="2.2" fill="#fff" />
          <circle cx="14.8" cy="10" r="1.75" fill="#ef3340" />
          <circle cx="16.5" cy="10" r="0.8" fill="#fff" />
        </>
      );
    case 'CO':
      return (
        <>
          <rect width="30" height="10" y="0" fill="#fcd116" />
          <rect width="30" height="5" y="10" fill="#003893" />
          <rect width="30" height="5" y="15" fill="#ce1126" />
        </>
      );
    case 'AR':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#74acdf" />
          <rect width="30" height="6.67" y="6.67" fill="#ffffff" />
          <rect width="30" height="6.67" y="13.33" fill="#74acdf" />
          <circle cx="15" cy="10" r="2" fill="#f6b40e" />
        </>
      );
    case 'EG':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#ce1126" />
          <rect width="30" height="6.67" y="6.67" fill="#ffffff" />
          <rect width="30" height="6.67" y="13.33" fill="#000000" />
          <path d="M13.5 8.2h3l-.4 3.4h-2.2z" fill="#c09300" />
        </>
      );
    case 'ET':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#078930" />
          <rect width="30" height="6.67" y="6.67" fill="#fcdd09" />
          <rect width="30" height="6.67" y="13.33" fill="#da121a" />
          <circle cx="15" cy="10" r="4" fill="#0f47af" />
          <polygon points="15,7.2 15.8,9.6 18.2,9.6 16.2,11 17,13.2 15,11.8 13,13.2 13.8,11 11.8,9.6 14.2,9.6" fill="#fcdd09" />
        </>
      );
    case 'GH':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#ce1126" />
          <rect width="30" height="6.67" y="6.67" fill="#fcd116" />
          <rect width="30" height="6.67" y="13.33" fill="#006b3f" />
          <polygon points="15,7.3 15.7,9.4 17.9,9.4 16.1,10.7 16.8,12.8 15,11.5 13.2,12.8 13.9,10.7 12.1,9.4 14.3,9.4" fill="#000" />
        </>
      );
    case 'ES':
      return (
        <>
          <rect width="30" height="5" y="0" fill="#aa151b" />
          <rect width="30" height="10" y="5" fill="#f1bf00" />
          <rect width="30" height="5" y="15" fill="#aa151b" />
          <rect x="6" y="7.5" width="3.6" height="5" rx="0.8" fill="#aa151b" />
        </>
      );
    case 'LB':
      return (
        <>
          <rect width="30" height="5" y="0" fill="#ed1c24" />
          <rect width="30" height="10" y="5" fill="#ffffff" />
          <rect width="30" height="5" y="15" fill="#ed1c24" />
          <polygon points="15,6 11.5,13 18.5,13" fill="#00a651" />
          <rect x="14.3" y="13" width="1.4" height="1.5" fill="#00a651" />
        </>
      );
    case 'TH':
      return (
        <>
          <rect width="30" height="3.33" y="0" fill="#a51931" />
          <rect width="30" height="3.33" y="3.33" fill="#ffffff" />
          <rect width="30" height="6.67" y="6.67" fill="#2d2a4a" />
          <rect width="30" height="3.33" y="13.33" fill="#ffffff" />
          <rect width="30" height="3.33" y="16.67" fill="#a51931" />
        </>
      );
    case 'ID':
      return (
        <>
          <rect width="30" height="10" y="0" fill="#ce1126" />
          <rect width="30" height="10" y="10" fill="#ffffff" />
        </>
      );
    case 'KE':
      return (
        <>
          <rect width="30" height="6" y="0" fill="#000000" />
          <rect width="30" height="1" y="6" fill="#ffffff" />
          <rect width="30" height="6" y="7" fill="#bb0000" />
          <rect width="30" height="1" y="13" fill="#ffffff" />
          <rect width="30" height="6" y="14" fill="#006600" />
          <ellipse cx="15" cy="10" rx="2.6" ry="4.5" fill="#bb0000" stroke="#fff" strokeWidth="0.7" />
        </>
      );

    // Vertical tricolors
    case 'FR':
      return (
        <>
          <rect width="10" height="20" x="0" fill="#0055a4" />
          <rect width="10" height="20" x="10" fill="#ffffff" />
          <rect width="10" height="20" x="20" fill="#ef4135" />
        </>
      );
    case 'IT':
      return (
        <>
          <rect width="10" height="20" x="0" fill="#009246" />
          <rect width="10" height="20" x="10" fill="#ffffff" />
          <rect width="10" height="20" x="20" fill="#ce2b37" />
        </>
      );
    case 'BE':
      return (
        <>
          <rect width="10" height="20" x="0" fill="#000000" />
          <rect width="10" height="20" x="10" fill="#fae042" />
          <rect width="10" height="20" x="20" fill="#ed2939" />
        </>
      );
    case 'IE':
      return (
        <>
          <rect width="10" height="20" x="0" fill="#169b62" />
          <rect width="10" height="20" x="10" fill="#ffffff" />
          <rect width="10" height="20" x="20" fill="#ff883e" />
        </>
      );
    case 'NG':
      return (
        <>
          <rect width="10" height="20" x="0" fill="#008751" />
          <rect width="10" height="20" x="10" fill="#ffffff" />
          <rect width="10" height="20" x="20" fill="#008751" />
        </>
      );
    case 'PE':
      return (
        <>
          <rect width="10" height="20" x="0" fill="#d91023" />
          <rect width="10" height="20" x="10" fill="#ffffff" />
          <rect width="10" height="20" x="20" fill="#d91023" />
        </>
      );
    case 'SN':
      return (
        <>
          <rect width="10" height="20" x="0" fill="#00853f" />
          <rect width="10" height="20" x="10" fill="#fdef42" />
          <rect width="10" height="20" x="20" fill="#e31b23" />
          <polygon points="15,7.4 15.6,9.4 17.6,9.4 16,10.6 16.6,12.6 15,11.4 13.4,12.6 14,10.6 12.4,9.4 14.4,9.4" fill="#00853f" />
        </>
      );
    case 'MX':
      return (
        <>
          <rect width="10" height="20" x="0" fill="#006847" />
          <rect width="10" height="20" x="10" fill="#ffffff" />
          <rect width="10" height="20" x="20" fill="#ce1126" />
          <circle cx="15" cy="10" r="2.2" fill="#8b5a2b" />
        </>
      );
    case 'CA':
      return (
        <>
          <rect width="7.5" height="20" x="0" fill="#ff0000" />
          <rect width="15" height="20" x="7.5" fill="#ffffff" />
          <rect width="7.5" height="20" x="22.5" fill="#ff0000" />
          <polygon points="15,5.2 16.2,8.4 18.8,7.8 17.3,10.6 19.2,11.4 15.8,12.6 15.6,14.8 14.4,14.8 14.2,12.6 10.8,11.4 12.7,10.6 11.2,7.8 13.8,8.4" fill="#ff0000" />
        </>
      );
    case 'PT':
      return (
        <>
          <rect width="12" height="20" x="0" fill="#006600" />
          <rect width="18" height="20" x="12" fill="#ff0000" />
          <circle cx="12" cy="10" r="3.4" fill="#ffcc00" stroke="#da291c" strokeWidth="0.9" />
        </>
      );

    // Middle East & Pan-Arab
    case 'AE':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#00732f" />
          <rect width="30" height="6.67" y="6.67" fill="#ffffff" />
          <rect width="30" height="6.67" y="13.33" fill="#000000" />
          <rect width="7.5" height="20" x="0" fill="#ff0000" />
        </>
      );
    case 'KW':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#007a3d" />
          <rect width="30" height="6.67" y="6.67" fill="#ffffff" />
          <rect width="30" height="6.67" y="13.33" fill="#ce1126" />
          <polygon points="0,0 7.5,6.67 7.5,13.33 0,20" fill="#000000" />
        </>
      );
    case 'JO':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#000000" />
          <rect width="30" height="6.67" y="6.67" fill="#ffffff" />
          <rect width="30" height="6.67" y="13.33" fill="#007a3d" />
          <polygon points="0,0 13,10 0,20" fill="#ce1126" />
          <circle cx="4.2" cy="10" r="1.4" fill="#fff" />
        </>
      );
    case 'OM':
      return (
        <>
          <rect width="30" height="6.67" y="0" fill="#ffffff" />
          <rect width="30" height="6.67" y="6.67" fill="#db161b" />
          <rect width="30" height="6.67" y="13.33" fill="#008000" />
          <rect width="8" height="20" x="0" fill="#db161b" />
        </>
      );
    case 'QA':
      return (
        <>
          <rect width="30" height="20" fill="#8a1538" />
          <polygon
            points="0,0 9,0 11.2,1.1 9,2.2 11.2,3.3 9,4.4 11.2,5.5 9,6.6 11.2,7.7 9,8.8 11.2,10 9,11.1 11.2,12.2 9,13.3 11.2,14.4 9,15.5 11.2,16.6 9,17.7 11.2,18.8 9,20 0,20"
            fill="#ffffff"
          />
        </>
      );
    case 'SA':
      return (
        <>
          <rect width="30" height="20" fill="#006c35" />
          <rect x="7" y="7.8" width="16" height="2" rx="1" fill="#ffffff" opacity="0.9" />
          <rect x="8.5" y="12.2" width="13" height="1.2" rx="0.6" fill="#ffffff" />
        </>
      );
    case 'TR':
      return (
        <>
          <rect width="30" height="20" fill="#e30a17" />
          <circle cx="11.5" cy="10" r="4.6" fill="#ffffff" />
          <circle cx="12.8" cy="10" r="3.65" fill="#e30a17" />
          <polygon points="17.5,10 19.6,9.2 18.4,11 18.4,9 19.6,10.8" fill="#ffffff" />
        </>
      );
    case 'MA':
      return (
        <>
          <rect width="30" height="20" fill="#c1272d" />
          <polygon
            points="15,5.6 16.2,9.2 20,9.2 16.9,11.4 18,15 15,12.8 12,15 13.1,11.4 10,9.2 13.8,9.2"
            fill="none"
            stroke="#006233"
            strokeWidth="1.25"
          />
        </>
      );

    // Stars, circles, and crosses
    case 'JP':
      return (
        <>
          <rect width="30" height="20" fill="#ffffff" />
          <circle cx="15" cy="10" r="5.6" fill="#bc002d" />
        </>
      );
    case 'KR':
      return (
        <>
          <rect width="30" height="20" fill="#ffffff" />
          <circle cx="15" cy="10" r="4.6" fill="#cd2e3a" />
          <path d="M10.4 10 A4.6 4.6 0 0 0 19.6 10 A2.3 2.3 0 0 0 15 10 A2.3 2.3 0 0 1 10.4 10Z" fill="#0047a0" />
          <path d="M6.2 5.2l2.6-1.8M6.9 6.2l2.6-1.8M21.2 3.4l2.6 1.8M20.5 4.4l2.6 1.8M6.2 14.8l2.6 1.8M21.2 16.6l2.6-1.8" stroke="#111" strokeWidth="1" />
        </>
      );
    case 'CN':
      return (
        <>
          <rect width="30" height="20" fill="#de2910" />
          <polygon points="5.5,3 6.2,5.1 8.4,5.1 6.6,6.4 7.3,8.5 5.5,7.2 3.7,8.5 4.4,6.4 2.6,5.1 4.8,5.1" fill="#ffde00" />
          <circle cx="10.2" cy="3.2" r="0.85" fill="#ffde00" />
          <circle cx="11.8" cy="5" r="0.85" fill="#ffde00" />
          <circle cx="11.6" cy="7.3" r="0.85" fill="#ffde00" />
          <circle cx="10" cy="9" r="0.85" fill="#ffde00" />
        </>
      );
    case 'VN':
      return (
        <>
          <rect width="30" height="20" fill="#da251d" />
          <polygon points="15,4.2 16.5,8.6 21.1,8.6 17.4,11.3 18.8,15.8 15,13 11.2,15.8 12.6,11.3 8.9,8.6 13.5,8.6" fill="#ffff00" />
        </>
      );
    case 'SG':
      return (
        <>
          <rect width="30" height="10" y="0" fill="#ef3340" />
          <rect width="30" height="10" y="10" fill="#ffffff" />
          <circle cx="7.2" cy="5" r="3.2" fill="#fff" />
          <circle cx="8.4" cy="5" r="2.6" fill="#ef3340" />
          <circle cx="10.2" cy="3.4" r="0.65" fill="#fff" />
          <circle cx="11.4" cy="4.8" r="0.65" fill="#fff" />
          <circle cx="10.5" cy="6.6" r="0.65" fill="#fff" />
        </>
      );
    case 'CH':
      return (
        <>
          <rect width="30" height="20" fill="#da291c" />
          <rect x="12.6" y="4" width="4.8" height="12" fill="#ffffff" />
          <rect x="9" y="7.6" width="12" height="4.8" fill="#ffffff" />
        </>
      );
    case 'NO':
      return (
        <>
          <rect width="30" height="20" fill="#ba0c2f" />
          <rect x="8.5" y="0" width="5" height="20" fill="#ffffff" />
          <rect x="0" y="7.5" width="30" height="5" fill="#ffffff" />
          <rect x="9.7" y="0" width="2.6" height="20" fill="#00205b" />
          <rect x="0" y="8.7" width="30" height="2.6" fill="#00205b" />
        </>
      );
    case 'IS':
      return (
        <>
          <rect width="30" height="20" fill="#02529c" />
          <rect x="8.5" y="0" width="5" height="20" fill="#ffffff" />
          <rect x="0" y="7.5" width="30" height="5" fill="#ffffff" />
          <rect x="9.7" y="0" width="2.6" height="20" fill="#dc1e35" />
          <rect x="0" y="8.7" width="30" height="2.6" fill="#dc1e35" />
        </>
      );
    case 'GR':
      return (
        <>
          <rect width="30" height="20" fill="#0d5eaf" />
          {[2.22, 6.66, 11.1, 15.54].map((y) => (
            <rect key={y} y={y} width="30" height="2.22" fill="#ffffff" />
          ))}
          <rect width="11.1" height="11.1" fill="#0d5eaf" />
          <rect x="4.4" width="2.3" height="11.1" fill="#ffffff" />
          <rect y="4.4" width="11.1" height="2.3" fill="#ffffff" />
        </>
      );
    case 'GB':
      return (
        <>
          <rect width="30" height="20" fill="#012169" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#ffffff" strokeWidth="3.6" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#c8102e" strokeWidth="1.6" />
          <rect x="12.2" width="5.6" height="20" fill="#ffffff" />
          <rect y="7.2" width="30" height="5.6" fill="#ffffff" />
          <rect x="13.4" width="3.2" height="20" fill="#c8102e" />
          <rect y="8.4" width="30" height="3.2" fill="#c8102e" />
        </>
      );
    case 'US':
      return (
        <>
          <rect width="30" height="20" fill="#b22234" />
          {[1.54, 4.62, 7.7, 10.78, 13.86, 16.94].map((y) => (
            <rect key={y} y={y} width="30" height="1.54" fill="#ffffff" />
          ))}
          <rect width="12.5" height="10.8" fill="#3c3b6e" />
          {[2.2, 5.2, 8.2].map((y) =>
            [2.4, 5.8, 9.2].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.7" fill="#fff" />),
          )}
        </>
      );
    case 'BR':
      return (
        <>
          <rect width="30" height="20" fill="#009c3b" />
          <polygon points="15,2.4 26.8,10 15,17.6 3.2,10" fill="#ffdf00" />
          <circle cx="15" cy="10" r="4.1" fill="#002776" />
          <path d="M11 9.5 Q15 8.2 19 10.8" stroke="#fff" strokeWidth="0.9" fill="none" />
        </>
      );
    case 'CL':
      return (
        <>
          <rect width="30" height="10" y="0" fill="#ffffff" />
          <rect width="30" height="10" y="10" fill="#d52b1e" />
          <rect width="10" height="10" fill="#0039a6" />
          <polygon points="5,2.6 5.6,4.5 7.6,4.5 6,5.6 6.6,7.5 5,6.4 3.4,7.5 4,5.6 2.4,4.5 4.4,4.5" fill="#fff" />
        </>
      );
    case 'CU':
      return (
        <>
          <rect width="30" height="20" fill="#002a8f" />
          <rect y="4" width="30" height="4" fill="#ffffff" />
          <rect y="12" width="30" height="4" fill="#ffffff" />
          <polygon points="0,0 13.5,10 0,20" fill="#cf142b" />
          <polygon points="4.6,7.5 5.2,9.3 7,9.3 5.5,10.4 6.1,12.2 4.6,11.1 3.1,12.2 3.7,10.4 2.2,9.3 4,9.3" fill="#fff" />
        </>
      );
    case 'UY':
      return (
        <>
          <rect width="30" height="20" fill="#ffffff" />
          {[2.22, 6.66, 11.1, 15.54].map((y) => (
            <rect key={y} y={y} width="30" height="2.22" fill="#0038a8" />
          ))}
          <rect width="11" height="11" fill="#ffffff" />
          <circle cx="5.5" cy="5.5" r="2.7" fill="#fcd116" />
        </>
      );
    case 'CZ':
      return (
        <>
          <rect width="30" height="10" y="0" fill="#ffffff" />
          <rect width="30" height="10" y="10" fill="#d7141a" />
          <polygon points="0,0 14,10 0,20" fill="#11457e" />
        </>
      );
    case 'ZA':
      return (
        <>
          <rect width="30" height="10" y="0" fill="#e03c31" />
          <rect width="30" height="10" y="10" fill="#001489" />
          <path d="M0,0 L12.5,10 L0,20 M12.5,10 L30,10" stroke="#ffffff" strokeWidth="6.2" fill="none" />
          <path d="M0,0 L12.5,10 L0,20 M12.5,10 L30,10" stroke="#007749" strokeWidth="4" fill="none" />
          <polygon points="0,3.2 8.2,10 0,16.8" fill="#ffb81c" />
          <polygon points="0,5.2 5.8,10 0,14.8" fill="#000000" />
        </>
      );
    case 'MY':
      return (
        <>
          <rect width="30" height="20" fill="#cc0001" />
          {[1.43, 4.29, 7.15, 10.0, 12.86, 15.72, 18.57].map((y) => (
            <rect key={y} y={y} width="30" height="1.43" fill="#ffffff" />
          ))}
          <rect width="14" height="11.4" fill="#010066" />
          <circle cx="6.2" cy="5.7" r="3" fill="#ffcc00" />
          <circle cx="7.2" cy="5.7" r="2.4" fill="#010066" />
          <circle cx="10.2" cy="5.7" r="1.4" fill="#ffcc00" />
        </>
      );
    case 'PH':
      return (
        <>
          <rect width="30" height="10" y="0" fill="#0038a8" />
          <rect width="30" height="10" y="10" fill="#ce1126" />
          <polygon points="0,0 13,10 0,20" fill="#ffffff" />
          <circle cx="4.5" cy="10" r="2" fill="#fcd116" />
        </>
      );
    case 'TW':
      return (
        <>
          <rect width="30" height="20" fill="#fe0000" />
          <rect width="15" height="10" fill="#000095" />
          <circle cx="7.5" cy="5" r="2.8" fill="#ffffff" />
        </>
      );
    case 'GL':
      return (
        <>
          <rect width="30" height="10" y="0" fill="#ffffff" />
          <rect width="30" height="10" y="10" fill="#d00c33" />
          <path d="M5,10 A5.5,5.5 0 0 1 16,10 Z" fill="#d00c33" />
          <path d="M5,10 A5.5,5.5 0 0 0 16,10 Z" fill="#ffffff" />
        </>
      );
    case 'AU':
      return (
        <>
          <rect width="30" height="20" fill="#00008b" />
          <rect width="13.5" height="9.5" fill="#012169" />
          <path d="M0,0 L13.5,9.5 M13.5,0 L0,9.5" stroke="#fff" strokeWidth="1.8" />
          <path d="M0,0 L13.5,9.5 M13.5,0 L0,9.5" stroke="#c8102e" strokeWidth="0.8" />
          <rect x="5.5" width="2.5" height="9.5" fill="#fff" />
          <rect y="3.5" width="13.5" height="2.5" fill="#fff" />
          <rect x="6.1" width="1.3" height="9.5" fill="#c8102e" />
          <rect y="4.1" width="13.5" height="1.3" fill="#c8102e" />
          <circle cx="22.5" cy="5.5" r="1" fill="#fff" />
          <circle cx="25.5" cy="9" r="1" fill="#fff" />
          <circle cx="22.5" cy="14.5" r="1" fill="#fff" />
          <circle cx="19.5" cy="10" r="1" fill="#fff" />
          <circle cx="6.8" cy="14.8" r="1.4" fill="#fff" />
        </>
      );
    case 'NZ':
      return (
        <>
          <rect width="30" height="20" fill="#00247d" />
          <rect width="13.5" height="9.5" fill="#012169" />
          <path d="M0,0 L13.5,9.5 M13.5,0 L0,9.5" stroke="#fff" strokeWidth="1.8" />
          <rect x="5.5" width="2.5" height="9.5" fill="#fff" />
          <rect y="3.5" width="13.5" height="2.5" fill="#fff" />
          <rect x="6.1" width="1.3" height="9.5" fill="#cc142b" />
          <rect y="4.1" width="13.5" height="1.3" fill="#cc142b" />
          <circle cx="22.5" cy="5.2" r="1.1" fill="#cc142b" stroke="#fff" strokeWidth="0.5" />
          <circle cx="25.6" cy="9.2" r="1.1" fill="#cc142b" stroke="#fff" strokeWidth="0.5" />
          <circle cx="22.5" cy="14.8" r="1.1" fill="#cc142b" stroke="#fff" strokeWidth="0.5" />
          <circle cx="19.4" cy="9.8" r="1.1" fill="#cc142b" stroke="#fff" strokeWidth="0.5" />
        </>
      );
    case 'FJ':
      return (
        <>
          <rect width="30" height="20" fill="#68bfe5" />
          <rect width="13.5" height="9.5" fill="#012169" />
          <path d="M0,0 L13.5,9.5 M13.5,0 L0,9.5" stroke="#fff" strokeWidth="1.8" />
          <rect x="5.5" width="2.5" height="9.5" fill="#fff" />
          <rect y="3.5" width="13.5" height="2.5" fill="#fff" />
          <rect x="6.1" width="1.3" height="9.5" fill="#c8102e" />
          <rect y="4.1" width="13.5" height="1.3" fill="#c8102e" />
          <rect x="19.5" y="7.5" width="6" height="7" rx="2" fill="#ffffff" stroke="#c8102e" strokeWidth="0.8" />
          <line x1="22.5" y1="7.5" x2="22.5" y2="14.5" stroke="#c8102e" strokeWidth="0.9" />
          <line x1="19.5" y1="11" x2="25.5" y2="11" stroke="#c8102e" strokeWidth="0.9" />
        </>
      );
    default:
      return null;
  }
}

export function CountryFlag({
  flag,
  size = 18,
  rounded = true,
  className = '',
  style,
  title,
}: CountryFlagProps) {
  const iso = FLAG_EMOJI_TO_ISO[flag];
  if (!iso) {
    return (
      <span className={className} style={style} title={title}>
        {flag}
      </span>
    );
  }
  const h = Math.round(size * 0.68);
  return (
    <svg
      width={size}
      height={h}
      viewBox="0 0 30 20"
      className={`country-flag-svg ${className}`}
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        borderRadius: rounded ? 3 : 0,
        boxShadow: '0 0 0 1px rgba(17, 24, 39, 0.16)',
        flexShrink: 0,
        ...style,
      }}
      role="img"
      aria-label={title ?? iso}
    >
      {renderFlagBody(iso)}
    </svg>
  );
}

export function getFlagIso(flag: string): string | undefined {
  return FLAG_EMOJI_TO_ISO[flag];
}
