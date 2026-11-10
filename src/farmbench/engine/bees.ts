/** Models colony health, forage, pollination services, honey production, and contracts. */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { accountBalanceCents, post } from './ledger.ts';
import { dailyWeather } from './weather.ts';

export interface ColonyState {
  readonly id: string;
  readonly healthPct: number;
  readonly population: number;
  readonly honeyKg: number;
  readonly miteLevel: number;
  waterL?: number;
  readonly chemicalResidueViolation?: boolean;
}

export interface MiteTreatmentState {
  readonly startedAtTick: number;
  readonly startingMiteLevel: number;
  readonly accumulatedMiteGrowth: number;
  readonly immediateKnockdownApplied: boolean;
}

export type ApiaryPlacement = 'yard' | 'near_bloom' | 'spray_adjacent';

/** Checks whether a value names one of the supported apiary placements. */
export function isApiaryPlacement(value: string): value is ApiaryPlacement {
  return (
    value === 'yard' || value === 'near_bloom' || value === 'spray_adjacent'
  );
}

export interface ApiaryState {
  readonly colony: ColonyState;
  readonly valueCents: number;
  readonly placement?: ApiaryPlacement;
  readonly placementFactor?: number;
  readonly placementConfigured?: boolean;
  readonly lastDriftExposureOrdinal?: number;
  readonly queenStatus?: 'queenright' | 'queenless' | 'recovering';
  readonly requeenUntilTick?: number;
  readonly queenPopulationRecoveryCap?: number;
  readonly syrupReserveKg?: number;
  readonly syrupReserveValueCents?: number;
  readonly winterFeedDeficitKg?: number;
  readonly miteTreatment?: MiteTreatmentState;
  readonly honeyWithdrawalUntilTick?: number;
  /** Last graded honey quality retained for pricing and buyer checks. */
  readonly honeyGrade?: 'A' | 'B' | 'C' | 'processing';
  readonly honeyMoisturePct?: number;
  readonly honeyFloralPurityPct?: number;
  /** Persisted honey-buyer standing, updated by delivery and residue history. */
  readonly buyerStanding?: ApiaryBuyerStandingState;
  /** Bounded chain-of-custody audit rows for extracted honey lots. */
  readonly chainAudit?: readonly ApiaryChainAuditRecordState[];
}

