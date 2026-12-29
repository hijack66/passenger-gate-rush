import { Plane } from 'lucide-react';

interface BoardingPassesProps {
  passesLeft: number;
  rippingIndex: number | null;
}

export function BoardingPasses({ passesLeft, rippingIndex }: BoardingPassesProps) {
  return (
    <div className="passes-row" aria-label={`${passesLeft} of 3 boarding passes remaining`}>
      {[0, 1, 2].map((idx) => {
        const alive = idx < passesLeft;
        const ripping = rippingIndex === idx;
        return (
          <div
            key={idx}
            className={`bp-ticket ${alive ? 'alive' : 'spent'} ${ripping ? 'ripping' : ''}`}
          >
            <div className="bp-half bp-left">
              <Plane size={12} />
            </div>
            <div className="bp-perf" />
            <div className="bp-half bp-right">
              <span>G{idx + 1}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
