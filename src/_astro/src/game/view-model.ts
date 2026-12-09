import type { TurnContext } from '@/api/types.ts';
import { money } from '@/lib/format';

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function pickString(
  record: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function pickNumber(
  record: Record<string, unknown>,
  keys: readonly string[],
): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

export interface FieldTile {
  readonly id: string;
  readonly label: string;
  readonly crop?: string;
  readonly stage?: string;
  readonly acres?: number;
}

export interface HerdTile {
  readonly id: string;
  readonly label: string;
  readonly species?: string;
  readonly head?: number;
}

export interface BuildingTile {
  readonly id: string;
  readonly label: string;
  readonly capacity?: number;
}

export interface FarmView {
  readonly day: number;
  readonly yearIndex: number;
  readonly horizonDays: number;
  readonly phase: string;
  readonly roundsLeft: number;
  readonly cashCents: number;
  readonly debtCents: number;
  readonly navCents?: number;
  readonly fields: readonly FieldTile[];
  readonly herds: readonly HerdTile[];
  readonly buildings: readonly BuildingTile[];
  readonly weather?: {
    readonly today?: string;
    readonly lowC?: number;
    readonly highC?: number;
    readonly precipMm?: number;
  };
}

function fieldTiles(context: TurnContext | undefined): FieldTile[] {
  return (context?.fields ?? []).map((field, index) => {
    const record = asRecord(field);
    const id =
      pickString(record, ['fieldId', 'field_id', 'id']) ?? `field-${index + 1}`;
    const crop = pickString(record, ['cropId', 'crop', 'cropName']);
    const stage = pickString(record, ['stage', 'growthStage', 'status']);
    const acres = pickNumber(record, ['acres', 'areaAcres', 'sizeAcres']);
    return {
      id,
      label: pickString(record, ['name', 'label']) ?? id,
      ...(crop === undefined ? {} : { crop }),
      ...(stage === undefined ? {} : { stage }),
      ...(acres === undefined ? {} : { acres }),
    };
  });
}

function herdTiles(context: TurnContext | undefined): HerdTile[] {
  return (context?.herds ?? []).map((herd, index) => {
    const record = asRecord(herd);
    const id =
      pickString(record, ['herdId', 'herd_id', 'id']) ?? `herd-${index + 1}`;
    const species = pickString(record, ['speciesId', 'species', 'kind']);
    const head = pickNumber(record, ['head', 'headCount', 'animals']);
    return {
      id,
      label: pickString(record, ['name', 'label']) ?? id,
      ...(species === undefined ? {} : { species }),
      ...(head === undefined ? {} : { head }),
    };
  });
}

function buildingTiles(context: TurnContext | undefined): BuildingTile[] {
  return (context?.housings ?? []).map((housing, index) => {
    const record = asRecord(housing);
    const id =
      pickString(record, ['housingId', 'housing_id', 'id']) ??
      `housing-${index + 1}`;
    const capacity = pickNumber(record, ['capacityHead', 'capacity']);
    return {
      id,
      label: pickString(record, ['name', 'kind']) ?? id,
      ...(capacity === undefined ? {} : { capacity }),
    };
  });
}

export function buildFarmView(
  context: TurnContext | undefined,
): FarmView | undefined {
  if (context === undefined) return undefined;
  const weather = asRecord(context.weather.today);
  return {
    day: context.session.day,
    yearIndex: context.session.yearIndex,
    horizonDays: context.session.horizonDays,
    phase: context.session.phase,
    roundsLeft: context.session.roundsLeft,
    cashCents: context.finance.cashCents,
    debtCents: context.finance.debtCents,
    ...(context.finance.navCents === undefined
      ? {}
      : { navCents: context.finance.navCents }),
    fields: fieldTiles(context),
    herds: herdTiles(context),
    buildings: buildingTiles(context),
    weather: {
      ...(typeof weather['meteorologicalSeason'] === 'string'
        ? { today: weather['meteorologicalSeason'] }
        : {}),
      ...(pickNumber(weather, ['tMinC']) === undefined
        ? {}
        : { lowC: pickNumber(weather, ['tMinC']) }),
      ...(pickNumber(weather, ['tMaxC']) === undefined
        ? {}
        : { highC: pickNumber(weather, ['tMaxC']) }),
      ...(pickNumber(weather, ['precipMm']) === undefined
        ? {}
        : { precipMm: pickNumber(weather, ['precipMm']) }),
    },
  };
}

export function farmHeaderLines(view: FarmView): string[] {
  return [
    `Day ${view.day} · ${view.phase} · ${view.roundsLeft} actions left`,
    `Cash ${money(view.cashCents)} · Debt ${money(view.debtCents)}${
      view.navCents === undefined ? '' : ` · NAV ${money(view.navCents)}`
    }`,
  ];
}
