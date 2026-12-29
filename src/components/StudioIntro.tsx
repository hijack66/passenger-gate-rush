import { useEffect, useRef, useState } from 'react';

interface StudioIntroProps {
  onDone: () => void;
}

export function StudioIntro({ onDone }: StudioIntroProps) {
  const [exiting, setExiting] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const t1 = window.setTimeout(() => setExiting(true), 1650);
    const t2 = window.setTimeout(() => onDoneRef.current(), 2100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <div
      className={`nmb-intro ${exiting ? 'exiting' : ''}`}
      aria-label="NMB Studios — Never Met Before"
    >
      <div className="nmb-sweep-band" aria-hidden="true" />
      <div className="nmb-sweep-band second" aria-hidden="true" />
      <div className="nmb-ambient-pulse" aria-hidden="true" />

      <div className="nmb-wordmark-wrap">
        <h1 className="nmb-brand">NMB Studios</h1>
        <p className="nmb-sub">Never Met Before</p>
      </div>
    </div>
  );
}
