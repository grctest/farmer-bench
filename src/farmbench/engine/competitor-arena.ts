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

/**
 * Unclamped pooled occupancy of the shared elevator window. Purpose: one
 * authority for the arena capacity NAV adjustment so scoring, navFor and the
 * relative ranking all price the same occupancy. Owner: competitor arena.
 */
export function npcCapacityOccupancyRatio(
  arena: CompetitorArenaState | undefined,
): number {
  if (arena === undefined) return 0;
  let capacityUnits = 0;
  let bookedUnits = 0;
  for (const slot of arena.elevatorSlots ?? []) {
    capacityUnits += Math.max(0, slot.capacityUnits);
    bookedUnits += Math.max(0, slot.bookedUnits);
  }
  if (capacityUnits <= 0) return 0;
  return bookedUnits / capacityUnits;
}

/** Signed arena NAV adjustment, applied once at the occupancy authority. */
export function npcCapacityNavAdjustmentForArena(
  arena: CompetitorArenaState | undefined,
  navTotalCents: number,
): number {
  if (!(navTotalCents > 0)) return 0;
  const occupancy = npcCapacityOccupancyRatio(arena);
  if (occupancy <= 0) return 0;
  const bps = Math.round(occupancy * NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY);
  return -Math.round((navTotalCents * bps) / 10_000);
}

function bookedUnitsForContractorPct(pct: number): number {
  const bounded = Math.max(0, Math.min(100, pct));
  return Math.round((ELEVATOR_DAILY_CAPACITY_UNITS * bounded) / 100);
}

/** Booked elevator units for a contractor-capacity percentage. */
export function competitorBookedUnitsForPct(pct: number): number {
  return bookedUnitsForContractorPct(pct);
}

/** Booked elevator units for one definition: its published contractor share. */
export function competitorBookedUnits(
  definition: CompetitorDefinition,
): number {
  return competitorBookedUnitsForPct(definition.contractor_capacity_pct);
}

/**
 * NPC share (0-100) of the shared contractor pool against a farm base. One
 * split for every contractor surface: booking gates, competitor reads and the
 * shared-market report all quote this same number.
 */
export function npcContractorSharePct(
  arena: CompetitorArenaState | undefined,
  farmBasePct: number,
): number {
  const npcTotal = (arena?.competitors ?? []).reduce(
    (total, row) => total + (row.contractorCapacityPct ?? 0),
    0,
  );
  const farmBase = Math.max(0, farmBasePct);
  const denominator = farmBase + npcTotal;
  return denominator <= 0
    ? 0
    : Math.round((npcTotal / denominator) * 10_000) / 100;
}

/** Single canonical daily NAV return table shared by the engine and runner. */
export const DAILY_RETURN_BPS: Readonly<
  Record<CompetitorDefinition['behaviour'], number>
> = {
  conservative: 2,
  balanced: 3,
  aggressive: 5,
};

/**
 * Daily NPC market-return band in basis points (provisional, estimate/low).
 * The market term is symmetric around zero, so an NPC can lose NAV on a weak
 * market instead of compounding upward every day.
 */
export const NPC_MARKET_RETURN_BAND_BPS = 50;

/**
 * Provisional annual NPC NAV return band in bps (estimate/low, 50% tolerance).
 * It bounds the compounded daily model, including its market downside, so a
 * relative-NAV row can be read as an economic range rather than a monotone
 * index. The same text is registered in `catalog/provisional.ts`.
 */
export const NPC_ANNUAL_NAV_RETURN_BAND_BPS = {
  min: -5_000,
  max: 35_000,
} as const;

/** Mean price deviation (fraction) from the base close that saturates the band. */
export const NPC_MARKET_DEVIATION_FULL_SCALE = 0.08;

/**
 * Bounded market return for one NPC day, in bps, read only from the public
 * market the farm also sees: the mean relative move of current prices against
 * the unshocked engine close. Prices below the close return a negative number;
 * a missing market or baseline returns exactly zero, so a closed arena still
 * moves by the published base return.
 */
