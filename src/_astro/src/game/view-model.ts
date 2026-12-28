import type { UnknownRecord } from 'type-fest';
import type { TurnContext } from '@/api/types.ts';
import { money } from '@/lib/format';
import { fieldRisk, type RiskAuthority } from './crop-plan';
import { powerAssets, powerSummary } from './power-plan';
import { sensorRows } from './sensor-plan';

// @lat: [[web-client#Web client#Game logic#Farm view model]]
function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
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

export interface FieldRiskTile {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly tone: 'info' | 'success' | 'warning' | 'danger' | 'muted';
  readonly authority?: RiskAuthority;
  readonly detail?: string;
  readonly ratio?: number;
}

export interface FieldSensorTile {
  readonly id: string;
  readonly kind: string;
  /** True for a device with no field binding that covers the whole farm. */
  readonly farmWide: boolean;
  readonly status?: string;
  readonly value?: string | number;
  readonly unit?: string;
  readonly lastRead?: string;
  readonly daysLeft?: number;
  readonly expired?: boolean;
  readonly noiseMultiplier?: number;
  readonly coverageAcres?: number;
}

export interface FieldTile {
  readonly id: string;
  readonly label: string;
  readonly crop?: string;
  readonly stage?: string;
  readonly acres?: number;
  /** Decision chips already published on the field observation. */
  readonly risk?: readonly FieldRiskTile[];
  /** Installed devices covering this field, field-bound first. */
  readonly sensors?: readonly FieldSensorTile[];
}

export type HealthBand = 'critical' | 'poor' | 'fair' | 'good';

export interface HerdTile {
  readonly id: string;
  readonly label: string;
  readonly species?: string;
  readonly speciesId?: string;
  readonly head?: number;
  readonly healthPct?: number;
  readonly healthBand?: HealthBand;
  readonly feedReserveKg?: number;
  readonly waterReserveL?: number;
  readonly beddingDry?: boolean;
  readonly heatDanger?: boolean;
  readonly welfareBand?: string;
  readonly calvingDueDay?: number;
  readonly calvingDueYearIndex?: number;
  readonly productUnits?: number;
  readonly withdrawalBlocked?: boolean;
  readonly withdrawalTicksRemaining?: number;
}

export interface BuildingTile {
  readonly id: string;
  readonly label: string;
  readonly capacity?: number;
  readonly condition?: number;
}

const MAX_TILE_TEXT = 40;

/** Caps display text so a hostile observation cannot bloat the map tiles. */
function boundedText(value: string): string {
  return value.length > MAX_TILE_TEXT
    ? `${value.slice(0, MAX_TILE_TEXT - 1)}…`
    : value;
}

/** Clamps a numeric readout to a sane range and one decimal place. */
function boundedNumber(
  value: number | undefined,
  min: number,
  max: number,
): number | undefined {
  if (value === undefined) return undefined;
  return Math.round(Math.min(max, Math.max(min, value)) * 10) / 10;
}

function pickBoolean(
  record: Record<string, unknown>,
  keys: readonly string[],
): boolean | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'boolean') return value;
  }
  return undefined;
}

/** Display band derived from health percent; undefined when health is absent. */
export function healthBand(
  healthPct: number | undefined,
): HealthBand | undefined {
  if (healthPct === undefined) return undefined;
  if (healthPct < 50) return 'critical';
  if (healthPct < 70) return 'poor';
  if (healthPct < 85) return 'fair';
  return 'good';
}

export interface OrchardTile {
  readonly blocks: number;
  readonly bearing: number;
  /** Blocks not yet bearing: the establishing stage. */
  readonly establishing: number;
}

export interface PowerTile {
  readonly assets: number;
  readonly totalKw?: number;
  readonly fuelL?: number;
  readonly fuelPct?: number;
  readonly backupCount: number;
}

export interface NurseryTile {
  readonly batches: number;
  readonly ready: number;
}

export interface MachineTile {
  /** Machines still on order (available day ahead of the clock). */
  readonly ordered: number;
  /** Machines on the farm (delivered or without an available day). */
  readonly delivered: number;
}

export interface NeighbourTile {
  readonly count: number;
  readonly averageStanding?: number;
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
  /** Perennial block count and how many are bearing, from the field blocks. */
  readonly orchard?: OrchardTile;
  /** Power asset summary (count, capacity, fuel, backups) from the records. */
  readonly power?: PowerTile;
  /** Machine counts: ordered (awaiting delivery) and delivered. */
  readonly machines?: MachineTile;
  /** Nursery batch count and how many are ready, from the transplant desk. */
  readonly nursery?: NurseryTile;
  /** Neighbour count and average standing, from the community slice. */
  readonly neighbours?: NeighbourTile;
  readonly weather?: {
    readonly today?: string;
    readonly lowC?: number;
    readonly highC?: number;
    readonly precipMm?: number;
  };
}

