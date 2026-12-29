import { Plane } from 'lucide-react';

interface GateTransitionProps {
  active: boolean;
  label: string;
}

export function GateTransition({ active, label }: GateTransitionProps) {
  if (!active) return null;
  return (
    <div className="gate-transition" aria-hidden="true">
      <div className="gt-curtain">
        <div className="gt-badge">
          <Plane size={26} />
          <span>{label || 'Boarding…'}</span>
        </div>
      </div>
    </div>
  );
}