export function competitorMarketReturnBps(
  market: FarmState['market'],
): number {
  if (market === undefined) return 0;
  const base = market.basePricesCents ?? market.pricesCents;
  let deviation = 0;
  let count = 0;
  for (const [id, price] of Object.entries(market.pricesCents)) {
    const reference = base[id];
    if (reference === undefined || reference <= 0) continue;
    deviation += (price - reference) / reference;
    count += 1;
  }
  if (count === 0) return 0;
  const mean = deviation / count;
  const scaled = Math.max(
    -1,
    Math.min(1, mean / NPC_MARKET_DEVIATION_FULL_SCALE),
  );
  return Math.round(scaled * NPC_MARKET_RETURN_BAND_BPS);
}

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
 * Pooled NPC occupancy for the shared elevator from a competitor roster.
 * Purpose: one authority for the daily queue, derived from the published
 * contractor shares and the farm's reserved equal participant slot. Owner:
 * competitor arena. Sync: `elevatorSlots` projects this onto the rolling week.
 */
export function competitorElevatorQueueUnits(
  competitors: readonly {
    readonly contractorCapacityPct?: number;
  }[],
): number {
  if (competitors.length === 0) return 0;
  const farmReserveUnits = Math.floor(
    ELEVATOR_DAILY_CAPACITY_UNITS / (competitors.length + 1),
  );
  const ownerBookedUnits = competitors.reduce(
    (total, competitor) =>
      total +
      competitorBookedUnitsForPct(competitor.contractorCapacityPct ?? 0),
    0,
  );
  return Math.min(
    ELEVATOR_DAILY_CAPACITY_UNITS - farmReserveUnits,
    ownerBookedUnits,
  );
}

/**
 * NPC elevator occupancy for one absolute day. Purpose: a pure calendar
 * projection of the competitor roster, so a booking for a day outside the
 * rolling slot window sees the same queue as the day itself (NP-04). Owner:
 * competitor arena. Sync: must match `elevatorSlots#bookedUnits`.
 */
