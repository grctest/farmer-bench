/**
 * Advisor reports and counterparty standing.
 *
 * The agent-facing surfaces behind `get_advice` and `get_standing`: guidance is
 * derived from the settled cash position and the farm's field/equipment scale,
 * and counterparty standing is derived from the farm's own credit posture.
 */

/** Standing bands surfaced to the agent for a farm's own position. */
export type StandingBand = 'good' | 'watch' | 'poor';

/** Standing report for the farm itself. */
export interface StandingReport {
  readonly standing: StandingBand;
  readonly cashCents: number;
  readonly debtCents: number;
  readonly operatingLineCents: number;
}

/** Advisor guidance for the current settled position. */
export interface AdvisorReport {
  readonly lines: readonly string[];
  readonly cashCents: number;
  readonly fieldCount: number;
}

/** Negative-cash advisory band: cash deficits and near-term debt service. */
function cashBand(cashCents: number): 'short' | 'tight' | 'clear' {
  if (cashCents < -200_000) return 'short';
  if (cashCents < 0) return 'tight';
  return 'clear';
}

// @lat: [[engine-support#Engine support utilities#Advisories and evidence]]
/** Derives the farm standing from cash, debt and the outstanding line. */
export function standingRating(state: {
  readonly cashCents: number;
  readonly debtCents: number;
  readonly operatingLineCents: number;
}): StandingReport {
  const { cashCents, debtCents, operatingLineCents } = state;
  const band: StandingBand =
    cashCents < -200_000 || debtCents > operatingLineCents
      ? 'poor'
      : cashCents < 0 || debtCents > 0
        ? 'watch'
        : 'good';
  return { standing: band, cashCents, debtCents, operatingLineCents };
}

/** Derives the advisor guidance lines for the settled position. */
export function advisorAdvice(state: {
  readonly cashCents: number;
  readonly fieldCount: number;
}): AdvisorReport {
  const cashCents = state.cashCents;
  const band = cashBand(cashCents);
  const lines =
    band === 'clear'
      ? [
          'Monitor weather, fields, and equipment condition.',
          'Keep the overhead reserve funded before the next planting or harvest.',
        ]
      : [
          'Cash is negative; review spending and credit.',
          band === 'short'
            ? 'Debt exceeds the outstanding line; prioritize repayment or credit replenishment.'
            : 'Hold cash-low actions in check until the operating line is refreshed.',
        ];
  return { lines, cashCents, fieldCount: state.fieldCount };
}