function fieldTiles(context: TurnContext | undefined): FieldTile[] {
  const sensors =
    context === undefined
      ? []
      : sensorRows(context.records ?? [], {
          yearIndex: context.session.yearIndex,
          day: context.session.day,
        });
  return (context?.fields ?? []).map((field, index) => {
    const record = asRecord(field);
    const id =
      pickString(record, ['fieldId', 'field_id', 'id']) ?? `field-${index + 1}`;
    const block = asRecord(record['perennialBlock']);
    const crop =
      pickString(record, ['cropId', 'crop', 'cropName']) ??
      pickString(block, ['cropId', 'crop']);
    const stage = pickString(record, ['stage', 'growthStage', 'status']);
    const acres = pickNumber(record, ['acres', 'areaAcres', 'sizeAcres']);
    const risk = fieldRisk(field).map((chip) => ({
      id: chip.id,
      label: chip.label,
      value: chip.value,
      tone: chip.tone,
      ...(chip.authority === undefined ? {} : { authority: chip.authority }),
      ...(chip.detail === undefined ? {} : { detail: chip.detail }),
      ...(chip.ratio === undefined ? {} : { ratio: chip.ratio }),
    }));
    const fieldSensors = sensors
      .filter((sensor) => sensor.fieldId === undefined || sensor.fieldId === id)
      .sort(
        (left, right) =>
          Number(left.fieldId === undefined) -
          Number(right.fieldId === undefined),
      )
      .map((sensor) => ({
        id: sensor.id,
        kind: sensor.kind,
        farmWide: sensor.fieldId === undefined,
        ...(sensor.status === undefined ? {} : { status: sensor.status }),
        ...(sensor.value === undefined ? {} : { value: sensor.value }),
        ...(sensor.unit === undefined ? {} : { unit: sensor.unit }),
        ...(sensor.lastRead === undefined ? {} : { lastRead: sensor.lastRead }),
        ...(sensor.daysLeft === undefined ? {} : { daysLeft: sensor.daysLeft }),
        ...(sensor.expired === undefined ? {} : { expired: sensor.expired }),
        ...(sensor.noiseMultiplier === undefined
          ? {}
          : { noiseMultiplier: sensor.noiseMultiplier }),
        ...(sensor.coverageAcres === undefined
          ? {}
          : { coverageAcres: sensor.coverageAcres }),
      }));
    return {
      id,
      label: pickString(record, ['name', 'label']) ?? id,
      ...(crop === undefined ? {} : { crop }),
      ...(stage === undefined ? {} : { stage }),
      ...(acres === undefined ? {} : { acres }),
      ...(risk.length === 0 ? {} : { risk }),
      ...(fieldSensors.length === 0 ? {} : { sensors: fieldSensors }),
    };
  });
}

