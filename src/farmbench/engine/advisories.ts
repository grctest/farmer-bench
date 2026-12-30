/**
 * Advisor reports and counterparty standing.
 *
 * The agent-facing surfaces behind `get_advice` and `get_standing`: guidance is
 * derived from the settled cash position and the farm's field/equipment scale,
 * farm credit standing is derived from the cash/debt posture, and advisor
 * standing is derived from the advice source's own persisted reputation.
 */
import {
  getReputationScore,
  reputationBand,
  type ReputationBand,
} from './reputation.ts';
import type { FarmState } from './state/types.ts';

/** Standing bands surfaced to the agent for a farm's own position. */
export type StandingBand = 'good' | 'watch' | 'poor';

/** Published band vocabulary for an advice source's reputation standing. */
export type AdvisorStandingBand = ReputationBand;

/** One advice source's reputation-derived advisor standing. */
export interface AdvisorStandingReport {
  readonly sourceId: string;
  readonly counterpartyId: string;
  readonly score: number;
  readonly band: AdvisorStandingBand;
  readonly weight: number;
}

/**
 * Published, bounded standing weight for each advisor reputation band. A
 * weaker advisor standing publishes a wider advice error band and dampens the
 * price adjustment an advice-led sale can apply.
 */
export const ADVISOR_STANDING_WEIGHT: Readonly<
  Record<AdvisorStandingBand, number>
> = {
  trusted: 0.85,
  good: 0.95,
  neutral: 1,
  watch: 1.25,
  blacklisted: 1.5,
};

/**
 * Advice-source to reputation-counterparty mapping. Sources without a
 * counterparty record fall back to the neutral reputation default.
 */
const ADVICE_SOURCE_COUNTERPARTY: Readonly<Record<string, string>> = {
  crop_consultant: 'crop_consultant',
  herd_veterinarian: 'vet',
  farm_lender: 'lender',
};

/**
 * Resolves one advice source's standing from its persisted reputation score.
 * Purpose: ties advisor trust to the same earned reputation graph that prices
 * counterparty terms, rather than to the farm's own cash position. Owner:
 * engine/advisories.ts. Sync: `get_advice` passes the weight into
 * `adviceObservation` and publishes it as `advisorStanding`.
 */
export function advisorStandingReport(
  state: FarmState,
  sourceId: string,
): AdvisorStandingReport {
  const counterpartyId =
    ADVICE_SOURCE_COUNTERPARTY[sourceId] ?? sourceId;
  const score = getReputationScore(state, counterpartyId);
  const band = reputationBand(score);
  return {
    sourceId,
    counterpartyId,
    score,
    band,
    weight: ADVISOR_STANDING_WEIGHT[band],
  };
}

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
  /** Farm credit posture band, distinct from any advisor's own standing. */
  readonly standing: StandingBand;
  /** Published advisor standing band when the report is for one source. */
  readonly advisorStanding?: AdvisorStandingBand;
  /** Published advisor standing score when the report is for one source. */
  readonly advisorStandingScore?: number;
  /**
   * Published standing weight. It is applied to the live advice precision term
   * below; it is not a settlement price or a trust score.
   */
  readonly standingWeight: number;
  /** The live numeric term the weight is applied to. */
  readonly weightApplication: 'advice-precision-band';
  /**
   * Standing-weighted advice precision band in cents. This value is published
   * in the advice lines that `get_advice` delivers to the agent.
   */
  readonly appliedPrecisionBandCents: number;
}

/**
 * Base cash-guidance precision band in cents. Purpose: gives `STANDING_WEIGHT`
 * a live, published numeric term instead of prose only. Owner:
 * engine/advisories.ts. Sync: `advisorAdvice` scales this once and publishes
 * the result as `appliedPrecisionBandCents` in the delivered advice lines.
 */
export const BASE_ADVICE_PRECISION_BAND_CENTS = 25_000;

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

const STANDING_WEIGHT: Readonly<Record<StandingBand, number>> = {
  good: 1,
  watch: 1.25,
  poor: 1.5,
};

const STANDING_SEVERITY: Readonly<Record<StandingBand, number>> = {
  good: 0,
  watch: 1,
  poor: 2,
};

/** Derives the advisor guidance lines for the settled position. */
export function advisorAdvice(state: {
  readonly cashCents: number;
  readonly fieldCount: number;
  readonly debtCents?: number;
  readonly operatingLineCents?: number;
  readonly standing?: StandingBand;
  readonly advisorStanding?: AdvisorStandingReport;
}): AdvisorReport {
  const cashCents = state.cashCents;
  const band = cashBand(cashCents);
  const derived = standingRating({
    cashCents,
    debtCents: state.debtCents ?? 0,
    operatingLineCents: state.operatingLineCents ?? 0,
  }).standing;
  const standing =
    state.standing !== undefined &&
    STANDING_SEVERITY[state.standing] > STANDING_SEVERITY[derived]
      ? state.standing
      : derived;
  const weight =
    state.advisorStanding === undefined
      ? STANDING_WEIGHT[standing]
      : state.advisorStanding.weight;
  // A weaker advisor standing widens the published precision band, so the
  // weight changes a numeric term the agent actually receives in `get_advice`.
  const appliedPrecisionBandCents = Math.round(
    BASE_ADVICE_PRECISION_BAND_CENTS * weight,
  );
  const precisionNote = `advice precision band ±${appliedPrecisionBandCents}c`;
  const qualifier =
    state.advisorStanding === undefined
      ? standing === 'good'
        ? `Standing is good (weight ${weight.toFixed(2)}; ${precisionNote}): normal credit terms apply.`
        : standing === 'watch'
          ? `Standing is on watch (weight ${weight.toFixed(2)}; ${precisionNote}): confirm credit headroom before committing cash.`
          : `Standing is poor (weight ${weight.toFixed(2)}; ${precisionNote}): prioritize repayment and tighten discretionary spend.`
      : `Advisor standing is ${state.advisorStanding.band} (score ${state.advisorStanding.score}, weight ${weight.toFixed(2)}; ${precisionNote}). Farm credit standing is ${standing}: ${
          standing === 'good'
            ? 'normal credit terms apply.'
            : standing === 'watch'
              ? 'confirm credit headroom before committing cash.'
              : 'prioritize repayment and tighten discretionary spend.'
        }`;
  const lines = [
    ...(band === 'clear'
      ? [
          'Monitor weather, fields, and equipment condition.',
          'Keep the overhead reserve funded before the next planting or harvest.',
        ]
      : [
          'Cash is negative; review spending and credit.',
          band === 'short'
            ? 'Debt exceeds the outstanding line; prioritize repayment or credit replenishment.'
            : 'Hold cash-low actions in check until the operating line is refreshed.',
        ]),
    qualifier,
  ];
  return {
    lines,
    cashCents,
    fieldCount: state.fieldCount,
    standing,
    ...(state.advisorStanding === undefined
      ? {}
      : {
          advisorStanding: state.advisorStanding.band,
          advisorStandingScore: state.advisorStanding.score,
        }),
    standingWeight: weight,
    weightApplication: 'advice-precision-band',
    appliedPrecisionBandCents,
  };
}
