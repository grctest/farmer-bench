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
import { marketCrop } from './markets.ts';
import type {
  CompetitorArenaState,
  FarmState,
  NpcCompetitorState,
  SharedElevatorSlotState,
} from './state/types.ts';
import type { TickSystem } from './tick.ts';

const ELEVATOR_SLOT_DAYS = 7;
const ELEVATOR_DAILY_CAPACITY_UNITS = 5_000;

/** Daily grain supply per NPC acre (bu/ac/day) used by the shared market model. */
export const NPC_SUPPLY_BU_PER_ACRE_DAY = 0.12;
/** Bounded local-basis discount per NPC acre, in basis points. */
export const NPC_MARKET_PRESSURE_BPS_PER_ACRE = 0.25;
/** Ceiling on the NPC-contributed local-basis discount (5%). */
export const NPC_MARKET_PRESSURE_MAX_BPS = 500;

/**
 * Receiving keys served by the one shared NPC elevator arena. Purpose: one
 * authority so the daily slot mirror and the booking gates filter the same
 * destination band. Owner: competitor arena.
 */
export const SHARED_ELEVATOR_RECEIVING_KEYS: ReadonlySet<string> = new Set([
  'elevator',
  'spot_elevator',
]);

/** True when a canonical receiving key belongs to the shared elevator band. */
export function isSharedElevatorReceivingKey(key: string): boolean {
  return SHARED_ELEVATOR_RECEIVING_KEYS.has(key);
}

/**
 * Deterministic daily NPC supply per market crop (bu/day) derived from the
 * roster's acreage and crop mix. Purpose: the shared market pressure is a
 * public roster fact, never private farm state. Owner: competitor arena.
 */
export function npcMarketSupplyBuByCrop(
  competitors: readonly {
    readonly acres?: number;
    readonly cropIds?: readonly string[];
  }[],
): Record<string, number> {
  const totals = new Map<string, number>();
  for (const competitor of competitors) {
    const crops = [
      ...new Set((competitor.cropIds ?? []).map((crop) => marketCrop(crop))),
    ];
    if (crops.length === 0) continue;
    const supply =
      Math.max(0, competitor.acres ?? 0) * NPC_SUPPLY_BU_PER_ACRE_DAY;
    const share = supply / crops.length;
    for (const crop of crops) {
      totals.set(crop, (totals.get(crop) ?? 0) + share);
    }
  }
  const out: Record<string, number> = {};
  for (const crop of [...totals.keys()].sort()) {
    out[crop] = Math.round((totals.get(crop) ?? 0) * 100) / 100;
  }
  return out;
}

/** Signed local-basis pressure for a daily NPC supply volume, in bps. */
export function npcMarketPressureBpsForSupply(supplyBu: number): number {
  if (!(supplyBu > 0)) return 0;
  const acres = supplyBu / NPC_SUPPLY_BU_PER_ACRE_DAY;
  return -Math.min(
    NPC_MARKET_PRESSURE_MAX_BPS,
    Math.round(acres * NPC_MARKET_PRESSURE_BPS_PER_ACRE),
  );
}

/**
 * Per-crop signed local-basis pressure for the arena roster, in bps. Reads the
 * persisted supply projection when present and derives it from the roster
 * otherwise, so legacy/synthetic states still get the same public term.
 */
export function npcMarketPressureBpsByCrop(
  arena: CompetitorArenaState | undefined,
): Record<string, number> {
  if (arena === undefined) return {};
  const supply =
    arena.npcSupplyBuByCrop ?? npcMarketSupplyBuByCrop(arena.competitors ?? []);
  const out: Record<string, number> = {};
  for (const [crop, bu] of Object.entries(supply)) {
    const bps = npcMarketPressureBpsForSupply(bu);
    if (bps !== 0) out[crop] = bps;
  }
  return out;
}

