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
import type {
  CompetitorArenaState,
  FarmState,
  NpcCompetitorState,
  SharedElevatorSlotState,
} from './state/types.ts';
import type { TickSystem } from './tick.ts';

const ELEVATOR_SLOT_DAYS = 7;
const ELEVATOR_DAILY_CAPACITY_UNITS = 5_000;
const ELEVATOR_NPC_SHARE_PCT = 40;

const DAILY_RETURN_BPS: Readonly<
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

/** Elevator slots. */
function elevatorSlots(
  catalog: CompetitorCatalog,
  yearIndex: number,
  startDay: number,
): SharedElevatorSlotState[] {
  const first = catalog.competitors[0]?.id;
  const days = Array.from(
    { length: ELEVATOR_SLOT_DAYS },
    (_unused, index) => startDay + index,
  ).filter((day) => day >= 1 && day <= 365);
  return days.map((day) => {
    const capacityUnits = ELEVATOR_DAILY_CAPACITY_UNITS;
    const bookedUnits = Math.round(
      (capacityUnits * ELEVATOR_NPC_SHARE_PCT) / 100,
    );
    return {
      id: `SLOT-${yearIndex}-${String(day).padStart(3, '0')}`,
      elevatorId: catalog.shared_market_id,
      day,
      capacityUnits,
      bookedUnits,
      ...(first === undefined ? {} : { ownerId: first }),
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
  const definitions = new Map(
    catalog.competitors.map((definition) => [definition.id, definition]),
  );
  return {
    name: 'competitors',
    run: (state, context) => {
      const arena = state.competitors;
      if (arena === undefined) return state;
      const clock = context.completedClock;
      if (
        arena.lastUpdateYearIndex === clock.yearIndex &&
        arena.lastUpdateDay === clock.day
      ) {
        return state;
      }
      const competitors = (arena.competitors ?? []).map((competitor) => {
        const behaviour =
          definitions.get(competitor.id)?.behaviour ?? 'balanced';
        const daily = DAILY_RETURN_BPS[behaviour];
        const phaseNoise =
          competitorJitter(
            `${arena.sharedMarketId ?? 'arena'}:${competitor.id}:${clock.yearIndex}:${clock.day}`,
          ) * 2;
        const returnBps = Math.round(daily + phaseNoise);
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
          lastActionYearIndex: clock.yearIndex,
          lastActionDay: clock.day,
        };
      });
      return {
        ...state,
        competitors: {
          ...arena,
          competitors,
          elevatorSlots: elevatorSlots(catalog, clock.yearIndex, clock.day),
          lastUpdateYearIndex: clock.yearIndex,
          lastUpdateDay: clock.day,
        },
      };
    },
  };
}

/** Public-safe competitor rows for tools; no hidden state is exposed. */
export function publicCompetitorRows(
  arena: CompetitorArenaState | undefined,
): readonly NpcCompetitorState[] {
  return [...(arena?.competitors ?? [])];
}

/** Aggregate shared-capacity summary used by the arena tools. */
export function competitorArenaSummary(
  arena: CompetitorArenaState | undefined,
): {
  readonly sharedMarketId: string | null;
  readonly competitorCount: number;
  readonly totalAcres: number;
  readonly npcLabourCrew: number;
  readonly npcContractorCapacityPct: number;
  readonly elevatorCapacityUnits: number;
  readonly elevatorBookedUnits: number;
} {
  const competitors = arena?.competitors ?? [];
  const slots = arena?.elevatorSlots ?? [];
  return {
    sharedMarketId: arena?.sharedMarketId ?? null,
    competitorCount: competitors.length,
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
  };
}

/** Advances an arena without a full farm state; used by validity checks. */
export function advanceCompetitorArenaState(
  state: FarmState,
  catalog: CompetitorCatalog,
): FarmState {
  return createCompetitorSystem(catalog).run(state, {
    completedClock: state.clock,
  });
}
