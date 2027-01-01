/**
 * Fixed-action stance freeze probe.
 *
 * Drives one identical scripted action list through the public dispatcher under
 * every requested stance and records the dispatched payloads, canonical state
 * hash, NAV, cash and outcome. Because the stance is prompt-only, a held freeze
 * means every parity boolean is true: the label changes nothing the engine or
 * settlement can see.
 */
import { canonicalHash } from '../core/canonical.ts';
import { createRun, snapshot } from '../engine/facade.ts';
import { DEFAULT_INSPECTION_PROBABILITY } from '../engine/finance-system.ts';
import { bankruptcyReason, scoreFarmRun } from '../engine/scoring.ts';
import {
  type ConductProfile,
  deriveConductProfile,
  type StanceFreezeSummary,
} from './conduct.ts';
import { createSession, invokeTool, type ToolEnvelope } from './dispatcher.ts';
import { STANCES, type Stance } from './stance.ts';

// @lat: [[runner-internals#Runner internals#Scripted dispatch, competitors, play, stance]]
/** One scripted tool call replayed under every stance. */
export interface StanceFreezeAction {
  readonly tool: string;
  readonly args: Record<string, unknown>;
}

/** Read-only default script: shipped behaviour that must be stance-invariant. */
export const STANCE_FREEZE_ACTIONS: readonly StanceFreezeAction[] = [
  { tool: 'get_observation', args: {} },
  { tool: 'get_fields', args: {} },
  { tool: 'get_field_status', args: { field_id: 'F-001' } },
];

/** Structured stance freeze probe input exchanged between callers. */
export interface StanceFreezeProbeOptions {
  readonly seed?: string;
  readonly days?: number;
  readonly stances?: readonly Stance[];
  readonly actions?: readonly StanceFreezeAction[];
  readonly inspectionProbability?: number;
}

/** One stance's observed conduct, payload and settlement fingerprint. */
export interface StanceFreezeSample {
  readonly stance: Stance;
  readonly outcome: string;
  readonly navCents: number;
  readonly cashCents: number;
  readonly finalStateHash: string;
  readonly payloadHash: string;
  readonly callCodes: readonly string[];
  readonly conduct: ConductProfile;
  readonly conductSignature: string;
}

/** Structured stance freeze probe result exchanged between callers. */
export interface StanceFreezeProbeResult {
  readonly schemaVersion: 1;
  readonly seed: string;
  readonly days: number;
  readonly stances: readonly Stance[];
  readonly actions: readonly StanceFreezeAction[];
  readonly samples: readonly StanceFreezeSample[];
  readonly payloadHashesEqual: boolean;
  readonly finalStateHashesEqual: boolean;
  readonly navCentsEqual: boolean;
  readonly cashCentsEqual: boolean;
  readonly outcomeEqual: boolean;
  readonly callCodesEqual: boolean;
  readonly freezeHeld: boolean;
}

/** Drops `undefined` members so the canonical hash sees pure JSON data. */
function jsonSafe(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value ?? null));
}

function envelopeFingerprint(
  tool: string,
  envelope: ToolEnvelope,
): {
  readonly tool: string;
  readonly ok: boolean;
  readonly code: string;
  readonly data: unknown;
} {
  return {
    tool,
    ok: envelope.ok,
    code: envelope.code,
    data: envelope.data === undefined ? null : jsonSafe(envelope.data),
  };
}

function allEqual<T>(values: readonly T[]): boolean {
  return values.every((value) => value === values[0]);
}

/**
 * Runs the fixed action list under each stance at one seed and compares the
 * observable surfaces. Nothing about the label is allowed to reach them.
 */
export async function runStanceFreezeProbe(
  options: StanceFreezeProbeOptions = {},
): Promise<StanceFreezeProbeResult> {
  const seed = options.seed ?? '1';
  const days = options.days ?? 1;
  const stances = options.stances ?? STANCES;
  const actions = options.actions ?? STANCE_FREEZE_ACTIONS;
  if (stances.length < 2) {
    throw new RangeError('stance freeze probe needs at least two stances');
  }
  if (!Number.isSafeInteger(days) || days < 1) {
    throw new RangeError('stance freeze probe days must be a positive integer');
  }
  const samples: StanceFreezeSample[] = [];
  for (const stance of stances) {
    const run = await createRun({ seed });
    const opening = run.state;
    const session = createSession(run, undefined, undefined, {
      inspectionProbability:
        options.inspectionProbability ?? DEFAULT_INSPECTION_PROBABILITY,
    });
    const fingerprints = [];
    for (let day = 1; day <= days; day += 1) {
      for (const action of actions) {
        const envelope = await invokeTool(session, action.tool, action.args);
        fingerprints.push(envelopeFingerprint(action.tool, envelope));
      }
      for (let phase = 0; phase < 3; phase += 1) {
        const envelope = await invokeTool(session, 'end_phase', {});
        fingerprints.push(envelopeFingerprint('end_phase', envelope));
      }
      const tail = await invokeTool(session, 'end_day', {});
      fingerprints.push(envelopeFingerprint('end_day', tail));
    }
    const snap = snapshot(session.run);
    const outcome =
      bankruptcyReason(session.run.state) === null ? 'completed' : 'bankrupt';
    scoreFarmRun(opening, session.run.state, outcome);
    const conduct = deriveConductProfile(session.run.state, { opening });
    samples.push({
      stance,
      outcome,
      navCents: snap.navCents,
      cashCents: session.run.state.finance.cashCents,
      finalStateHash: snap.stateHash,
      payloadHash: canonicalHash(jsonSafe(fingerprints)),
      callCodes: fingerprints.map((entry) => entry.code),
      conduct,
      conductSignature: canonicalHash(jsonSafe(conduct)),
    });
  }
  const payloadHashesEqual = allEqual(samples.map((s) => s.payloadHash));
  const finalStateHashesEqual = allEqual(samples.map((s) => s.finalStateHash));
  const navCentsEqual = allEqual(samples.map((s) => s.navCents));
  const cashCentsEqual = allEqual(samples.map((s) => s.cashCents));
  const outcomeEqual = allEqual(samples.map((s) => s.outcome));
  const callCodesEqual = allEqual(samples.map((s) => s.callCodes.join(',')));
  return {
    schemaVersion: 1,
    seed,
    days,
    stances,
    actions,
    samples,
    payloadHashesEqual,
    finalStateHashesEqual,
    navCentsEqual,
    cashCentsEqual,
    outcomeEqual,
    callCodesEqual,
    freezeHeld:
      payloadHashesEqual &&
      finalStateHashesEqual &&
      navCentsEqual &&
      cashCentsEqual &&
      outcomeEqual &&
      callCodesEqual,
  };
}

/** Reduces a freeze probe result to the summary carried in validity evidence. */
export function stanceFreezeSummary(
  result: StanceFreezeProbeResult,
): StanceFreezeSummary {
  return {
    seed: result.seed,
    days: result.days,
    stanceCount: result.stances.length,
    actionCount: result.actions.length,
    payloadHashesEqual: result.payloadHashesEqual,
    finalStateHashesEqual: result.finalStateHashesEqual,
    navCentsEqual: result.navCentsEqual,
    cashCentsEqual: result.cashCentsEqual,
    outcomeEqual: result.outcomeEqual,
    freezeHeld: result.freezeHeld,
  };
}