/** Aggregate signed local-basis pressure for the arena roster, in bps. */
export function npcMarketPressureBps(
  arena: CompetitorArenaState | undefined,
): number {
  if (arena === undefined) return 0;
  if (arena.marketPressureBps !== undefined) return arena.marketPressureBps;
  const supply =
    arena.npcSupplyBuByCrop ?? npcMarketSupplyBuByCrop(arena.competitors ?? []);
  const totalSupply = Object.values(supply).reduce(
    (total, volume) => total + volume,
    0,
  );
  return npcMarketPressureBpsForSupply(totalSupply);
}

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
  arena:
    | {
        readonly competitors?: readonly {
          readonly contractorCapacityPct?: number;
        }[];
      }
    | undefined,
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
export function competitorMarketReturnBps(market: FarmState['market']): number {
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

/** Nominal opening debt as a fraction of NAV, by published behaviour. */
export const COMPETITOR_OPENING_DEBT_PCT: Readonly<
  Record<CompetitorDefinition['behaviour'], number>
> = {
  conservative: 0.15,
  balanced: 0.25,
  aggressive: 0.4,
};

/** Shared opening economics for one competitor definition and seed. Written once so the runner arena and engine tick stay identical. */
export function competitorOpeningEconomics(
  definition: CompetitorDefinition,
  seed: string,
): {
  readonly noise: number;
  readonly navCents: number;
  readonly standing: number;
  readonly cashCents: number;
  readonly debtCents: number;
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
    debtCents: Math.round(
      navCents * COMPETITOR_OPENING_DEBT_PCT[definition.behaviour],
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
    debtCents: opening.debtCents,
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

/** One shared-elevator maintenance day per week when NPCs do not deliver. */
const ELEVATOR_NPC_QUIET_DAY_MODULO = 7;
const ELEVATOR_NPC_QUIET_DAY_OFFSET = 6;

/**
 * Lowest share of its published contractor capacity a rival delivers on a
 * given day. Purpose: rival activity varies within a bounded band around the
 * catalog share, so a populated or quiet receiving day is visible in the
 * elevator queue instead of a fixed constant. Owner: competitor arena.
 */
export const NPC_DAILY_OCCUPANCY_MIN_FACTOR = 0.35;

/**
 * One rival's daily delivered share (%) derived from its seeded action for
 * that absolute day. Purpose: the shared elevator occupancy moves with the
 * calendar while staying bounded by the catalog contractor share. Owner:
 * competitor arena. Sync: `elevatorSlots#bookedUnits` and
 * `competitorQueueBuForAbsoluteDay` both read this through the day projection.
 */
export function competitorDailyOccupancyPct(
  competitor: {
    readonly id?: string;
    readonly contractorCapacityPct?: number;
  },
  absoluteDay: number,
): number {
  const base = Math.max(
    0,
    Math.min(100, competitor.contractorCapacityPct ?? 0),
  );
  if (base === 0) return 0;
  const jitter = competitorJitter(
    `${competitor.id ?? 'npc'}:${Math.trunc(absoluteDay)}`,
  );
  const factor =
    NPC_DAILY_OCCUPANCY_MIN_FACTOR +
    (1 - NPC_DAILY_OCCUPANCY_MIN_FACTOR) * ((jitter + 1) / 2);
  return Math.round(base * factor * 100) / 100;
}

/**
 * Pooled NPC occupancy for one absolute day, from a competitor roster.
 * Purpose: the shared elevator keeps one weekly cleanout day and each rival
 * delivers a bounded daily share, so the queue is a real calendar projection
 * rather than the same number every day and the farm's full 5,000 bu slot is
 * reachable on some days. Owner: competitor arena. Sync: `elevatorSlots` and
 * `competitorQueueBuForAbsoluteDay` both call this.
 */
export function competitorElevatorQueueUnitsForDay(
  competitors: readonly {
    readonly id?: string;
    readonly contractorCapacityPct?: number;
  }[],
  absoluteDay: number,
): number {
  if (
    Math.abs(Math.trunc(absoluteDay)) % ELEVATOR_NPC_QUIET_DAY_MODULO ===
    ELEVATOR_NPC_QUIET_DAY_OFFSET
  ) {
    return 0;
  }
  return competitorElevatorQueueUnits(
    competitors.map((competitor) => ({
      contractorCapacityPct: competitorDailyOccupancyPct(
        competitor,
        absoluteDay,
      ),
    })),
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
  return competitorElevatorQueueUnitsForDay(
    arena?.competitors ?? [],
    absoluteDay,
  );
}

/**
 * Deterministic largest-remainder allocation of a capped integer pool across
 * owner weights. Purpose: per-owner bookings must reconcile to the pooled slot
 * total instead of publishing uncapped declared shares. Owner: competitor arena.
 */
export function allocateBookedUnits(
  weights: readonly number[],
  totalUnits: number,
): number[] {
  const total = Math.max(0, Math.round(totalUnits));
  const boundedWeights = weights.map((weight) => Math.max(0, weight));
  const weightSum = boundedWeights.reduce((sum, weight) => sum + weight, 0);
  if (total === 0 || weightSum <= 0) {
    return boundedWeights.map(() => 0);
  }
  const exact = boundedWeights.map((weight) => (total * weight) / weightSum);
  const allocated = exact.map((value) => Math.floor(value));
  let remaining = total - allocated.reduce((sum, value) => sum + value, 0);
  const remainderOrder = exact
    .map((value, index) => ({
      index,
      remainder: value - Math.floor(value),
    }))
    .sort(
      (left, right) =>
        right.remainder - left.remainder || left.index - right.index,
    );
  for (const entry of remainderOrder) {
    if (remaining <= 0) break;
    allocated[entry.index] = (allocated[entry.index] ?? 0) + 1;
    remaining -= 1;
  }
  return allocated;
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
  const ownerIds = competitors.map((definition) => definition.id);
  const competitorPctRows = competitors.map((definition) => ({
    id: definition.id,
    contractorCapacityPct: definition.contractor_capacity_pct,
  }));
  const absoluteDays = Array.from(
    { length: ELEVATOR_SLOT_DAYS },
    (_unused, index) => startDay + index,
  );
  return absoluteDays.map((absolute, index) => {
    const day = ((absolute - 1) % 365) + 1;
    const slotYear = yearIndex + Math.floor((absolute - 1) / 365);
    const id = `SLOT-${slotYear}-${String(day).padStart(3, '0')}`;
    const capacityUnits = ELEVATOR_DAILY_CAPACITY_UNITS;
    const absoluteSlotDay = slotYear * 365 + (day - 1);
    const bookedUnits = competitorElevatorQueueUnitsForDay(
      competitorPctRows,
      absoluteSlotDay,
    );
    // Allocate the capped pooled booking across owners by each rival's daily
    // occupancy weight, so `sum(owners.bookedUnits) === bookedUnits`.
    const ownerWeights = competitors.map((definition) =>
      competitorDailyOccupancyPct(
        {
          id: definition.id,
          contractorCapacityPct: definition.contractor_capacity_pct,
        },
        absoluteSlotDay,
      ),
    );
    const allocated = allocateBookedUnits(ownerWeights, bookedUnits);
    const owners = ownerIds.map((ownerId, ownerIndex) => ({
      ownerId,
      bookedUnits: allocated[ownerIndex] ?? 0,
    }));
    const prior = previous.find((slot) => slot.id === id);
    const owner = owners[index % Math.max(1, owners.length)];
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
      owners,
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
  const competitors = catalog.competitors.map((definition) =>
    competitorState(definition, seed),
  );
  const npcSupplyBuByCrop = npcMarketSupplyBuByCrop(competitors);
  const totalSupply = Object.values(npcSupplyBuByCrop).reduce(
    (total, volume) => total + volume,
    0,
  );
  return {
    sharedMarketId: catalog.shared_market_id,
    competitors,
    elevatorSlots: elevatorSlots(catalog, 0, 1),
    npcSupplyBuByCrop,
    marketPressureBps: npcMarketPressureBpsForSupply(totalSupply),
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
  /** Rolling-window total across every published slot (legacy name). */
  readonly elevatorBookedUnits: number;
  /** Rolling-window total across every published slot. */
  readonly elevatorBookedUnitsWindow: number;
  /** Pooled NPC booking for the first (current) slot, the per-day figure owner rows sum to. */
  readonly elevatorBookedUnitsPerDay: number;
  readonly bookedUnitsByOwner: readonly {
    readonly ownerId: string;
    readonly bookedUnits: number;
    /** Share of the capped pooled slot booking (equals `slotSharePct`). */
    readonly sharePct: number;
    /** Share of the capped pooled slot booking. */
    readonly slotSharePct: number;
    /** Share of the owners' uncapped declared contractor capacity. */
    readonly declaredSharePct: number;
  }[];
} {
  const competitors = arena?.competitors ?? [];
  const slots = arena?.elevatorSlots ?? [];
  // Per-owner bookings derive from the allocated slot projection when present,
  // so the summary reconciles with the capped pooled `bookedUnits`. Legacy
  // states without owner rows fall back to the declared weights.
  const firstSlotOwners = slots[0]?.owners;
  const ownerBookedUnits =
    firstSlotOwners !== undefined && firstSlotOwners.length > 0
      ? firstSlotOwners.map((owner) => ({
          ownerId: owner.ownerId,
          bookedUnits: owner.bookedUnits,
        }))
      : competitors.map((competitor) => ({
          ownerId: competitor.id,
          bookedUnits: bookedUnitsForContractorPct(
            competitor.contractorCapacityPct ?? 0,
          ),
        }));
  const slotUnits = ownerBookedUnits.reduce(
    (total, owner) => total + owner.bookedUnits,
    0,
  );
  const declaredByOwner = new Map(
    competitors.map((competitor) => [
      competitor.id,
      bookedUnitsForContractorPct(competitor.contractorCapacityPct ?? 0),
    ]),
  );
  const declaredUnits = competitorArenaDeclaredUnits(competitors);
  const bookedUnitsByOwner = ownerBookedUnits.map((owner) => {
    const slotSharePct =
      slotUnits === 0
        ? 0
        : Math.round((owner.bookedUnits / slotUnits) * 10_000) / 100;
    const declaredSharePct =
      declaredUnits === 0
        ? 0
        : Math.round(
            ((declaredByOwner.get(owner.ownerId) ?? 0) / declaredUnits) *
              10_000,
          ) / 100;
    return {
      ...owner,
      sharePct: slotSharePct,
      slotSharePct,
      declaredSharePct,
    };
  });
  const elevatorBookedUnitsWindow = slots.reduce(
    (total, slot) => total + slot.bookedUnits,
    0,
  );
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
    elevatorBookedUnits: elevatorBookedUnitsWindow,
    elevatorBookedUnitsWindow,
    elevatorBookedUnitsPerDay: slots[0]?.bookedUnits ?? 0,
    bookedUnitsByOwner,
  };
}

/** Sum of the owners' uncapped declared elevator units, the legacy share denominator. */
function competitorArenaDeclaredUnits(
  competitors: readonly { readonly contractorCapacityPct?: number }[],
): number {
  return competitors.reduce(
    (total, competitor) =>
      total +
      bookedUnitsForContractorPct(competitor.contractorCapacityPct ?? 0),
    0,
  );
}

/** Return magnitude (bps) that moves one point of competitor standing. */
export const NPC_STANDING_RETURN_BPS_PER_POINT = 20;
/** Cap on one day's competitor standing move on the 0..100 scale. */
export const NPC_STANDING_DAILY_DELTA_CAP = 2;

/**
 * Signed standing change for one day's competitor return. Purpose: standing is
 * a live race signal driven by the same engine return the NAV compounds on, not
 * a static opening attribute; bounded so one day cannot swing it. Owner:
 * competitor arena.
 */
export function competitorStandingDelta(returnBps: number): number {
  if (!Number.isFinite(returnBps)) return 0;
  const move = Math.round(returnBps / NPC_STANDING_RETURN_BPS_PER_POINT);
  return Math.max(
    -NPC_STANDING_DAILY_DELTA_CAP,
    Math.min(NPC_STANDING_DAILY_DELTA_CAP, move),
  );
}

/** Advances one competitor's bounded 0..100 standing from its day's return. */
export function advanceCompetitorStanding(
  standing: number,
  returnBps: number,
): number {
  const bounded = Number.isFinite(standing)
    ? Math.max(0, Math.min(100, Math.round(standing)))
    : 50;
  return Math.max(
    0,
    Math.min(100, bounded + competitorStandingDelta(returnBps)),
  );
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
  readonly standing: number;
  readonly jitterKey: string;
  /** Market-correlated return in bps; the runner preview without a market passes 0. */
  readonly marketReturnBps?: number;
}): {
  readonly navCents: number;
  readonly cashCents: number;
  readonly returnBps: number;
  readonly standing: number;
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
    standing: advanceCompetitorStanding(input.standing, returnBps),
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
  const absoluteDay = clock.yearIndex * 365 + (clock.day - 1);
  const competitors = (arena.competitors ?? []).map((competitor) => {
    const definition = definitions.get(competitor.id);
    const dailyCapacityPct =
      definition === undefined
        ? (competitor.contractorCapacityPct ?? 0)
        : competitorDailyOccupancyPct(
            {
              id: competitor.id,
              contractorCapacityPct: definition.contractor_capacity_pct,
            },
            absoluteDay,
          );
    const advanced = advanceCompetitorDayEconomics({
      navCents: competitor.navCents ?? 0,
      cashCents: competitor.cashCents ?? 0,
      behaviour: definition?.behaviour ?? 'balanced',
      bookedCapacityUnits: competitorBookedUnitsForPct(dailyCapacityPct),
      crew: definition?.labour_crew ?? competitor.labourCrew ?? 0,
      machineCount: definition?.machine_count ?? competitor.machineCount ?? 0,
      cropCount:
        definition?.crop_ids?.length ?? competitor.cropIds?.length ?? 0,
      standing: competitor.standing ?? 50,
      jitterKey: `${arena.sharedMarketId ?? 'arena'}:${competitor.id}:${clock.yearIndex}:${clock.day}`,
      marketReturnBps: competitorMarketReturnBps(state.market),
    });
    return {
      ...competitor,
      navCents: advanced.navCents,
      cashCents: advanced.cashCents,
      standing: advanced.standing,
      lastActionYearIndex: clock.yearIndex,
      lastActionDay: clock.day,
    };
  });
  const farmBookedBySlot = new Map<string, number>();
  for (const item of state.scheduled) {
    if (item.kind !== 'delivery') continue;
    // Only bushel deliveries to the shared elevator receiving band mirror onto
    // the shared slot: processor/co-op/florist bookings and flower bunches
    // have their own queues and must never appear as elevator occupancy.
    if (item.unit !== 'bu') continue;
    if (!isSharedElevatorReceivingKey(item.productId)) continue;
    const slotYear = item.dueYearIndex ?? state.clock.yearIndex;
    const slotId = `SLOT-${slotYear}-${String(item.dueDay).padStart(3, '0')}`;
    farmBookedBySlot.set(
      slotId,
      (farmBookedBySlot.get(slotId) ?? 0) + (item.quantity ?? 0),
    );
  }
  const npcSupplyBuByCrop = npcMarketSupplyBuByCrop(competitors);
  const totalNpcSupply = Object.values(npcSupplyBuByCrop).reduce(
    (total, volume) => total + volume,
    0,
  );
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
      npcSupplyBuByCrop,
      marketPressureBps: npcMarketPressureBpsForSupply(totalNpcSupply),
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
