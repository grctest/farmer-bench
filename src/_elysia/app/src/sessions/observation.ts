import {
  buildObservation,
  dailyWeather,
  PHASE_WINDOWS,
  type ToolSession,
  terminalNavCents,
} from '../benchmark.ts';
import type {
  FinanceView,
  Phase,
  SessionView,
  ToolView,
  TurnContext,
  WeatherDayView,
  WeatherView,
} from '../protocol.ts';
import { collectEntityRecords } from './records.ts';
import { listToolViews } from './tools.ts';

const MAX_DEPTH = 12;

function redactSeeds(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return '[depth-limit]';
  if (Array.isArray(value)) {
    return value.slice(0, 5_000).map((entry) => redactSeeds(entry, depth + 1));
  }
  if (typeof value === 'object' && value !== null) {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (key.toLowerCase().includes('seed')) continue;
      result[key] = redactSeeds(entry, depth + 1);
    }
    return result;
  }
  return value;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function asArray(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

function asNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

export interface TurnContextInput {
  readonly session: ToolSession;
  readonly sessionView: SessionView;
  readonly turnId: string;
  readonly round: number;
  readonly phase: Phase;
  readonly maxRoundsPerPhase?: number;
}

export function buildTurnContext(input: TurnContextInput): TurnContext {
  const state = input.session.run.state;
  const observation = redactSeeds(buildObservation(state));
  const record = asRecord(observation);
  const financeRecord = asRecord(record['finance']);
  const rounds = asRecord(record['rounds']);
  const max = input.maxRoundsPerPhase ?? PHASE_WINDOWS[input.phase].maxRounds;
  const used = asNumber(rounds['used']) ?? input.session.roundsUsed;
  const left = asNumber(rounds['left']) ?? Math.max(0, max - used);
  const navCents =
    asNumber(financeRecord['navCents']) ?? terminalNavCents(state, 'completed');
  const finance: FinanceView = {
    cashCents: asNumber(financeRecord['cashCents']) ?? state.finance.cashCents,
    debtCents: asNumber(financeRecord['debtCents']) ?? state.finance.debtCents,
    operatingLineCents:
      asNumber(financeRecord['operatingLineCents']) ??
      state.finance.operatingLineCents,
    navCents,
  };
  const tools: ToolView[] = listToolViews(input.session);
  const machines = state.machinery.machines
    .map((machine) => ({
      machineId: machine.machineId,
      name: machine.equipmentId ?? machine.machineId,
      condition: machine.condition,
      ...(machine.outOfService === true ? { outOfService: true } : {}),
      ...(machine.repairTimeDays === undefined
        ? {}
        : { repairTimeDays: machine.repairTimeDays }),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
  const workers = (state.labour?.workers ?? [])
    .filter((worker) => worker.employed)
    .map((worker) => ({
      workerId: worker.id,
      name: `${worker.role} (${worker.id})`,
      role: worker.role,
      skill: worker.skill,
      wageCentsPerHour: worker.hourlyWageCents,
      fatigue: worker.fatigue,
      ...(worker.morale === undefined ? {} : { morale: worker.morale }),
      certifications: [...(worker.certifications ?? [])],
      ...(worker.timeOffDays === undefined
        ? {}
        : { timeOffDays: worker.timeOffDays }),
      ...(worker.injury === undefined ? {} : { injured: true }),
      ...(worker.illness === undefined ? {} : { ill: true }),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
  const records = collectEntityRecords(state);
  const basePrices = state.market?.basePricesCents ?? {};
  const marketPrices = Object.entries(state.market?.pricesCents ?? {})
    .map(([productId, priceCents]) => {
      const base = basePrices[productId];
      return {
        productId,
        priceCents,
        ...(base === undefined || base === priceCents
          ? {}
          : { changeCents: priceCents - base }),
      };
    })
    .sort((left, right) => left.productId.localeCompare(right.productId))
    .slice(0, 300);
  const inventoryByProduct = new Map<
    string,
    {
      productId: string;
      unit: string;
      quantity: number;
      valueCents: number;
      lots: number;
    }
  >();
  for (const lot of state.inventory) {
    if (lot.quantity <= 0) continue;
    const key = `${lot.productId}\u0000${lot.unit}`;
    const entry = inventoryByProduct.get(key) ?? {
      productId: lot.productId,
      unit: lot.unit,
      quantity: 0,
      valueCents: 0,
      lots: 0,
    };
    entry.quantity += lot.quantity;
    entry.valueCents += lot.valueCents;
    entry.lots += 1;
    inventoryByProduct.set(key, entry);
  }
  const inventory = [...inventoryByProduct.values()]
    .map((entry) => ({
      ...entry,
      quantity: Math.round(entry.quantity * 100) / 100,
    }))
    .sort(
      (left, right) =>
        right.valueCents - left.valueCents ||
        left.productId.localeCompare(right.productId),
    )
    .slice(0, 200);
  const weatherDays: WeatherDayView[] = Array.from(
    { length: 7 },
    (_, offset) => {
      const absoluteDay = state.clock.day + offset;
      const day = ((((absoluteDay - 1) % 365) + 365) % 365) + 1;
      const weather = dailyWeather(input.session.run.seed, day);
      return {
        offset,
        day,
        tMinC: weather.tMinC,
        tMaxC: weather.tMaxC,
        precipMm: weather.precipMm,
        windMs: weather.windMs,
        relativeHumidityPct: weather.relativeHumidityPct,
        solarMj: weather.solarMj,
      };
    },
  );
  const weather: WeatherView = {
    today: record['weather'] ?? null,
    days: weatherDays,
  };
  const crops = input.session.run.catalog.crops.crops
    .map((crop) => {
      const rate = crop.planting.seed_rates[0];
      return {
        cropId: crop.id,
        name: crop.name,
        ...(crop.category === undefined ? {} : { category: crop.category }),
        ...(rate === undefined
          ? {}
          : { seedRateQuantity: rate.quantity, seedRateUnit: rate.unit }),
        daysToMaturity: crop.gdd.to_maturity_c_days,
        ...(crop.stand_life_years === undefined
          ? {}
          : { standLifeYears: crop.stand_life_years }),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name))
    .slice(0, 200);
  const products = input.session.run.catalog.products.products
    .map((product) => ({
      productId: product.id,
      name: product.name,
      category: product.category,
    }))
    .sort((left, right) => left.name.localeCompare(right.name))
    .slice(0, 500);
  const housings = (state.housings ?? []).map((housing) => ({
    housingId: housing.id,
    name: `${housing.kind} (${housing.id})`,
    capacityHead: housing.capacityHead,
    condition: housing.condition,
  }));
  return {
    turnId: input.turnId,
    session: input.sessionView,
    observation,
    alerts: asArray(record['alerts']),
    deadlines: asArray(record['deadlines']),
    fields: asArray(record['fields']),
    herds: asArray(record['herds']),
    workOrders: asArray(record['workOrders']),
    machines,
    workers,
    housings,
    inventory,
    crops,
    products,
    records,
    marketPrices,
    weather,
    finance,
    tools,
    roundBudget: { used, left, max },
  };
}
