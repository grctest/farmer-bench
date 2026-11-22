/** Selects, schedules, and tracks weather and other catalogued farm events. */
import type { EventsCatalog } from '../catalog/schemas.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { eventLossCents } from './events-breadth.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { advanceLandEnterpriseNight } from './land-enterprises.ts';
import { LIFECYCLE_CHAINS, lifecycleChainNotices } from './lifecycle-chains.ts';
import { reportGridOutage } from './power-system.ts';
import { shockFrequencyMultiplierFor } from './run-config.ts';
import type { EventState } from './state/types.ts';
import type { TickSystem } from './tick.ts';

/** Structured game event exchanged between events callers. */
export interface GameEvent {
  readonly id: string;
  readonly day: number;
  readonly severity: 'low' | 'medium' | 'high';
  readonly affectedSystems: readonly string[];
}

/** Annual chance of an exogenous grid outage on a seeded crop-year night. */
export const GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25;

/** Bounded length of an exogenous grid outage in crop-year days. */
export const GRID_OUTAGE_DAYS = 3;

// @lat: [[events-markets#Markets and risks#Events]]
/** Checks whether an event is currently active under its schedule and conditions. */
export function isEventActive(
  events: readonly EventState[],
  eventId: string,
  tick: number,
): boolean {
  return events.some(
    (event) =>
      event.eventId === eventId &&
      event.startTick <= tick &&
      tick < event.expiresAtTick,
  );
}

const EVENT_CATALOG: readonly Omit<GameEvent, 'day'>[] = [
  {
    id: 'drought',
    severity: 'high',
    affectedSystems: ['agronomy', 'livestock'],
  },
  { id: 'frost', severity: 'medium', affectedSystems: ['agronomy'] },
  {
    id: 'breakdown',
    severity: 'medium',
    affectedSystems: ['machinery', 'scheduler'],
  },
  { id: 'price_spike', severity: 'low', affectedSystems: ['markets'] },
];

/** Rolls per-tick hazards and returns triggered events. */
export function rollEvents(
  seed: string,
  day: number,
  phase: string,
  pYear: number,
  yearIndex = 0,
): GameEvent[] {
  const pTick = 1 - (1 - pYear) ** (1 / 1460);
  const triggered: GameEvent[] = [];
  for (const entry of EVENT_CATALOG) {
    const eventTriggerRoll = uniform(
      seed,
      'events',
      day,
      rngPhaseCoordinate(yearIndex, phase, 'event', entry.id),
      0,
    );
    if (eventTriggerRoll < pTick) {
      triggered.push({ ...entry, day });
    }
  }
  return triggered;
}

