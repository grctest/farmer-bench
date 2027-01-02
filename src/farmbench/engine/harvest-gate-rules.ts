/**
 * Harvest gates shared by `harvest_field` and the immediate contractor
 * combine. Purpose: one authority for trafficability, the catalog harvest
 * window, frost risk and hand-labour coverage, so a paid contractor pass can
 * never bypass a gate the farm's own harvest tool enforces. Owner: work-order
 * harvest gating; Sync: `registry-work-order-harvest.ts` and
 * `registry/machinery/hire-contractor.ts` both call `harvestGateOutcome`.
 */

import {
  cropCalendarWindow,
  cropHarvestRunDayWindow,
} from '../catalog/crops.ts';
import { calendarDateFromRunDay } from '../core/calendar.ts';
import { handHarvestCrewCovered } from './harvest-logistics.ts';
import { frostBufferC } from './protected-cultivation.ts';
import { requiredHarvestHorizonDays } from './run-config.ts';
import {
  type HandHarvestLabourRequirement,
  handHarvestLabourRequirementForCrop,
} from './scheduler/capacity.ts';
import type { FieldState } from './state/field-state.ts';
import type { FarmState } from './state/types.ts';
import {
  dailyWeather,
  type FieldWeatherProfile,
  fieldWeatherProfileForField,
  forecastWeatherWithConfidence,
  frostHarvestGate,
  weatherForField,
} from './weather.ts';
import { workWindowBlock } from './work-window-block.ts';

/** Crop fields the shared harvest-window gate reads. */
export type HarvestWindowCrop = {
  readonly id: string;
  readonly harvest:
    | {
        readonly kind: 'date_range';
        readonly window: Parameters<typeof cropCalendarWindow>[0];
        readonly year_offset?: number;
      }
    | { readonly kind: 'months'; readonly months: readonly number[] }
    | { readonly kind: string };
};

// @lat: [[crop-operations#Crop operations#Hauling and storage#Hauling, drying, and harvest intake]]
/**
 * Harvest horizon (run days) to a crop's harvest window: the single horizon
 * authority harvest planning reads, so winter wheat advertises its 730-day
 * requirement at booking. Delegates to `requiredHarvestHorizonDays`, falling
 * back to 365 days for crops without a published requirement.
 */
export function harvestHorizonDaysForCrop(
  cropId: string,
  yearOffset?: number,
): number {
  return requiredHarvestHorizonDays(cropId, yearOffset ?? 0) ?? 365;
}

/**
 * Catalog harvest-window gate shared by whole-field and zoned harvest. Dry
 * beans, sugar beets, canola, corn, oats, potatoes, pumpkins, sorghum, soybeans
 * and sunflower publish a dated window that is enforced here, and a year-offset
 * window needs a horizon a 365-day run cannot reach; an early mature stand
 * waits instead of silently paying shatter/delay loss.
 * Other crops keep their legacy maturity/trafficability/frost-only gating.
 */
