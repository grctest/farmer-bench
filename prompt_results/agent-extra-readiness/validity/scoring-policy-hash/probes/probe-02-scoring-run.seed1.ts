/**
 * Fixed-seed (seed 1) 365-day scoring probe for the scoring-policy-hash farmer.
 *
 * Stage 2: drive a full 365-day year through the public dispatcher, then score
 * it with the authoritative `scoreFarmRun` and confirm both NAV bases exist and
 * the policy-selected basis tracks the outcome.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/scoring-policy-hash/probes/probe-02-scoring-run.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  sessionState,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  SCORING_POLICY_HASH,
  SCORING_POLICY_VERSION,
  scoreFarmRun,
} from '../../../../../src/farmbench/engine/scoring.ts';

const seed = '1';
const run = await createRun({ seed });
const openingState = run.state;
const session = createSession(run);

let steps = 0;
let lastWake: unknown = null;
while (steps < 20) {
  const before = sessionState(session).clock;
  if (before.yearIndex >= 1) break;
  const result: any = await invokeTool(session, 'end_phase', {
    wake_in_days: 30,
    interrupt: 'none',
  });
  lastWake = { code: result.code, message: result.data?.message ?? null };
  steps += 1;
  const after = sessionState(session).clock;
  if (
    after.day === before.day &&
    after.phase === before.phase &&
    after.yearIndex === before.yearIndex
  ) {
    break;
  }
}

const terminalState = sessionState(session);
const score = scoreFarmRun(openingState, terminalState);
const openingBases = score.openingBases ?? score.opening;
const terminalBases = score.terminalBases ?? score.terminal;

const navBreakdown: any = await invokeTool(session, 'get_nav_breakdown', {});

const output = {
  seed,
  steps,
  lastWake,
  clock: terminalState.clock,
  policy: {
    version: SCORING_POLICY_VERSION,
    hash: SCORING_POLICY_HASH,
  },
  outcome: score.outcome,
  profitable: score.profitable,
  profitCents: score.profitCents,
  openingTotalCents: score.opening.total,
  terminalTotalCents: score.terminal.total,
  openingBases: {
    holding: score.openingBases?.holding.total ?? null,
    forced: score.openingBases?.forced.total ?? null,
  },
  terminalBases: {
    holding: score.terminalBases?.holding.total ?? null,
    forced: score.terminalBases?.forced.total ?? null,
  },
  policySelectedBasis: (() => {
    if (score.outcome === 'completed') {
      return {
        expected: 'holding',
        matches:
          score.terminal.total ===
          (score.terminalBases?.holding.total ?? NaN),
      };
    }
    return {
      expected: 'forced',
      matches:
        score.terminal.total ===
        (score.terminalBases?.forced.total ?? NaN),
    };
  })(),
  navTool: {
    code: navBreakdown.code,
    basis: navBreakdown.data?.basis ?? null,
    hasForcedSection: navBreakdown.data?.forced !== undefined,
    hasHoldingSection: navBreakdown.data?.holding !== undefined,
    hasScoringPolicy: JSON.stringify(navBreakdown.data ?? {}).includes(
      SCORING_POLICY_HASH,
    ),
    hasHaircuts:
      JSON.stringify(navBreakdown.data ?? {}).includes('0.85') ||
      JSON.stringify(navBreakdown.data ?? {}).includes('haircut'),
  },
  openingBasesPresent: score.openingBases !== undefined,
  terminalBasesPresent: score.terminalBases !== undefined,
  navReconciles:
    navBreakdown.data?.holding?.totalCents ===
    (score.terminalBases?.holding.total ?? null),
};

console.log(JSON.stringify(output, null, 2));