/** Persisted honey-buyer standing and its inputs. */
export interface ApiaryBuyerStandingState {
  readonly score: number;
  readonly band: 'preferred' | 'reliable' | 'watch' | 'suspended';
  readonly deliveredContracts?: number;
  readonly missedContracts?: number;
  readonly residueViolations?: number;
  readonly yearsTrading?: number;
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/** One honey chain-of-custody audit row. */
export interface ApiaryChainAuditRecordState {
  readonly id: string;
  readonly lotId: string;
  readonly stage: 'extraction' | 'storage' | 'delivery' | 'residue_test';
  readonly status: 'pass' | 'fail' | 'waived';
  readonly yearIndex: number;
  readonly day: number;
  readonly note?: string;
}

export interface ApiaryPollinationContract {
  readonly id: string;
  readonly yearIndex: number;
  readonly startDay: number;
  readonly endDay: number;
  readonly feeCentsPerHive: number;
  readonly colonyIds: readonly string[];
  readonly acceptedYearIndex: number;
  readonly acceptedDay: number;
  readonly status: 'accepted' | 'settled';
  readonly fulfilledColonies?: number;
  readonly settlementCents?: number;
}

export interface BeeUpdate {
  readonly nectarFlow: number;
  readonly miteGrowth: number;
  readonly mortalityRate: number;
  readonly forageWeather?: number;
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
  const honeyKg =
    colony.honeyKg +
    update.nectarFlow *
      (population / 10000) *
      (colony.healthPct / 100) *
      (update.forageWeather ?? 1);
  const miteLevel = Math.min(
    1,
    colony.miteLevel + update.miteGrowth * (1 - colony.healthPct / 100),
  );
  const healthPct =
    population <= 0
      ? 0
      : miteLevel > 0.5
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

/** Returns the configured hive density for a crop, or zero when it has no requirement. */
export function requiredHivesPerAcre(cropId: string): number {
  return REQUIRED_HIVES_PER_ACRE[cropId] ?? 0;
}

/** Returns how strongly a crop's yield responds to pollination. */
export function pollinationSensitivity(cropId: string): number {
  return CROP_SENSITIVITY[cropId] ?? 0;
}

/** Returns the adjustment factor for pollination under current conditions. */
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

/** Collects colony IDs committed to pollination on the requested crop-year day. */
export function activePollinationContractColonyIds(
  contracts: readonly ApiaryPollinationContract[] | undefined,
  yearIndex: number,
  day: number,
): ReadonlySet<string> {
  return new Set(
    (contracts ?? [])
      .filter(
        (contract) =>
          contract.status === 'accepted' &&
          contract.yearIndex === yearIndex &&
          day >= contract.startDay &&
          day <= contract.endDay,
      )
      .flatMap((contract) => contract.colonyIds),
  );
}

/** Checks whether a colony is committed to any accepted pollination contract. */
export function isColonyReservedForPollination(
  contracts: readonly ApiaryPollinationContract[] | undefined,
  colonyId: string,
): boolean {
  return (
    contracts?.some(
      (contract) =>
        contract.status === 'accepted' && contract.colonyIds.includes(colonyId),
    ) ?? false
  );
}

/** Totals healthy, unreserved colonies weighted by their placement effectiveness. */
export function effectiveHives(
  apiary: readonly ApiaryState[],
  excludedColonyIds: ReadonlySet<string> = new Set(),
): number {
  return apiary.reduce(
    (total, a) =>
      total +
      (a.colony.population > 0 && !excludedColonyIds.has(a.colony.id)
        ? (a.colony.healthPct / 100) * (a.placementFactor ?? 1)
        : 0),
    0,
  );
}

/** Creates the daily system that updates colonies and applies apiary contracts. */
export function createApiarySystem(
  catalog: import('../catalog/schemas.ts').ApiaryCatalog,
): import('./tick.ts').TickSystem {
  const rules = catalog.colony;
  const nectarSeasonDays =
    rules.nectar_season_end_day >= rules.nectar_season_start_day
      ? rules.nectar_season_end_day - rules.nectar_season_start_day + 1
      : 365 - rules.nectar_season_start_day + rules.nectar_season_end_day + 1;
  const winterPhaseCount = Math.max(1, (365 - nectarSeasonDays) * 4);
  return {
    name: 'apiary',
    run: (state, context) => {
      const day = context.completedClock.day;
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const forageWeather = forageWeatherFactor(
        dailyWeather(seed, day).precipMm,
      );
      const completedClock = context.completedClock;
      const rentedColonyIds = activePollinationContractColonyIds(
        state.apiaryContracts,
        completedClock.yearIndex,
        day,
      );
      const inNectarSeason =
        day >= rules.nectar_season_start_day &&
        day <= rules.nectar_season_end_day;
      const activeSprayOrder = state.workOrders.some(
        (order) =>
          order.operation === 'spray' &&
          (order.status === 'active' ||
            (order.status === 'complete' &&
              order.lastProgressTick === completedClock.ticks)),
      );
      let feedExpenseCents = 0;
      const apiary = state.apiary.map((entry) => {
        const {
          miteTreatment: currentMiteTreatment,
          queenStatus: currentQueenStatus,
          requeenUntilTick: currentRequeenUntilTick,
          queenPopulationRecoveryCap: currentPopulationRecoveryCap,
          lastDriftExposureOrdinal: currentLastDriftExposureOrdinal,
          ...entryWithoutLifecycle
        } = entry;
        let queenStatus = currentQueenStatus ?? 'queenright';
        let requeenUntilTick = currentRequeenUntilTick;
        const queenPopulationRecoveryCap = currentPopulationRecoveryCap;
        if (
          queenStatus === 'recovering' &&
          requeenUntilTick !== undefined &&
          completedClock.ticks >= requeenUntilTick
        ) {
          queenStatus = 'queenright';
          requeenUntilTick = undefined;
        }
        if (
          queenStatus === 'queenright' &&
          completedClock.day === 1 &&
          completedClock.phase === 'morning' &&
          uniform(
            seed,
            'apiary',
            completedClock.day,
            rngPhaseCoordinate(
              completedClock.yearIndex,
              'queen_failure',
              'colony',
              entry.colony.id,
            ),
            0,
          ) < rules.annual_queen_failure_probability
        ) {
          queenStatus = 'queenless';
          requeenUntilTick = undefined;
        }
        const queenlessMortalityRate =
          1 - (1 - rules.queenless_population_loss_per_week) ** (1 / (7 * 4));
        const currentDayOrdinal =
          completedClock.yearIndex * 365 + completedClock.day;
        let lastDriftExposureOrdinal = currentLastDriftExposureOrdinal;
        let driftExposure = false;
        if (
          entry.placement === 'spray_adjacent' &&
          activeSprayOrder &&
          lastDriftExposureOrdinal !== currentDayOrdinal
        ) {
          lastDriftExposureOrdinal = currentDayOrdinal;
          driftExposure =
            uniform(
              seed,
              'apiary',
              completedClock.day,
              rngPhaseCoordinate(
                completedClock.yearIndex,
                completedClock.phase,
                'spray_drift',
                entry.colony.id,
              ),
              0,
            ) < rules.spray_drift_exposure_probability;
        }
        const placementFactor = entry.placementFactor ?? 1;
        let colony = updateColony(entry.colony, {
          nectarFlow:
            inNectarSeason &&
            queenStatus === 'queenright' &&
            !rentedColonyIds.has(entry.colony.id)
              ? (rules.daily_nectar_flow_kg * placementFactor) / 4
              : 0,
          miteGrowth: rules.daily_mite_growth / 4,
          mortalityRate:
            queenStatus === 'queenless'
              ? queenlessMortalityRate
              : rules.daily_mortality_rate / 4,
          forageWeather,
        });
        if (driftExposure) {
          colony = {
            ...colony,
            healthPct: Math.max(
              0,
              colony.healthPct - rules.spray_drift_health_loss_points,
            ),
          };
        }
        if (
          queenStatus === 'queenright' &&
          queenPopulationRecoveryCap !== undefined &&
          colony.population < queenPopulationRecoveryCap
        ) {
          const perTickRecovery =
            (1 + rules.queen_population_recovery_rate_per_day) ** (1 / 4) - 1;
          colony = {
            ...colony,
            population: Math.min(
              queenPopulationRecoveryCap,
              Math.round(colony.population * (1 + perTickRecovery)),
            ),
          };
        }
        let miteTreatment = currentMiteTreatment;
        if (miteTreatment !== undefined) {
          const accumulatedMiteGrowth =
            miteTreatment.accumulatedMiteGrowth +
            Math.max(0, colony.miteLevel - entry.colony.miteLevel);
          const elapsedTicks =
            context.completedClock.ticks - miteTreatment.startedAtTick;
          let immediateKnockdownApplied =
            miteTreatment.immediateKnockdownApplied;
          let miteLevel = colony.miteLevel;
          if (!immediateKnockdownApplied && elapsedTicks >= 2 * 4) {
            miteLevel =
              miteTreatment.startingMiteLevel *
                (1 - rules.mite_immediate_efficacy) +
              accumulatedMiteGrowth;
            immediateKnockdownApplied = true;
          }
          if (elapsedTicks >= rules.mite_treatment_days * 4) {
            miteLevel =
              miteTreatment.startingMiteLevel *
                (1 - rules.mite_cumulative_efficacy) +
              accumulatedMiteGrowth;
            miteTreatment = undefined;
          } else {
            miteTreatment = {
              ...miteTreatment,
              accumulatedMiteGrowth,
              immediateKnockdownApplied,
            };
          }
          colony = {
            ...colony,
            miteLevel: Math.max(0, Math.min(1, miteLevel)),
          };
        }
        let syrupReserveKg = entry.syrupReserveKg ?? 0;
        let syrupReserveValueCents = entry.syrupReserveValueCents ?? 0;
        let winterFeedDeficitKg = entry.winterFeedDeficitKg ?? 0;
        if (!inNectarSeason) {
          const rationKg = rules.winter_feed_target_kg / winterPhaseCount;
          const honeyConsumedKg = Math.min(colony.honeyKg, rationKg);
          colony = {
            ...colony,
            honeyKg: colony.honeyKg - honeyConsumedKg,
          };
          const syrupConsumedKg = Math.min(
            syrupReserveKg,
            rationKg - honeyConsumedKg,
          );
          const syrupValueConsumedCents =
            syrupConsumedKg >= syrupReserveKg
              ? syrupReserveValueCents
              : Math.min(
                  syrupReserveValueCents,
                  Math.round(
                    (syrupReserveValueCents * syrupConsumedKg) / syrupReserveKg,
                  ),
                );
          syrupReserveKg -= syrupConsumedKg;
          syrupReserveValueCents -= syrupValueConsumedCents;
          feedExpenseCents += syrupValueConsumedCents;
          winterFeedDeficitKg += rationKg - honeyConsumedKg - syrupConsumedKg;
        }

        if (
          day === rules.nectar_season_start_day &&
          context.completedClock.phase === 'night'
        ) {
          const shortfallKg = Math.min(
            rules.winter_feed_target_kg,
            winterFeedDeficitKg,
          );
          const populationLossFraction =
            rules.winter_feed_target_kg > 0
              ? (0.25 * shortfallKg) / rules.winter_feed_target_kg
              : 0;
          colony = {
            ...colony,
            healthPct: Math.max(0, colony.healthPct - shortfallKg),
            population: Math.round(
              colony.population * (1 - populationLossFraction),
            ),
          };
          winterFeedDeficitKg = 0;
        }

        return {
          ...entryWithoutLifecycle,
          colony,
          ...(lastDriftExposureOrdinal === undefined
            ? {}
            : { lastDriftExposureOrdinal }),
          queenStatus,
          ...(requeenUntilTick === undefined ? {} : { requeenUntilTick }),
          ...(queenPopulationRecoveryCap === undefined
            ? {}
            : { queenPopulationRecoveryCap }),
          syrupReserveKg,
          syrupReserveValueCents,
          winterFeedDeficitKg,
          ...(miteTreatment === undefined ? {} : { miteTreatment }),
          valueCents:
            Math.round(
              rules.hive_value_cents *
                (colony.population / rules.starting_population) *
                (colony.healthPct / 100),
            ) + syrupReserveValueCents,
        };
      });
      let ledger =
        feedExpenseCents > 0
          ? post(state.ledger, context.completedClock, 'Bee winter feed', [
              {
                accountId: 'feed',
                direction: 'debit',
                amountCents: feedExpenseCents,
              },
              {
                accountId: 'apiary',
                direction: 'credit',
                amountCents: feedExpenseCents,
              },
            ])
          : state.ledger;
      let pollinationRevenueCents = 0;
      const apiaryContracts = (state.apiaryContracts ?? []).map((contract) => {
        if (
          contract.status !== 'accepted' ||
          contract.yearIndex !== completedClock.yearIndex ||
          completedClock.day < contract.endDay ||
          completedClock.phase !== 'night'
        ) {
          return contract;
        }
        const fulfilledColonies = contract.colonyIds.filter((colonyId) =>
          apiary.some(
            (entry) =>
              entry.colony.id === colonyId &&
              entry.colony.population > 0 &&
              entry.colony.healthPct > 0,
          ),
        ).length;
        const settlementCents = contract.feeCentsPerHive * fulfilledColonies;
        if (!Number.isSafeInteger(settlementCents)) {
          throw new RangeError(
            `pollination contract ${contract.id} settlement is unsafe`,
          );
        }
        pollinationRevenueCents += settlementCents;
        return {
          ...contract,
          status: 'settled' as const,
          fulfilledColonies,
          settlementCents,
        };
      });
      if (!Number.isSafeInteger(pollinationRevenueCents)) {
        throw new RangeError('pollination contract settlements are unsafe');
      }
      if (pollinationRevenueCents > 0) {
        ledger = post(
          ledger,
          completedClock,
          'Settle apiary pollination contracts',
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: pollinationRevenueCents,
            },
            {
              accountId: 'livestock_sales',
              direction: 'credit',
              amountCents: pollinationRevenueCents,
            },
          ],
        );
      }
      return {
        ...state,
        apiary,
        ledger,
        finance:
          pollinationRevenueCents > 0
            ? {
                ...state.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              }
            : state.finance,
        ...(state.apiaryContracts === undefined ? {} : { apiaryContracts }),
      };
    },
  };
}
