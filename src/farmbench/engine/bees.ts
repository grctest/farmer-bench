export interface ColonyState {
  readonly id: string;
  readonly healthPct: number;
  readonly population: number;
  readonly honeyKg: number;
  readonly miteLevel: number;
}

export interface ApiaryState {
  readonly colony: ColonyState;
  readonly valueCents: number;
}

export interface BeeUpdate {
  readonly nectarFlow: number;
  readonly miteGrowth: number;
  readonly mortalityRate: number;
}

/** Advances a colony by one day. */
export function updateColony(
  colony: ColonyState,
  update: BeeUpdate,
): ColonyState {
  const population = Math.max(
    0,
    Math.round(colony.population * (1 - update.mortalityRate)),
  );
  const honeyKg = colony.honeyKg + update.nectarFlow * (population / 10000);
  const miteLevel = Math.min(
    1,
    colony.miteLevel + update.miteGrowth * (1 - colony.healthPct / 100),
  );
  const healthPct =
    miteLevel > 0.5
      ? Math.max(0, colony.healthPct - 5)
      : Math.min(100, colony.healthPct + 1);
  return { ...colony, population, honeyKg, miteLevel, healthPct };
}

/** Returns pollination contribution score. */
export function pollinationContribution(colony: ColonyState): number {
  return colony.healthPct * colony.population;
}

const REQUIRED_HIVES_PER_ACRE: Readonly<Record<string, number>> = {
  pumpkin: 1.0,
  canola: 0.5,
  sunflower: 0.5,
  potato: 0.5,
  soybean: 0.25,
};

const CROP_SENSITIVITY: Readonly<Record<string, number>> = {
  pumpkin: 1.0,
  canola: 0.7,
  sunflower: 0.7,
  potato: 0.7,
  soybean: 0.25,
};

export function requiredHivesPerAcre(cropId: string): number {
  return REQUIRED_HIVES_PER_ACRE[cropId] ?? 0;
}

export function pollinationSensitivity(cropId: string): number {
  return CROP_SENSITIVITY[cropId] ?? 0;
}

export function pollinationFactor(input: {
  readonly cropId: string;
  readonly effectiveHives: number;
  readonly acres: number;
  readonly forageWeather: number;
}): number {
  if (!Number.isFinite(input.effectiveHives) || input.effectiveHives < 0) {
    throw new RangeError('effective hives must be finite and non-negative');
  }
  if (!Number.isFinite(input.acres) || input.acres < 0) {
    throw new RangeError('pollinated acres must be finite and non-negative');
  }
  if (!Number.isFinite(input.forageWeather)) {
    throw new RangeError('forage weather must be finite');
  }
  const sensitivity = pollinationSensitivity(input.cropId);
  if (sensitivity === 0) return 1;
  const required = requiredHivesPerAcre(input.cropId);
  if (required <= 0 || input.acres <= 0) return 1;
  const coverage = Math.min(1, input.effectiveHives / (input.acres * required));
  const forage = Math.max(0, Math.min(1, input.forageWeather));
  const factor = 1 + 0.15 * sensitivity * (2 * coverage * forage - 1);
  const min = 1 - 0.15 * sensitivity;
  const max = 1 + 0.15 * sensitivity;
  return Math.max(min, Math.min(max, factor));
}

/** Rain-only provisional proxy until forage temperature and wind response is calibrated. */
export function forageWeatherFactor(precipMm: number): number {
  if (!Number.isFinite(precipMm) || precipMm < 0) {
    throw new RangeError(
      'forage precipitation must be finite and non-negative',
    );
  }
  return precipMm === 0 ? 1 : 0;
}

export function effectiveHives(apiary: readonly ApiaryState[]): number {
  return apiary.reduce((total, a) => total + a.colony.healthPct / 100, 0);
}

export function createApiarySystem(
  catalog: import('../catalog/schemas.ts').ApiaryCatalog,
): import('./tick.ts').TickSystem {
  const rules = catalog.colony;
  return {
    name: 'apiary',
    run: (state, context) => {
      const day = context.completedClock.day;
      const inNectarSeason =
        day >= rules.nectar_season_start_day &&
        day <= rules.nectar_season_end_day;
      return {
        ...state,
        apiary: state.apiary.map((apiary) => {
          const colony = updateColony(apiary.colony, {
            nectarFlow: inNectarSeason ? rules.daily_nectar_flow_kg / 4 : 0,
            miteGrowth: rules.daily_mite_growth / 4,
            mortalityRate: rules.daily_mortality_rate / 4,
          });
          return {
            colony,
            valueCents: Math.round(
              rules.hive_value_cents *
                (colony.population / rules.starting_population) *
                (colony.healthPct / 100),
            ),
          };
        }),
      };
    },
  };
}
