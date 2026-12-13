/**
 * Deterministic NPC competitor arena state and tick.
 *
 * Competitors are scripted actors sharing market, labour, contractor and
 * elevator capacity. They never read the farm seed or private state; the arena
 * advances from its own catalog definitions and the completed clock.
 */
import type {
  CompetitorCatalog,
  CompetitorDefinition,
} from '../catalog/schemas.ts';
import { canonicalHash } from '../core/canonical.ts';
import type { SimClock } from './clock.ts';
import type {
  CompetitorArenaState,
  FarmState,
  NpcCompetitorState,
  SharedElevatorSlotState,
} from './state/types.ts';
import type { TickSystem } from './tick.ts';

const ELEVATOR_SLOT_DAYS = 7;
const ELEVATOR_DAILY_CAPACITY_UNITS = 5_000;

/** Published NAV return (bps) at full contractor capacity of one elevator day. */
export const NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20;

function bookedUnitsForContractorPct(pct: number): number {
  const bounded = Math.max(0, Math.min(100, pct));
  return Math.round((ELEVATOR_DAILY_CAPACITY_UNITS * bounded) / 100);
}

/** Booked elevator units for one definition: its published contractor share. */
export function competitorBookedUnits(
  definition: CompetitorDefinition,
): number {
  return bookedUnitsForContractorPct(definition.contractor_capacity_pct);
}

/** Single canonical daily NAV return table shared by the engine and runner. */
export const DAILY_RETURN_BPS: Readonly<
  Record<CompetitorDefinition['behaviour'], number>
> = {
  conservative: 2,
  balanced: 3,
  aggressive: 5,
};

// @lat: [[events-markets#Markets and risks#Supply shocks and competitors]]
/** Deterministic zero-centered jitter in [-1, 1] from stable input text. */
export function competitorJitter(key: string): number {
  const digest = canonicalHash({ competitorJitter: key });
  return (Number.parseInt(digest.slice(0, 12), 16) / 2 ** 48) * 2 - 1;
}

/** Shared opening economics for one competitor definition and seed. Written once so the runner arena and engine tick stay identical. */
export function competitorOpeningEconomics(
  definition: CompetitorDefinition,
  seed: string,
): {
  readonly noise: number;
  readonly navCents: number;
  readonly standing: number;
  readonly cashCents: number;
} {
  const noise = competitorJitter(`${seed}:${definition.id}`);
  const navCents = Math.max(
    0,
    Math.round(definition.starting_nav_cents * (1 + noise * 0.02)),
  );
  return {
    noise,
    navCents,
    standing: Math.round(50 + noise * 5),
    cashCents: Math.round(
      navCents * (definition.behaviour === 'aggressive' ? 0.12 : 0.22),
    ),
  };
}

function competitorState(
  definition: CompetitorDefinition,
  seed: string,
): NpcCompetitorState {
  const opening = competitorOpeningEconomics(definition, seed);
  const navCents = opening.navCents;
  return {
    id: definition.id,
    name: definition.name,
    acres: definition.acres,
    cropIds: [...definition.crop_ids],
    labourCrew: definition.labour_crew,
    machineCount: definition.machine_count,
    contractorCapacityPct: definition.contractor_capacity_pct,
    standing: opening.standing,
    navCents,
    cashCents: opening.cashCents,
    lastActionYearIndex: 0,
    lastActionDay: 1,
  };
}

/**
 * Rolling seven-day shared elevator slots.
 * Purpose: keep one contested window that survives both the daily refresh and
 * the crop-year boundary, so a farm reservation is never silently dropped.
 * Owner: competitor arena. Sync: slot ids are `SLOT-<year>-<day>` with a
 * modulo-365 day; farm reservations mirror `state.scheduled` deliveries.
 */