export function harvestWindowBlock(
  state: FarmState,
  fieldId: string,
  crop: HarvestWindowCrop | undefined,
  seasonExtensionDays = 0,
): { readonly code: string; readonly data: Record<string, unknown> } | null {
  if (crop === undefined) return null;
  const harvest = crop.harvest;
  if (harvest.kind === 'months' && 'months' in harvest) {
    const months = harvest.months;
    if (months.length === 0) return null;
    const { month } = calendarDateFromRunDay(state.clock.day);
    if (months.includes(month)) return null;
    return {
      code: 'OUTSIDE_HARVEST_WINDOW',
      data: {
        fieldId,
        cropId: crop.id,
        day: state.clock.day,
        month,
        yearIndex: state.clock.yearIndex,
        harvestMonths: [...months],
        enablingTool: 'advance_one_day',
      },
    };
  }
  const datedHarvest =
    harvest.kind === 'date_range' && 'window' in harvest ? harvest : undefined;
  if (
    datedHarvest === undefined ||
    (crop.id !== 'dry_bean' &&
      crop.id !== 'sugar_beet' &&
      crop.id !== 'canola' &&
      crop.id !== 'corn' &&
      crop.id !== 'corn_early' &&
      crop.id !== 'oats' &&
      crop.id !== 'potato' &&
      crop.id !== 'pumpkin' &&
      crop.id !== 'sorghum' &&
      crop.id !== 'soybean' &&
      crop.id !== 'sunflower' &&
      (datedHarvest.year_offset ?? 0) < 1)
  ) {
    return null;
  }
  const yearOffset = datedHarvest.year_offset ?? 0;
  const plantingYear =
    yearOffset >= 1
      ? (state.fields.find((field) => field.id === fieldId)?.cropStand
          ?.plantingYear ?? 0)
      : 0;
  const window = cropHarvestRunDayWindow(
    datedHarvest.window,
    yearOffset,
    plantingYear,
  );
  const absoluteDay = state.clock.yearIndex * 365 + state.clock.day;
  const startOrdinal = window.startDay;
  const endOrdinal = window.endDay;
  const outside =
    yearOffset >= 1
      ? absoluteDay < startOrdinal || absoluteDay > endOrdinal
      : state.clock.day < window.startDay || state.clock.day > window.endDay;
  if (!outside) return null;
  return {
    code: 'OUTSIDE_HARVEST_WINDOW',
    data: {
      fieldId,
      cropId: crop.id,
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      absoluteDay,
      window,
      ...(seasonExtensionDays > 0 ? { seasonExtensionDays } : {}),
      ...(yearOffset >= 1
        ? {
            requiredHorizonDays: requiredHarvestHorizonDays(
              crop.id,
              yearOffset,
            ),
            horizonDays: harvestHorizonDaysForCrop(crop.id, yearOffset),
            yearOffset,
            reason: 'year-offset harvest is unreachable in a 365-day run',
          }
        : {}),
      enablingTool: yearOffset >= 1 ? 'season --days 730' : 'advance_one_day',
    },
  };
}

/**
 * Coldest forecast minimum across the near-term harvest horizon. Purpose: a
 * root-crop frost decision must see a freeze arriving before the lift finishes,
 * not just today's observed minimum. Owner: work-order harvest gating; Sync:
 * derived from the seeded forecast, never from a caller-supplied forecastMinC.
 */
export function forwardHarvestForecastMinC(
  seed: string,
  issuedDay: number,
  lastDay: number,
  field?: {
    readonly fieldId: string;
    readonly profile?: FieldWeatherProfile;
    readonly climate?: FarmState['climate'];
    readonly yearIndex?: number;
  },
): number {
  let coldest = Number.POSITIVE_INFINITY;
  for (let horizonDays = 0; horizonDays <= 4; horizonDays += 1) {
    const targetDay = Math.min(365, issuedDay + horizonDays);
    if (targetDay > lastDay) break;
    const forecast = forecastWeatherWithConfidence(
      seed,
      targetDay,
      targetDay - issuedDay,
      issuedDay,
      field === undefined
        ? undefined
        : {
            fieldId: field.fieldId,
            ...(field.profile === undefined ? {} : { profile: field.profile }),
            ...(field.climate === undefined ? {} : { climate: field.climate }),
            ...(field.yearIndex === undefined
              ? {}
              : { yearIndex: field.yearIndex }),
          },
    );
    coldest = Math.min(coldest, forecast.point.tMinC);
  }
  if (!Number.isFinite(coldest)) return dailyWeather(seed, issuedDay).tMinC;
  return coldest;
}

export interface HarvestFrostOutcome {
  readonly forecastMinC: number | undefined;
  readonly gated: boolean;
  readonly requiresOverride: boolean;
  readonly qualityRisk: number;
  readonly warnings: readonly string[];
}

/**
 * Frost verdict for one harvest crop. Purpose: the seeded weather is
 * authoritative (a caller forecast cannot clear frost risk), and the same
 * forecast/override inputs produce the same verdict on every harvest path.
 */
