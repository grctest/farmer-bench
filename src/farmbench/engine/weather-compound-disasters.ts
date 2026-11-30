/** Scripted compound disaster campaigns and their resolved shock schedules. */
import { compareCodeUnits } from '../core/canonical.ts';

/** Shock types that can be stacked into a compound disaster campaign. */
export type CompoundDisasterKind =
  | 'derecho'
  | 'flood'
  | 'drought'
  | 'heat_wave'
  | 'power_outage'
  | 'price_spike'
  | 'fuel_shortage'
  | 'hail'
  | 'wind'
  | 'replant_squeeze';

/** One scheduled shock in a compound campaign. */
export interface CompoundDisasterStep {
  readonly kind: CompoundDisasterKind;
  /** Days after campaign start when the shock lands. */
  readonly offsetDays: number;
  readonly durationDays: number;
  /** Severity 0..1. */
  readonly severity: number;
  readonly note?: string;
}

/** A scripted multi-event crisis with phased recovery pressure. */
export interface CompoundDisasterCampaign {
  readonly id: string;
  readonly name: string;
  readonly steps: readonly CompoundDisasterStep[];
}

// @lat: [[weather#Climate regimes]]
/** Built-in compound disaster campaigns, all provisional magnitudes. */
export const COMPOUND_DISASTER_CAMPAIGNS: Readonly<
  Record<string, CompoundDisasterCampaign>
> = {
  derecho_recovery: {
    id: 'derecho_recovery',
    name: 'Derecho, outage and market spike',
    steps: [
      {
        kind: 'derecho',
        offsetDays: 0,
        durationDays: 1,
        severity: 0.9,
        note: 'wind and hail flatten crops and damage structures',
      },
      {
        kind: 'power_outage',
        offsetDays: 0,
        durationDays: 3,
        severity: 0.8,
        note: 'grain fans, wells and shop tools lose power',
      },
      {
        kind: 'flood',
        offsetDays: 1,
        durationDays: 2,
        severity: 0.7,
        note: 'debris and field flooding stall cleanup',
      },
      {
        kind: 'price_spike',
        offsetDays: 2,
        durationDays: 7,
        severity: 0.6,
        note: 'scarcity bids up grain and inputs',
      },
    ],
  },
  wet_spring_chain: {
    id: 'wet_spring_chain',
    name: 'Wet spring, flood and replant squeeze',
    steps: [
      {
        kind: 'flood',
        offsetDays: 0,
        durationDays: 4,
        severity: 0.75,
      },
      {
        kind: 'fuel_shortage',
        offsetDays: 2,
        durationDays: 5,
        severity: 0.4,
      },
      {
        kind: 'power_outage',
        offsetDays: 3,
        durationDays: 3,
        severity: 0.6,
        note: 'storm damage keeps the well pump and dryer dark',
      },
    ],
  },
  hail_replant_squeeze: {
    id: 'hail_replant_squeeze',
    name: 'Hail swath, wind and replant squeeze',
    steps: [
      {
        kind: 'hail',
        offsetDays: 0,
        durationDays: 2,
        severity: 0.8,
        note: 'hail cuts the stand and dents structures',
      },
      {
        kind: 'wind',
        offsetDays: 1,
        durationDays: 2,
        severity: 0.6,
        note: 'downwind lodging compounds the hail swath',
      },
      {
        kind: 'replant_squeeze',
        offsetDays: 2,
        durationDays: 3,
        severity: 0.7,
        note: 'the replant window closes while fields dry',
      },
      {
        kind: 'power_outage',
        offsetDays: 2,
        durationDays: 2,
        severity: 0.5,
      },
    ],
  },
  wind_hail_flood_replant: {
    id: 'wind_hail_flood_replant',
    name: 'Wind, hail, flooding and replant',
    steps: [
      {
        kind: 'wind',
        offsetDays: 0,
        durationDays: 1,
        severity: 0.65,
        note: 'wind lodges the standing crop ahead of the hail core',
      },
      {
        kind: 'hail',
        offsetDays: 1,
        durationDays: 1,
        severity: 0.8,
        note: 'hail cuts the lodged stand and dents exposed structures',
      },
      {
        kind: 'flood',
        offsetDays: 2,
        durationDays: 2,
        severity: 0.7,
        note: 'rain leaves the field too wet for cleanup or replanting',
      },
      {
        kind: 'replant_squeeze',
        offsetDays: 4,
        durationDays: 3,
        severity: 0.75,
        note: 'the replant window closes as the field slowly dries',
      },
    ],
  },
  wind_derecho_chain: {
    id: 'wind_derecho_chain',
    name: 'Wind, derecho and grid outage',
    steps: [
      {
        kind: 'wind',
        offsetDays: 0,
        durationDays: 1,
        severity: 0.65,
      },
      {
        kind: 'derecho',
        offsetDays: 1,
        durationDays: 1,
        severity: 0.9,
        note: 'the squall line flattens crops and structures',
      },
      {
        kind: 'power_outage',
        offsetDays: 1,
        durationDays: 3,
        severity: 0.8,
      },
      {
        kind: 'replant_squeeze',
        offsetDays: 2,
        durationDays: 3,
        severity: 0.55,
      },
    ],
  },
};

/**
 * Emergent compounding (10-F1): no explicit weakened-state amplifier is
 * introduced. The authoritative canonical spec defines yield as the product
 * of daily quality factors with published sensitivity weights (24 §7.1) and
 * lists no extra multiplier, so inventing a settlement factor would break the
 * frozen formula. Compounding is instead emergent because each step settles
 * against state the previous step already weakened.
 *
 * Worked two-step example (illustrative, not a published coefficient): a hail
 * step at severity 0.8 leaves a stand at 60% of its prior quality; the next
 * wind step applies its 10% loss to that 60% remainder and leaves 54%. The
 * same wind step alone would leave 90% from a healthy 100% stand, so the
 * six-point excess is carried by the settled stand state, not by a new
 * multiplier. Integer cents are still rounded once at posting (24 §1.4).
 * A single mild step has no predecessor, so no excess appears.
 */
export function compoundDisasterSchedule(
  campaignId: string,
  startDay = 1,
): readonly {
  readonly kind: CompoundDisasterKind;
  readonly startDay: number;
  readonly endDay: number;
  readonly severity: number;
  readonly note?: string;
}[] {
  if (!Number.isInteger(startDay) || startDay < 1 || startDay > 365) {
    throw new RangeError('campaign start day must be an integer within 1-365');
  }
  const campaign = COMPOUND_DISASTER_CAMPAIGNS[campaignId];
  if (campaign === undefined) {
    throw new RangeError(`unknown compound disaster campaign: ${campaignId}`);
  }
  return campaign.steps
    .map((step) => ({
      kind: step.kind,
      startDay: startDay + step.offsetDays,
      endDay: startDay + step.offsetDays + step.durationDays - 1,
      severity: Math.max(0, Math.min(1, step.severity)),
      ...(step.note === undefined ? {} : { note: step.note }),
    }))
    .sort(
      (left, right) =>
        left.startDay - right.startDay ||
        compareCodeUnits(left.kind, right.kind),
    );
}

/** Shocks active on a given crop-year day. */
export function activeCompoundDisasters(
  campaignId: string,
  startDay: number,
  day: number,
): ReturnType<typeof compoundDisasterSchedule> {
  if (!Number.isInteger(day) || day < 1 || day > 365) {
    throw new RangeError('day must be an integer within 1-365');
  }
  return compoundDisasterSchedule(campaignId, startDay).filter(
    (step) => day >= step.startDay && day <= step.endDay,
  );
}
