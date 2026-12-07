import {
  buildObservation,
  PHASE_WINDOWS,
  type ToolSession,
  terminalNavCents,
} from '../benchmark.ts';
import type {
  FinanceView,
  Phase,
  ProposalView,
  SessionView,
  ToolView,
  TurnContext,
} from '../protocol.ts';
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
  readonly pendingProposal?: ProposalView;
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
  return {
    turnId: input.turnId,
    session: input.sessionView,
    observation,
    alerts: asArray(record['alerts']),
    deadlines: asArray(record['deadlines']),
    fields: asArray(record['fields']),
    herds: asArray(record['herds']),
    workOrders: asArray(record['workOrders']),
    finance,
    tools,
    roundBudget: { used, left, max },
    ...(input.pendingProposal === undefined
      ? {}
      : { pendingProposal: input.pendingProposal }),
  };
}
