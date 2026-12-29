interface StripeWipeProps {
  active: boolean;
}

export function StripeWipe({ active }: StripeWipeProps) {
  if (!active) return null;
  return (
    <div className="stripe-wipe" aria-hidden="true">
      <div className="stripe-band s1" />
      <div className="stripe-band s2" />
      <div className="stripe-band s3" />
      <div className="stripe-band s4" />
    </div>
  );
}