function elevatorSlots(
  catalog: CompetitorCatalog,
  yearIndex: number,
  startDay: number,
  previous: readonly SharedElevatorSlotState[] = [],
): SharedElevatorSlotState[] {
  const competitors = catalog.competitors;
  const ownerBookedUnits = competitors.map((definition) => ({
    ownerId: definition.id,
    bookedUnits: competitorBookedUnits(definition),
  }));
  const bookedUnits = Math.min(
    ELEVATOR_DAILY_CAPACITY_UNITS,
    ownerBookedUnits.reduce((total, owner) => total + owner.bookedUnits, 0),
  );
  const absoluteDays = Array.from(
    { length: ELEVATOR_SLOT_DAYS },
    (_unused, index) => startDay + index,
  );
  return absoluteDays.map((absolute, index) => {
    const day = ((absolute - 1) % 365) + 1;
    const slotYear = yearIndex + Math.floor((absolute - 1) / 365);
    const id = `SLOT-${slotYear}-${String(day).padStart(3, '0')}`;
    const capacityUnits = ELEVATOR_DAILY_CAPACITY_UNITS;
    const prior = previous.find((slot) => slot.id === id);
    const owner =
      ownerBookedUnits[index % Math.max(1, ownerBookedUnits.length)];
    return {
      id,
      elevatorId: catalog.shared_market_id,
      day,
      capacityUnits,
      bookedUnits,
      farmBookedUnits: Math.max(
        0,
        Math.min(capacityUnits, prior?.farmBookedUnits ?? 0),
      ),
      ...(owner === undefined ? {} : { ownerId: owner.ownerId }),
    };
  });
}

/** Builds the opening arena from the validated competitor catalog. */
export function createCompetitorArenaState(
  catalog: CompetitorCatalog,
  seed: string,
): CompetitorArenaState {
  if (seed.length === 0) {
    throw new RangeError('competitor arena seed must be non-empty');
  }
  return {
    sharedMarketId: catalog.shared_market_id,
    competitors: catalog.competitors.map((definition) =>
      competitorState(definition, seed),
    ),
    elevatorSlots: elevatorSlots(catalog, 0, 1),
    lastUpdateYearIndex: 0,
    lastUpdateDay: 1,
  };
}

/** Advances NPC NAV/cash once per simulation day and refreshes its timestamp. */
export function createCompetitorSystem(catalog: CompetitorCatalog): TickSystem {
  return {
    name: 'competitors',
    run: (state, context) =>
      advanceCompetitorArenaState(state, catalog, context.completedClock),
  };
}

/**
 * Public-safe competitor rows for tools; no hidden state is exposed.
 * Each row is copied (including its crop list) so a caller that mutates the
 * returned rows cannot change the persisted arena economics.
 */
export function publicCompetitorRows(
  arena: CompetitorArenaState | undefined,
): readonly NpcCompetitorState[] {
  return (arena?.competitors ?? []).map((competitor) => ({
    ...competitor,
    cropIds: [...(competitor.cropIds ?? [])],
  }));
}

/**
 * Aggregate shared-capacity summary used by the arena tools.
 * Purpose: one authority label for which contractor capacity model applies.
 * Owner: competitor arena engine. Sync: both `get_shared_market` and
 * `get_competitors` spread this summary, so the discriminator cannot drift.
 */
