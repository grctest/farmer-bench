/**
 * Deterministic NPC competitor farms and the shared market, labour, contractor
 * and elevator arena. Competitors are pure scripted actors: same catalog and
 * seed always give the same nav path, never reading agent seed, random state
 * or private archives. Reported beside the farm NAV, not in the leaderboard.
 */
import type {
  CompetitorCatalog,
  CompetitorDefinition,
} from '../catalog/schemas.ts';
import {
  advanceCompetitorDayEconomics,
  competitorBookedUnitsForPct,
  competitorOpeningEconomics,
  npcCapacityNavAdjustmentForArena,
} from '../engine/competitor-arena.ts';

export {
  competitorJitter,
  DAILY_RETURN_BPS,
} from '../engine/competitor-arena.ts';

/** Named competitor behaviour variant used across competitors. */
export type CompetitorBehaviour = CompetitorDefinition['behaviour'];

/** Structured competitor farm exchanged between competitors callers. */
export interface CompetitorFarm {
  readonly id: string;
  readonly name: string;
  readonly behaviour: CompetitorBehaviour;
  readonly acres: number;
  readonly cropIds: readonly string[];
  readonly labourCrew: number;
  readonly machineCount: number;
  readonly contractorCapacityPct: number;
  readonly standing: number;
  readonly navCents: number;
  readonly cashCents: number;
  readonly lastActionDay: number;
}

/** Structured competitor arena exchanged between competitors callers. */
export interface CompetitorArena {
  readonly sharedMarketId: string;
  readonly seed: string;
  readonly day: number;
  readonly competitors: readonly CompetitorFarm[];
  /** Caller inputs the engine economics does not read, reported not applied. */
  readonly ignoredArgs?: readonly string[];
}

function competitorFarm(
  definition: CompetitorDefinition,
  seed: string,
): CompetitorFarm {
  const opening = competitorOpeningEconomics(definition, seed);
  const navCents = opening.navCents;
  return {
    id: definition.id,
    name: definition.name,
    behaviour: definition.behaviour,
    acres: definition.acres,
    cropIds: [...definition.crop_ids],
    labourCrew: definition.labour_crew,
    machineCount: definition.machine_count,
    contractorCapacityPct: definition.contractor_capacity_pct,
    standing: opening.standing,
    navCents,
    cashCents: opening.cashCents,
    lastActionDay: 0,
  };
}

/** Builds the deterministic arena from the validated competitor catalog. */
export function createCompetitorArena(
  catalog: CompetitorCatalog,
  seed: string,
): CompetitorArena {
  if (seed.length === 0) {
    throw new RangeError('competitor arena seed must be non-empty');
  }
  return {
    sharedMarketId: catalog.shared_market_id,
    seed,
    day: 0,
    competitors: catalog.competitors.map((definition) =>
      competitorFarm(definition, seed),
    ),
  };
}

// @lat: [[runner-internals#Runner internals#Scripted dispatch, competitors, play, stance]]
/**
 * Advances every NPC by one deterministic market day through the engine's own
 * arena economics, so the preview and the tick cannot diverge. No competitor
 * may consume farm state or another competitor's private information.
 */