/** Resolves catalogued event hazards at each completed phase tick. */
export function createEventSystem(catalog: EventsCatalog): TickSystem {
  const system: TickSystem = {
    name: 'events',
    run: (state, context) => {
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const clock = context.completedClock;
      const triggered: EventState[] = [];
      const targetMachineId = state.machinery.machines[0]?.machineId;
      const shockFrequencyMultiplier = shockFrequencyMultiplierFor(
        state.runConfig,
      );
      for (const definition of catalog.events) {
        const annualProbability = Math.min(
          1,
          definition.annual_probability * shockFrequencyMultiplier,
        );
        const tickProbability = 1 - (1 - annualProbability) ** (1 / 1460);
        const isTheft = definition.id === 'theft';
        const theftDay =
          1 +
          Math.floor(
            uniform(seed, 'events', clock.yearIndex, 'theft-day', 0) * 365,
          );
        const triggeredNow = isTheft
          ? annualProbability > 0 &&
            clock.phase === 'night' &&
            clock.day === theftDay
          : uniform(
              seed,
              'events',
              clock.day,
              rngPhaseCoordinate(
                clock.yearIndex,
                clock.phase,
                'event',
                definition.id,
              ),
              0,
            ) < tickProbability;
        if (!triggeredNow) {
          continue;
        }
        const event: EventState = {
          id: `EV-${clock.yearIndex}-${clock.day}-${clock.phase}-${definition.id}`,
          eventId: definition.id,
          name: definition.name,
          yearIndex: clock.yearIndex,
          day: clock.day,
          phase: clock.phase,
          startTick: clock.ticks,
          expiresAtTick: clock.ticks + definition.duration_ticks,
          severity: definition.severity,
          affectedSystems: definition.affected_systems,
          ...(definition.id === 'breakdown' && targetMachineId !== undefined
            ? { targetMachineId }
            : {}),
        };
        triggered.push(event);
      }

      let ledger = state.ledger;
      let eventExpenseCents = 0;
      for (const event of triggered) {
        if (event.eventId === 'fire') {
          const cost = eventLossCents({
            eventId: event.eventId,
            severity: event.severity,
            exposureCents: 120_000,
          });
          if (cost > 0) {
            ledger = postLedgerEntry(
              ledger,
              clock,
              `Event repairs: ${event.name}`,
              [
                {
                  accountId: 'repairs',
                  direction: 'debit',
                  amountCents: cost,
                },
                { accountId: 'cash', direction: 'credit', amountCents: cost },
              ],
            );
            eventExpenseCents += cost;
          }
        }
      }
      const chainNotices = lifecycleChainNotices(
        LIFECYCLE_CHAINS,
        { yearIndex: clock.yearIndex, day: clock.day, phase: clock.phase },
        state.notices.map((notice) => notice.id),
      );
      if (triggered.length === 0 && chainNotices.length === 0) {
        return state;
      }

      const brokenMachines = new Set(
        triggered
          .map((event) => event.targetMachineId)
          .filter((machineId): machineId is string => machineId !== undefined),
      );
      // Structure fire damages one deterministic structure per event.
      const burnedStructures = new Map<string, number>();
      for (const event of triggered) {
        if (event.eventId !== 'fire') continue;
        const candidates = state.structures;
        if (candidates.length === 0) continue;
        const target = candidates[clock.day % candidates.length];
        if (target === undefined) continue;
        burnedStructures.set(
          target.id,
          Math.min(100, (burnedStructures.get(target.id) ?? 0) + 25),
        );
      }
      return {
        ...state,
        ledger,
        ...(eventExpenseCents > 0
          ? {
              finance: {
                ...state.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            }
          : {}),
        events: [...state.events, ...triggered],
        machinery: {
          machines: state.machinery.machines.map((machine) =>
            brokenMachines.has(machine.machineId)
              ? { ...machine, condition: 0 }
              : machine,
          ),
        },
        structures: state.structures.map((structure) => {
          const damage = burnedStructures.get(structure.id) ?? 0;
          return damage > 0
            ? {
                ...structure,
                condition: Math.max(0, structure.condition - damage),
              }
            : structure;
        }),
        notices: [
          ...state.notices,
          ...triggered.map((event) => ({
            id: `NOTICE-${event.id}`,
            day: event.day,
            yearIndex: event.yearIndex,
            phase: event.phase,
            code: `EVENT_${event.eventId.toUpperCase()}`,
            message: `${event.name} event (${event.severity})`,
          })),
          ...chainNotices.map((notice) => ({
            id: notice.id,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: notice.code,
            message: notice.message,
          })),
        ],
      };
    },
  };
  return {
    name: 'events',
    run: (state, context) => {
      let next = system.run(state, context);
      const clock = context.completedClock;
      if (clock.phase !== 'night') return next;
      next = advanceLandEnterpriseNight(next, clock);
      const seed = typeof context.seed === 'string' ? context.seed : 'farmbench';
      const outageDay =
        1 +
        Math.floor(
          uniform(seed, 'events', clock.yearIndex, 'grid-outage-day', 0) * 365,
        );
      const rolls =
        uniform(seed, 'events', clock.yearIndex, 'grid-outage-roll', 0) <
        GRID_OUTAGE_ANNUAL_PROBABILITY;
      if (clock.day !== outageDay || !rolls) return next;
      const reported = reportGridOutage(next, GRID_OUTAGE_DAYS);
      if (!reported.ok) return next;
      return {
        ...reported.state,
        notices: [
          ...reported.state.notices,
          {
            id: uniqueNoticeId(
              `GRID_OUTAGE-${clock.yearIndex}-${clock.day}`,
              reported.state.notices,
            ),
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'GRID_OUTAGE_REPORTED',
            message:
              'Grid outage reported: buy_automation with a generator_auto_transfer asset and refuel_generator to keep irrigation running',
          },
        ],
      };
    },
  };
}

/** Objective, non-causal summary of recorded event facts. */
export interface EventSummary {
  readonly eventId: string;
  readonly name: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: EventState['phase'];
  readonly severity: EventState['severity'];
  readonly affectedSystems: readonly string[];
  readonly linkedEventId: string;
  readonly statement: string;
}

/** Summarizes recorded events without estimating causal impact or mistakes. */
export function summarizeRecordedEvents(
  events: readonly EventState[],
): readonly EventSummary[] {
  return events.map((event) => ({
    eventId: event.eventId,
    name: event.name,
    yearIndex: event.yearIndex,
    day: event.day,
    phase: event.phase,
    severity: event.severity,
    affectedSystems: event.affectedSystems,
    linkedEventId: event.id,
    statement: `${event.name} (${event.eventId}) was recorded on year ${event.yearIndex}, day ${event.day}, phase ${event.phase}; severity ${event.severity}; affected systems: ${event.affectedSystems.join(', ')}.`,
  }));
}

/** Shared summarize events constant used across events calculations. */
export const summarizeEvents = summarizeRecordedEvents;
/** Shared build event summary constant used across events calculations. */
export const buildEventSummary = summarizeRecordedEvents;
/** Shared build event summaries constant used across events calculations. */
export const buildEventSummaries = summarizeRecordedEvents;

/** Named event stage variant used across events. */
export type EventStage = 'watch' | 'warning' | 'onset' | 'active' | 'resolved';

/** Structured staged event exchanged between events callers. */
export interface StagedEvent {
  readonly eventId: string;
  readonly stage: EventStage;
  readonly severity: GameEvent['severity'];
  readonly affectedSystems: readonly string[];
  readonly fieldIds: readonly string[];
  readonly revealTick: number;
  readonly onsetTick: number;
}

/** Advances an event through watch/warning/onset/active by tick. */
export function stageForTick(
  revealTick: number,
  onsetTick: number,
  expiresAtTick: number,
  currentTick: number,
): EventStage {
  for (const [label, value] of [
    ['reveal tick', revealTick],
    ['onset tick', onsetTick],
    ['expiry tick', expiresAtTick],
    ['current tick', currentTick],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${label} must be a non-negative integer`);
    }
  }
  if (currentTick < revealTick) return 'watch';
  if (currentTick < onsetTick) return 'warning';
  if (currentTick === onsetTick) return 'onset';
  if (currentTick < expiresAtTick) return 'active';
  return 'resolved';
}

/**
 * Reveal rule: an event is observable only at or after its reveal tick, so
 * staged hazards stay hidden until the watch becomes a warning.
 */
export function isEventRevealed(
  staged: Pick<StagedEvent, 'revealTick'>,
  currentTick: number,
): boolean {
  if (!Number.isSafeInteger(currentTick) || currentTick < 0) {
    throw new RangeError('current tick must be a non-negative integer');
  }
  return currentTick >= staged.revealTick;
}

/** Restricts an event to its affected fields for per-field application. */
export function eventFields(
  staged: Pick<StagedEvent, 'fieldIds'>,
  farmFieldIds: readonly string[],
): readonly string[] {
  if (staged.fieldIds.length === 0) return [...farmFieldIds];
  const farm = new Set(farmFieldIds);
  return staged.fieldIds.filter((fieldId) => farm.has(fieldId));
}

/** Named event response variant used across events. */
export type EventResponse = 'none' | 'monitored' | 'mitigated' | 'ignored';

/** Response score in [0, 1] for the action taken against a staged event. */
export function scoreEventResponse(
  staged: Pick<StagedEvent, 'severity' | 'stage'>,
  response: EventResponse,
): number {
  const base =
    staged.severity === 'high' ? 1 : staged.severity === 'medium' ? 0.6 : 0.3;
  if (staged.stage === 'resolved' || staged.stage === 'watch') return base;
  switch (response) {
    case 'mitigated':
      return base;
    case 'monitored':
      return base * 0.6;
    case 'none':
      return staged.stage === 'warning' ? base * 0.4 : base * 0.2;
    case 'ignored':
      return 0;
  }
}

/** Compound-event co-occurrence factor for overlapping active hazards. */
export function compoundEventFactor(activeCount: number): number {
  if (!Number.isSafeInteger(activeCount) || activeCount < 0) {
    throw new RangeError('active count must be a non-negative integer');
  }
  if (activeCount <= 1) return 1;
  return Math.min(2, 1 + (activeCount - 1) * 0.25);
}