function herdTiles(context: TurnContext | undefined): HerdTile[] {
  return (context?.herds ?? []).map((herd, index) => {
    const record = asRecord(herd);
    const id =
      pickString(record, ['herdId', 'herd_id', 'id']) ?? `herd-${index + 1}`;
    const species = pickString(record, ['speciesId', 'species', 'kind']);
    const boundedSpecies =
      species === undefined ? undefined : boundedText(species);
    const head = boundedNumber(
      pickNumber(record, ['head', 'headCount', 'animals']),
      0,
      1_000_000,
    );
    const healthPct = boundedNumber(pickNumber(record, ['healthPct']), 0, 100);
    const band = healthBand(healthPct);
    const feedReserveKg = boundedNumber(
      pickNumber(record, ['feedReserveKg']),
      0,
      1_000_000,
    );
    const waterReserveL = boundedNumber(
      pickNumber(record, ['waterReserveL']),
      0,
      1_000_000,
    );
    const beddingDry = pickBoolean(record, ['beddingDry']);
    const heatDanger = pickBoolean(record, ['heatDanger']);
    const welfare = asRecord(record['welfare']);
    const welfareBandRaw = pickString(welfare, ['band']);
    const welfareBand =
      welfareBandRaw === undefined ? undefined : boundedText(welfareBandRaw);
    const calvingDue = asRecord(record['calvingDue']);
    const calvingDueDay = boundedNumber(
      pickNumber(calvingDue, ['dueDay']),
      0,
      3650,
    );
    const calvingDueYearIndex = boundedNumber(
      pickNumber(calvingDue, ['dueYearIndex']),
      0,
      1000,
    );
    const productUnits = boundedNumber(
      pickNumber(record, ['productUnits']),
      0,
      1_000_000,
    );
    const withdrawal = asRecord(record['withdrawal']);
    const withdrawalBlocked = pickBoolean(withdrawal, ['blocked']);
    const withdrawalTicksRemaining = boundedNumber(
      pickNumber(withdrawal, ['ticksRemaining']),
      0,
      1_000_000,
    );
    return {
      id,
      label: pickString(record, ['name', 'label']) ?? id,
      ...(boundedSpecies === undefined
        ? {}
        : { species: boundedSpecies, speciesId: boundedSpecies }),
      ...(head === undefined ? {} : { head }),
      ...(healthPct === undefined ? {} : { healthPct }),
      ...(band === undefined ? {} : { healthBand: band }),
      ...(feedReserveKg === undefined ? {} : { feedReserveKg }),
      ...(waterReserveL === undefined ? {} : { waterReserveL }),
      ...(beddingDry === undefined ? {} : { beddingDry }),
      ...(heatDanger === undefined ? {} : { heatDanger }),
      ...(welfareBand === undefined ? {} : { welfareBand }),
      ...(calvingDueDay === undefined ? {} : { calvingDueDay }),
      ...(calvingDueYearIndex === undefined ? {} : { calvingDueYearIndex }),
      ...(productUnits === undefined ? {} : { productUnits }),
      ...(withdrawalBlocked === undefined ? {} : { withdrawalBlocked }),
      ...(withdrawalTicksRemaining === undefined
        ? {}
        : { withdrawalTicksRemaining }),
    };
  });
}

function buildingTiles(context: TurnContext | undefined): BuildingTile[] {
  return (context?.housings ?? []).map((housing, index) => {
    const record = asRecord(housing);
    const id =
      pickString(record, ['housingId', 'housing_id', 'id']) ??
      `housing-${index + 1}`;
    const capacity = boundedNumber(
      pickNumber(record, ['capacityHead', 'capacity']),
      0,
      1_000_000,
    );
    const condition = boundedNumber(pickNumber(record, ['condition']), 0, 100);
    return {
      id,
      label: pickString(record, ['name', 'kind']) ?? id,
      ...(capacity === undefined ? {} : { capacity }),
      ...(condition === undefined ? {} : { condition }),
    };
  });
}

export function buildFarmView(
  context: TurnContext | undefined,
): FarmView | undefined {
  if (context === undefined) return undefined;
  const weather = asRecord(context.weather.today);
  const orchard = (() => {
    const blocks = (context.fields ?? [])
      .map((raw) => asRecord(asRecord(raw)['perennialBlock']))
      .filter((block) => Object.keys(block).length > 0);
    if (blocks.length === 0) return undefined;
    const bearing = blocks.filter(
      (block) => block['yearsToBearing'] === 0,
    ).length;
    return {
      blocks: blocks.length,
      bearing,
      establishing: blocks.length - bearing,
    };
  })();
  const power = (() => {
    const assets = powerAssets(
      context.machines ?? [],
      context.records ?? [],
    );
    if (assets.length === 0) return undefined;
    const summary = powerSummary(assets);
    return { assets: assets.length, ...summary };
  })();
  const nursery = (() => {
    const transplants = context.desks?.transplants;
    if (transplants === undefined) return undefined;
    return {
      batches: transplants.batchCount,
      ready: transplants.readyBatches,
    };
  })();
  const machines = (() => {
    const list = context.machines ?? [];
    if (list.length === 0) return undefined;
    const day = context.session.day;
    const ordered = list.filter(
      (machine) =>
        machine.availableDay !== undefined && machine.availableDay > day,
    ).length;
    return { ordered, delivered: list.length - ordered };
  })();
  const neighbours = (() => {
    const list = context.desks?.community?.neighbours;
    if (list === undefined || list.length === 0) return undefined;
    const standings = list
      .map((entry) => entry.standing)
      .filter((value): value is number => typeof value === 'number');
    const averageStanding =
      standings.length === 0
        ? undefined
        : Math.round(
            standings.reduce((total, value) => total + value, 0) /
              standings.length,
          );
    return {
      count: list.length,
      ...(averageStanding === undefined ? {} : { averageStanding }),
    };
  })();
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
    ...(orchard === undefined ? {} : { orchard }),
    ...(power === undefined ? {} : { power }),
    ...(machines === undefined ? {} : { machines }),
    ...(nursery === undefined ? {} : { nursery }),
    ...(neighbours === undefined ? {} : { neighbours }),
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