export function advanceCompetitorArena(
  arena: CompetitorArena,
  options: { readonly day: number; readonly priceStrengthPct?: number },
): CompetitorArena {
  if (!Number.isSafeInteger(options.day) || options.day < arena.day) {
    throw new RangeError('competitor day must move forward safely');
  }
  const strength = options.priceStrengthPct ?? 0;
  if (!Number.isFinite(strength) || strength < -100 || strength > 100) {
    throw new RangeError(
      'competitor price strength must be within [-100, 100]',
    );
  }
  // The engine formula has no caller price-strength knob; disclose it instead
  // of applying a second, divergent return curve.
  const ignoredArgs =
    options.priceStrengthPct === undefined ? [] : ['priceStrengthPct'];
  return {
    ...arena,
    day: options.day,
    competitors: arena.competitors.map((competitor) => {
      const advanced = advanceCompetitorDayEconomics({
        navCents: competitor.navCents,
        cashCents: competitor.cashCents,
        behaviour: competitor.behaviour,
        bookedCapacityUnits: competitorBookedUnitsForPct(
          competitor.contractorCapacityPct,
        ),
        crew: competitor.labourCrew,
        machineCount: competitor.machineCount,
        cropCount: competitor.cropIds.length,
        // The preview has no year; year 0 with the same day is the engine key.
        jitterKey: `${arena.sharedMarketId}:${competitor.id}:0:${options.day}`,
      });
      return {
        ...competitor,
        navCents: advanced.navCents,
        cashCents: advanced.cashCents,
        lastActionDay: options.day,
      };
    }),
    ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
  };
}

/** Structured shared market input exchanged between competitors callers. */
export interface SharedMarketInput {
  readonly arena: CompetitorArena;
  readonly basePriceCents: number;
  readonly farmSupplyBu: number;
  readonly elevatorCapacityBu: number;
}

/** Structured shared market clearing exchanged between competitors callers. */
export interface SharedMarketClearing {
  readonly sharedMarketId: string;
  readonly day: number;
  readonly totalNpcSupplyBu: number;
  readonly totalSupplyBu: number;
  readonly farmSharePct: number;
  readonly priceCents: number;
  readonly localBasisCents: number;
  readonly elevatorCapacityBu: number;
  readonly elevatorQueueBu: number;
  readonly farmAllocationBu: number;
  /** Always true: this clearing is a read-only projection, not a settlement. */
  readonly projection: true;
}

/**
 * Projects one shared commodity market. NPC supply and the farm's own volume
 * move the projected local basis together; the run's market prices are never
 * moved by this read (the Night market pass is the settlement authority).
 */