export function harvestFrostOutcome(input: {
  readonly state: FarmState;
  readonly field: FieldState;
  readonly cropId: string;
  readonly crop?: HarvestWindowCrop;
  readonly seed?: string;
  readonly frostOverride?: boolean;
}): HarvestFrostOutcome {
  let forecastMinC: number | undefined;
  if (typeof input.seed === 'string' && input.seed.length > 0) {
    const cropHarvest = input.crop?.harvest;
    const harvestEndDay =
      cropHarvest !== undefined &&
      cropHarvest.kind === 'date_range' &&
      'window' in cropHarvest
        ? cropCalendarWindow(cropHarvest.window, cropHarvest.year_offset ?? 0)
            .endDay
        : input.state.clock.day;
    const profile = fieldWeatherProfileForField(input.field);
    const climate = input.state.climate;
    const yearIndex = input.state.clock.yearIndex;
    forecastMinC =
      input.cropId === 'sugar_beet'
        ? forwardHarvestForecastMinC(
            input.seed,
            input.state.clock.day,
            harvestEndDay,
            {
              fieldId: input.field.id,
              profile,
              ...(climate === undefined ? {} : { climate }),
              yearIndex,
            },
          )
        : weatherForField({
            seed: input.seed,
            ...(climate === undefined ? {} : { climate }),
            yearIndex,
            day: input.state.clock.day,
            fieldId: input.field.id,
            profile,
          }).tMinC;
  }
  const gate = frostHarvestGate({
    cropId: input.cropId,
    ...(forecastMinC === undefined ? {} : { forecastMinC }),
    ...(input.frostOverride === undefined
      ? {}
      : { override: input.frostOverride }),
    protectedBufferC: frostBufferC(input.field),
  });
  return {
    forecastMinC,
    gated: gate.gated,
    requiresOverride: gate.requiresOverride,
    qualityRisk: gate.qualityRisk,
    warnings: gate.warnings,
  };
}

/**
 * FROST_RISK refusal shared by every harvest path. The sugar-beet notice names
 * the horizon reason; other crops keep the plain override request.
 */
export function harvestFrostRefusal(
  fieldId: string,
  cropId: string,
  frost: HarvestFrostOutcome,
): { readonly code: 'FROST_RISK'; readonly data: Record<string, unknown> } {
  return {
    code: 'FROST_RISK',
    data: {
      fieldId,
      cropId,
      forecastMinC: frost.forecastMinC,
      qualityRisk: frost.qualityRisk,
      warnings: frost.warnings,
      requiresOverride: true,
      enablingTool: 'harvest_field',
      overrideArg: 'frostOverride',
      ...(cropId === 'sugar_beet'
        ? {
            notice: {
              code: 'FROST_BEFORE_COMPLETION',
              message:
                'A forecast freeze falls inside the remaining sugar-beet harvest horizon; book an explicit frost override to lift with a graded quality risk.',
              forecastMinC: frost.forecastMinC,
              enablingTool: 'harvest_field',
            },
          }
        : {}),
    },
  };
}

/**
 * True when a booked crew window covers today's hand harvest with enough
 * pickers. Purpose: a hand-picked lot cannot settle free through the machine
 * work order. Owner: harvest logistics; Sync: crew terms are written by
 * `bookCustomCrew` from the catalog-derived hand-harvest requirement, and an
 * employed payroll crew of qualified hands is an accepted alternative so a
 * peak hired cutting crew — not only a paid contractor — can gate the cut.
 */
export function handHarvestCrewCovers(
  state: FarmState,
  cropId: string,
  day: number,
  requiredCrew: number,
  requiredAcres: number,
  operatorId?: string | null,
): boolean {
  return handHarvestCrewCovered(
    state,
    cropId,
    day,
    requiredCrew,
    requiredAcres,
    state.clock.yearIndex,
    operatorId,
  );
}

export type HarvestGateOutcome =
  | {
      readonly kind: 'blocked';
      readonly code: string;
      readonly data: Record<string, unknown>;
    }
  | {
      readonly kind: 'ok';
      readonly frost: HarvestFrostOutcome;
      readonly handLabour: HandHarvestLabourRequirement | null;
      readonly handLabourCovered: boolean;
    };