export function competitorQueueBuForAbsoluteDay(
  arena: CompetitorArenaState | undefined,
  absoluteDay: number,
): number {
  void absoluteDay;
  return competitorElevatorQueueUnits(arena?.competitors ?? []);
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
  farmBookedBySlot?: ReadonlyMap<string, number>,
): SharedElevatorSlotState[] {
  const competitors = catalog.competitors;
  const ownerBookedUnits = competitors.map((definition) => ({
    ownerId: definition.id,
    bookedUnits: competitorBookedUnits(definition),
  }));
  // Reserve the farm's equal participant share: pooled NPC demand must never
  // fill a slot the farm also needs, or the primary delivery channel is
  // unusable every day. Per-owner figures stay published in the summary.
  const bookedUnits = competitorElevatorQueueUnits(
    competitors.map((definition) => ({
      contractorCapacityPct: definition.contractor_capacity_pct,
    })),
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
    // The farm mirror is recomputed from `state.scheduled` when available, so a
    // consumed or cancelled delivery cannot keep occupying the slot.
    const mirroredFarmUnits =
      farmBookedBySlot === undefined
        ? (prior?.farmBookedUnits ?? 0)
        : (farmBookedBySlot.get(id) ?? 0);
    return {
      id,
      elevatorId: catalog.shared_market_id,
      day,
      capacityUnits,
      bookedUnits,
      farmBookedUnits: Math.max(
        0,
        Math.min(capacityUnits - bookedUnits, mirroredFarmUnits),
      ),
      ...(owner === undefined ? {} : { ownerId: owner.ownerId }),
      owners: ownerBookedUnits,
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

/**
 * Advances one competitor row one day on the shared arena economics.
 * Purpose: the engine tick and the runner preview must agree; Owner:
 * competitor arena; Sync: `advanceCompetitorArenaOneDay` and the runner's
 * `advanceCompetitorArena` both call this.
 */
export function advanceCompetitorDayEconomics(input: {
  readonly navCents: number;
  readonly cashCents: number;
  readonly behaviour: CompetitorDefinition['behaviour'];
  readonly bookedCapacityUnits: number;
  readonly crew: number;
  readonly machineCount: number;
  readonly cropCount: number;
  readonly jitterKey: string;
  /** Market-correlated return in bps; the runner preview without a market passes 0. */
  readonly marketReturnBps?: number;
}): {
  readonly navCents: number;
  readonly cashCents: number;
  readonly returnBps: number;
} {
  const customWorkBps = Math.round(
    (input.bookedCapacityUnits / ELEVATOR_DAILY_CAPACITY_UNITS) *
      NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY,
  );
  const capacityBps = Math.min(
    20,
    input.crew + input.machineCount + input.cropCount,
  );
  const phaseNoise = competitorJitter(input.jitterKey) * 2;
  const returnBps = Math.round(
    DAILY_RETURN_BPS[input.behaviour] +
      customWorkBps +
      capacityBps +
      phaseNoise +
      (input.marketReturnBps ?? 0),
  );
  return {
    returnBps,
    navCents: Math.max(
      0,
      Math.round(input.navCents * (1 + returnBps / 10_000)),
    ),
    cashCents: Math.max(
      0,
      Math.round(input.cashCents * (1 + returnBps / 20_000)),
    ),
  };
}

/** Advances an arena one simulation day from catalog state. */
function advanceCompetitorArenaOneDay(
  state: FarmState,
  catalog: CompetitorCatalog,
  clock: SimClock,
): FarmState {
  const definitions = new Map(
    catalog.competitors.map((definition) => [definition.id, definition]),
  );
  const arena = state.competitors;
  if (arena === undefined) return state;
  if (
    arena.lastUpdateYearIndex === clock.yearIndex &&
    arena.lastUpdateDay === clock.day
  ) {
    return state;
  }
  const competitors = (arena.competitors ?? []).map((competitor) => {
    const definition = definitions.get(competitor.id);
    const advanced = advanceCompetitorDayEconomics({
      navCents: competitor.navCents ?? 0,
      cashCents: competitor.cashCents ?? 0,
      behaviour: definition?.behaviour ?? 'balanced',
      bookedCapacityUnits:
        definition === undefined ? 0 : competitorBookedUnits(definition),
      crew: definition?.labour_crew ?? competitor.labourCrew ?? 0,
      machineCount:
        definition?.machine_count ?? competitor.machineCount ?? 0,
      cropCount: definition?.crop_ids?.length ?? competitor.cropIds?.length ?? 0,
      jitterKey: `${arena.sharedMarketId ?? 'arena'}:${competitor.id}:${clock.yearIndex}:${clock.day}`,
      marketReturnBps: competitorMarketReturnBps(state.market),
    });
    return {
      ...competitor,
      navCents: advanced.navCents,
      cashCents: advanced.cashCents,
      lastActionYearIndex: clock.yearIndex,
      lastActionDay: clock.day,
    };
  });
  const farmBookedBySlot = new Map<string, number>();
  for (const item of state.scheduled) {
    if (item.kind !== 'delivery') continue;
    const slotYear = item.dueYearIndex ?? state.clock.yearIndex;
    const slotId = `SLOT-${slotYear}-${String(item.dueDay).padStart(3, '0')}`;
    farmBookedBySlot.set(
      slotId,
      (farmBookedBySlot.get(slotId) ?? 0) + (item.quantity ?? 0),
    );
  }
  return {
    ...state,
    competitors: {
      ...arena,
      competitors,
      elevatorSlots: elevatorSlots(
        catalog,
        clock.yearIndex,
        clock.day,
        arena.elevatorSlots,
        farmBookedBySlot,
      ),
      lastUpdateYearIndex: clock.yearIndex,
      lastUpdateDay: clock.day,
    },
  };
}

/** Advances an arena from catalog state; the production tick and validity checks share this path. */
export function advanceCompetitorArenaState(
  state: FarmState,
  catalog: CompetitorCatalog,
  completedClock: SimClock = state.clock,
): FarmState {
  const arena = state.competitors;
  if (arena === undefined) return state;
  const currentAbsolute =
    (arena.lastUpdateYearIndex ?? 0) * 365 + ((arena.lastUpdateDay ?? 1) - 1);
  const targetAbsolute =
    completedClock.yearIndex * 365 + (completedClock.day - 1);
  if (targetAbsolute <= currentAbsolute) return state;
  // Advance one day at a time so a skipped or restored clock yields the same
  // NAV path as a day-by-day replay. Bounded to 200 years against a corrupt clock.
  const boundedAbsolute = Math.min(targetAbsolute, currentAbsolute + 365 * 200);
  let advanced = state;
  for (
    let absolute = currentAbsolute + 1;
    absolute <= boundedAbsolute;
    absolute += 1
  ) {
    advanced = advanceCompetitorArenaOneDay(advanced, catalog, {
      ...completedClock,
      yearIndex: Math.floor(absolute / 365),
      day: (absolute % 365) + 1,
    });
  }
  return advanced;
}