export function clearSharedMarket(
  input: SharedMarketInput,
): SharedMarketClearing {
  const { arena, basePriceCents, farmSupplyBu, elevatorCapacityBu } = input;
  for (const [name, value] of [
    ['base price', basePriceCents],
    ['farm supply', farmSupplyBu],
    ['elevator capacity', elevatorCapacityBu],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${name} must be finite and non-negative`);
    }
  }
  const npcAcres = arena.competitors.reduce(
    (total, competitor) => total + competitor.acres,
    0,
  );
  // A deterministic 0.12 bu/ac/day share keeps the NPC aggregate simple and
  // bounded while still responding to the number of competitors.
  const totalNpcSupplyBu = Math.round(npcAcres * 0.12);
  const totalSupplyBu = totalNpcSupplyBu + farmSupplyBu;
  const farmSharePct =
    totalSupplyBu === 0
      ? 0
      : Math.round((farmSupplyBu / totalSupplyBu) * 10_000) / 100;
  // Local basis gives back at most 5% per 10,000 bu of combined supply.
  const basisImpactPct = Math.min(5, (totalSupplyBu / 10_000) * 0.5);
  const localBasisCents = -Math.round((basePriceCents * basisImpactPct) / 100);
  const priceCents = Math.max(0, basePriceCents + localBasisCents);
  const capacity = Math.max(0, Math.round(elevatorCapacityBu));
  const farmAllocationBu = Math.min(farmSupplyBu, capacity);
  return {
    sharedMarketId: arena.sharedMarketId,
    day: arena.day,
    totalNpcSupplyBu,
    totalSupplyBu,
    farmSharePct,
    priceCents,
    localBasisCents,
    elevatorCapacityBu: capacity,
    elevatorQueueBu: Math.max(0, totalSupplyBu - capacity),
    farmAllocationBu,
    projection: true,
  };
}

/** Structured shared capacity input exchanged between competitors callers. */
export interface SharedCapacityInput {
  readonly arena: CompetitorArena;
  readonly baseLabourCrew: number;
  readonly baseContractorCapacityPct: number;
}

/** Structured shared capacity exchanged between competitors callers. */
export interface SharedCapacity {
  readonly npcLabourCrew: number;
  readonly npcContractorCapacityPct: number;
  readonly farmLabourSharePct: number;
  readonly farmContractorSharePct: number;
}

/** Allocates the shared labour and contractor pools by declared capacity. */
export function shareArenaCapacity(input: SharedCapacityInput): SharedCapacity {
  const { arena, baseLabourCrew, baseContractorCapacityPct } = input;
  if (
    !Number.isFinite(baseLabourCrew) ||
    baseLabourCrew < 0 ||
    !Number.isFinite(baseContractorCapacityPct) ||
    baseContractorCapacityPct < 0 ||
    baseContractorCapacityPct > 100
  ) {
    throw new RangeError('farm capacity inputs are out of range');
  }
  const npcLabourCrew = arena.competitors.reduce(
    (total, competitor) => total + competitor.labourCrew,
    0,
  );
  const npcContractorCapacityPct = arena.competitors.reduce(
    (total, competitor) => total + competitor.contractorCapacityPct,
    0,
  );
  const labourTotal = baseLabourCrew + npcLabourCrew;
  const contractorTotal = baseContractorCapacityPct + npcContractorCapacityPct;
  return {
    npcLabourCrew,
    npcContractorCapacityPct,
    farmLabourSharePct:
      labourTotal === 0
        ? 0
        : Math.round((baseLabourCrew / labourTotal) * 10_000) / 100,
    farmContractorSharePct:
      contractorTotal === 0
        ? 0
        : Math.round((baseContractorCapacityPct / contractorTotal) * 10_000) /
          100,
  };
}

/** Structured relative nav row exchanged between competitors callers. */
export interface RelativeNavRow {
  readonly rank: number;
  readonly id: string;
  readonly name: string;
  readonly navCents: number;
  readonly relativeToFarmPct: number;
  readonly isFarm: boolean;
}

/**
 * Ranks the farm beside NPCs by NAV. Exact NAV ties share a rank; the farm is
 * included explicitly and never silently merged into the NPC group.
 */
export function relativeNavRanking(
  farmNavCents: number,
  arena: CompetitorArena,
  farmId = 'farm',
): readonly RelativeNavRow[] {
  if (!Number.isFinite(farmNavCents)) {
    throw new RangeError('farm NAV must be finite');
  }
  const adjustedFarmNav =
    farmNavCents + npcCapacityNavAdjustmentForArena(arena, farmNavCents);
  const rows = [
    { id: farmId, name: 'Farm', navCents: adjustedFarmNav, isFarm: true },
    ...arena.competitors.map((competitor) => ({
      id: competitor.id,
      name: competitor.name,
      navCents: competitor.navCents,
      isFarm: false,
    })),
  ].sort((left, right) => right.navCents - left.navCents);
  let priorNav: number | undefined;
  let priorRank = 0;
  return rows.map((row, index) => {
    const rank = row.navCents === priorNav ? priorRank : index + 1;
    priorNav = row.navCents;
    priorRank = rank;
    return {
      ...row,
      rank,
      relativeToFarmPct:
        adjustedFarmNav === 0
          ? 0
          : Math.round(
              ((row.navCents - adjustedFarmNav) / Math.abs(adjustedFarmNav)) *
                10_000,
            ) / 100,
    };
  });
}

/** Shared create npc arena constant used across competitors calculations. */
export const createNpcArena = createCompetitorArena;
/** Shared advance npcs constant used across competitors calculations. */
export const advanceNpcs = advanceCompetitorArena;
/** Shared clear shared arena market constant used across competitors calculations. */
export const clearSharedArenaMarket = clearSharedMarket;
/** Shared relative nav constant used across competitors calculations. */
export const relativeNav = relativeNavRanking;