/**
 * The one harvest gate set: trafficability (with override), the catalog dated
 * window, frost risk (with override) and hand-labour coverage. Callers decide
 * how to surface a hand-labour shortfall (`harvest_field` queues the order;
 * the contractor path refuses), but the blocking gates return identical
 * codes and data on every path.
 */
export function harvestGateOutcome(input: {
  readonly state: FarmState;
  readonly field: FieldState;
  readonly cropId: string;
  readonly crop?: HarvestWindowCrop;
  readonly seed?: string;
  readonly args: Record<string, unknown>;
  readonly seasonExtensionDays?: number;
}): HarvestGateOutcome {
  const { state, field } = input;
  const trafficOverride = input.args['trafficOverride'] === true;
  if (!field.trafficable && !trafficOverride) {
    return {
      kind: 'blocked',
      code: 'FIELD_NOT_TRAFFICABLE',
      data: { fieldId: field.id },
    };
  }
  const windowBlock = harvestWindowBlock(
    state,
    field.id,
    input.crop,
    input.seasonExtensionDays ?? 0,
  );
  if (windowBlock !== null) {
    return {
      kind: 'blocked',
      code: windowBlock.code,
      data: windowBlock.data,
    };
  }
  const frostOverrideRaw =
    input.args['frostOverride'] ?? input.args['frost_override'];
  const frost = harvestFrostOutcome({
    state,
    field,
    cropId: input.cropId,
    ...(input.crop === undefined ? {} : { crop: input.crop }),
    ...(input.seed === undefined ? {} : { seed: input.seed }),
    ...(typeof frostOverrideRaw === 'boolean'
      ? { frostOverride: frostOverrideRaw }
      : {}),
  });
  if (frost.requiresOverride) {
    const refusal = harvestFrostRefusal(field.id, input.cropId, frost);
    return { kind: 'blocked', code: refusal.code, data: refusal.data };
  }
  const handLabour = handHarvestLabourRequirementForCrop(
    input.cropId,
    field.acres,
  );
  return {
    kind: 'ok',
    frost,
    handLabour,
    handLabourCovered:
      handLabour === null ||
      handHarvestCrewCovers(
        state,
        input.cropId,
        state.clock.day,
        handLabour.crewSize,
        field.acres,
        typeof input.args['operatorId'] === 'string'
          ? input.args['operatorId']
          : typeof input.args['operator_id'] === 'string'
            ? input.args['operator_id']
            : typeof input.args['operator'] === 'string'
              ? input.args['operator']
              : undefined,
      ),
  };
}

/**
 * One verdict for every paid harvest path: the field work-window refusal
 * (trafficability, active events, weather) followed by the harvest gate set
 * (trafficability override, dated window, frost, hand-labour coverage).
 * Purpose: immediate and booked contractor harvests call the same authority
 * instead of each restating the gates. Owner: harvest gating.
 */
export function harvestPathGateOutcome(input: {
  readonly state: FarmState;
  readonly field: FieldState;
  readonly cropId: string;
  readonly crop?: HarvestWindowCrop;
  readonly seed?: string;
  readonly trafficOverride?: boolean;
  readonly frostOverride?: boolean;
  readonly seasonExtensionDays?: number;
}): HarvestGateOutcome {
  const trafficOverride = input.trafficOverride === true;
  const windowBlock = workWindowBlock(
    input.state,
    input.field.id,
    'harvest',
    trafficOverride,
  );
  if (windowBlock !== null) {
    return {
      kind: 'blocked',
      code: windowBlock.code,
      data: windowBlock.data,
    };
  }
  return harvestGateOutcome({
    state: input.state,
    field: input.field,
    cropId: input.cropId,
    ...(input.crop === undefined ? {} : { crop: input.crop }),
    ...(input.seed === undefined ? {} : { seed: input.seed }),
    args: {
      ...(trafficOverride ? { trafficOverride: true } : {}),
      ...(input.frostOverride === true ? { frostOverride: true } : {}),
    },
    ...(input.seasonExtensionDays === undefined
      ? {}
      : { seasonExtensionDays: input.seasonExtensionDays }),
  });
}