export function competitorArenaSummary(
  arena: CompetitorArenaState | undefined,
): {
  readonly sharedMarketId: string | null;
  readonly competitorCount: number;
  readonly totalAcres: number;
  readonly npcLabourCrew: number;
  readonly npcContractorCapacityPct: number;
  readonly contractorSource: 'npc_arena' | 'seeded_regional_market';
  readonly elevatorCapacityUnits: number;
  readonly elevatorBookedUnits: number;
  readonly bookedUnitsByOwner: readonly {
    readonly ownerId: string;
    readonly bookedUnits: number;
    readonly sharePct: number;
  }[];
} {
  const competitors = arena?.competitors ?? [];
  const slots = arena?.elevatorSlots ?? [];
  const ownerBookedUnits = competitors.map((competitor) => ({
    ownerId: competitor.id,
    bookedUnits: bookedUnitsForContractorPct(
      competitor.contractorCapacityPct ?? 0,
    ),
  }));
  const declaredUnits = ownerBookedUnits.reduce(
    (total, owner) => total + owner.bookedUnits,
    0,
  );
  const bookedUnitsByOwner = ownerBookedUnits.map((owner) => ({
    ...owner,
    sharePct:
      declaredUnits === 0
        ? 0
        : Math.round((owner.bookedUnits / declaredUnits) * 10_000) / 100,
  }));
  return {
    sharedMarketId: arena?.sharedMarketId ?? null,
    competitorCount: competitors.length,
    contractorSource:
      competitors.length > 0 ? 'npc_arena' : 'seeded_regional_market',
    totalAcres: competitors.reduce(
      (total, competitor) => total + competitor.acres,
      0,
    ),
    npcLabourCrew: competitors.reduce(
      (total, competitor) => total + (competitor.labourCrew ?? 0),
      0,
    ),
    npcContractorCapacityPct: competitors.reduce(
      (total, competitor) => total + (competitor.contractorCapacityPct ?? 0),
      0,
    ),
    elevatorCapacityUnits: slots.reduce(
      (total, slot) => total + slot.capacityUnits,
      0,
    ),
    elevatorBookedUnits: slots.reduce(
      (total, slot) => total + slot.bookedUnits,
      0,
    ),
    bookedUnitsByOwner,
  };
}

/** Advances an arena from catalog state; the production tick and validity checks share this path. */
export function advanceCompetitorArenaState(
  state: FarmState,
  catalog: CompetitorCatalog,
  completedClock: SimClock = state.clock,
): FarmState {
  const definitions = new Map(
    catalog.competitors.map((definition) => [definition.id, definition]),
  );
  const arena = state.competitors;
  if (arena === undefined) return state;
  if (
    arena.lastUpdateYearIndex === completedClock.yearIndex &&
    arena.lastUpdateDay === completedClock.day
  ) {
    return state;
  }
  const competitors = (arena.competitors ?? []).map((competitor) => {
    const definition = definitions.get(competitor.id);
    const behaviour = definition?.behaviour ?? 'balanced';
    const daily = DAILY_RETURN_BPS[behaviour];
    const capacityUnits =
      definition === undefined ? 0 : competitorBookedUnits(definition);
    const customWorkBps = Math.round(
      (capacityUnits / ELEVATOR_DAILY_CAPACITY_UNITS) *
        NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY,
    );
    const crew = definition?.labour_crew ?? competitor.labourCrew ?? 0;
    const machines = definition?.machine_count ?? competitor.machineCount ?? 0;
    const crops =
      definition?.crop_ids?.length ?? competitor.cropIds?.length ?? 0;
    const capacityBps = Math.min(20, crew + machines + crops);
    const phaseNoise =
      competitorJitter(
        `${arena.sharedMarketId ?? 'arena'}:${competitor.id}:${completedClock.yearIndex}:${completedClock.day}`,
      ) * 2;
    const returnBps = Math.round(
      daily + customWorkBps + capacityBps + phaseNoise,
    );
    const navCents = Math.max(
      0,
      Math.round((competitor.navCents ?? 0) * (1 + returnBps / 10_000)),
    );
    return {
      ...competitor,
      navCents,
      cashCents: Math.max(
        0,
        Math.round((competitor.cashCents ?? 0) * (1 + returnBps / 20_000)),
      ),
      lastActionYearIndex: completedClock.yearIndex,
      lastActionDay: completedClock.day,
    };
  });
  return {
    ...state,
    competitors: {
      ...arena,
      competitors,
      elevatorSlots: elevatorSlots(
        catalog,
        completedClock.yearIndex,
        completedClock.day,
        arena.elevatorSlots,
      ),
      lastUpdateYearIndex: completedClock.yearIndex,
      lastUpdateDay: completedClock.day,
    },
  };
}
