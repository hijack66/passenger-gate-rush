import type { ShapeKind } from '../game/types';

interface ShapeBadgeProps {
  shape: ShapeKind;
  color?: string;
  size?: number;
}

export function ShapeBadge({ shape, color = 'currentColor', size = 14 }: ShapeBadgeProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      {shape === 'circle' && <circle cx="12" cy="12" r="9" fill={color} />}
      {shape === 'square' && <rect x="4" y="4" width="16" height="16" rx="3" fill={color} />}
      {shape === 'triangle' && <polygon points="12,3 22,20 2,20" fill={color} />}
      {shape === 'diamond' && <polygon points="12,2 22,12 12,22 2,12" fill={color} />}
      {shape === 'star' && (
        <polygon
          points="12,2 15,9 22,9.5 16.6,14.2 18.2,21 12,17.4 5.8,21 7.4,14.2 2,9.5 9,9"
          fill={color}
        />
      )}
      {shape === 'hex' && <polygon points="7,3 17,3 22,12 17,21 7,21 2,12" fill={color} />}
    </svg>
  );
}
