import type { ReceiptRow } from '@/components/common/game-ui';
import { money } from '@/lib/format';
import type { ContractorServiceQuoteView } from './desk-views';

// @lat: [[web-client#Web client#Game logic#Contractor booking]]
export interface ContractorWeekChoice {
  readonly weekIndex: number;
  readonly startDay: number;
  /** Absent when the engine did not quote a rate for this week. */
  readonly rateCentsPerAcre?: number;
  /** Absent when the engine did not publish a capacity figure. */
  readonly remainingCapacityPct?: number;
  readonly availableCrewDays?: number;
  readonly poolCrewDays?: number;
  readonly bookedCrewDays?: number;
}

/** Future weeks from a contractor quote, cheapest-to-read order preserved. */
export function contractorWeekChoices(
  quote: ContractorServiceQuoteView | undefined,
  currentDay: number,
  limit = 8,
): ContractorWeekChoice[] {
  if (quote === undefined) return [];
  return quote.weeks
    .map((week) => ({
      weekIndex: week.weekIndex,
      startDay: week.weekIndex * 7 + 1,
      ...(week.quotedRateCents === undefined
        ? {}
        : { rateCentsPerAcre: week.quotedRateCents }),
      ...(week.remainingCapacityPct === undefined
        ? {}
        : { remainingCapacityPct: week.remainingCapacityPct }),
      ...(week.availableCrewDays === undefined
        ? {}
        : { availableCrewDays: week.availableCrewDays }),
      ...(week.poolCrewDays === undefined
        ? {}
        : { poolCrewDays: week.poolCrewDays }),
      ...(week.bookedCrewDays === undefined
        ? {}
        : { bookedCrewDays: week.bookedCrewDays }),
    }))
    .filter((week) => week.startDay + 6 >= currentDay)
    .slice(0, limit);
}

export interface ContractorBookingEstimate {
  readonly rows: readonly ReceiptRow[];
  readonly totalCents: number;
}

/** Estimate-only crew cost: the engine quotes and settles the real rate. */
export function contractorBookingEstimate(input: {
  readonly acres: number;
  readonly rateCentsPerAcre: number;
  readonly weekIndex: number;
  readonly remainingCapacityPct?: number;
}): ContractorBookingEstimate {
  const totalCents = Math.round(input.acres * input.rateCentsPerAcre);
  const rows: ReceiptRow[] = [
    { label: 'Acres', value: String(input.acres) },
    { label: 'Week', value: String(input.weekIndex) },
    { label: 'Rate / acre', value: money(input.rateCentsPerAcre) },
    ...(input.remainingCapacityPct === undefined
      ? []
      : [
          {
            label: 'Capacity left',
            value: `${input.remainingCapacityPct}%`,
          },
        ]),
    { label: 'Crew cost', value: money(totalCents), kind: 'total' as const },
  ];
  return { rows, totalCents };
}
