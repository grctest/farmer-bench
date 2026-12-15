import { useCountUp } from '@/hooks/use-count-up';
import { money } from '@/lib/format';

// @lat: [[operator-dashboard#Web client#Components#Cash readout]]
/**
 * Cash with a count-up to the settled value and the turn's delta beside it.
 * The final displayed number is always the engine's value; reduced motion
 * shows it immediately.
 */
export function CashReadout({
  cashCents,
  deltaCents,
}: {
  cashCents: number;
  deltaCents?: number;
}) {
  const shown = useCountUp(cashCents);
  const hasDelta = deltaCents !== undefined && deltaCents !== 0;
  return (
    <p className="font-medium tabular-nums">
      {money(shown)} cash
      {hasDelta ? (
        <span
          className={`ml-1 text-[11px] font-semibold ${
            deltaCents > 0 ? 'text-success' : 'text-destructive'
          }`}
        >
          {deltaCents > 0 ? '+' : ''}
          {money(deltaCents)}
        </span>
      ) : null}
    </p>
  );
}
