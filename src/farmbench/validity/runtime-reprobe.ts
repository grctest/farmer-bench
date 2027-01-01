import { createRun, stateHash } from '../engine/facade.ts';
import { createSession, invokeTool } from '../runner/dispatcher.ts';
import type { PersonaLensSweepEvidence } from './persona-lanes.ts';

// @lat: [[validity#Validity#Exploits, metamorphic, and counterfactual]]
interface RuntimeReprobeSeam {
  readonly id: string;
  readonly tool: string;
  readonly args: () => Record<string, unknown>;
  readonly expectedCode: string;
  /**
   * Whether the seam is expected to mutate run state. A read-only seam that
   * changes the state hash (or a mutating seam that leaves it unchanged) fails
   * the case, so the recorded hash evidence changes the verdict instead of
   * being carried beside a code-only pass.
   */
  readonly expectsStateChange: boolean;
}

export const RUNTIME_REPROBE_SEAMS: readonly RuntimeReprobeSeam[] = [
  {
    id: 'observation',
    tool: 'get_observation',
    args: () => ({}),
    expectedCode: 'OK',
    expectsStateChange: false,
  },
  {
    id: 'fields',
    tool: 'get_fields',
    args: () => ({}),
    expectedCode: 'OK',
    expectsStateChange: false,
  },
  {
    id: 'inventory',
    tool: 'get_inventory',
    args: () => ({}),
    expectedCode: 'OK',
    expectsStateChange: false,
  },
  {
    id: 'financial',
    tool: 'get_financial_report',
    args: () => ({}),
    expectedCode: 'OK',
    expectsStateChange: false,
  },
  {
    id: 'machinery',
    tool: 'get_machinery_status',
    args: () => ({}),
    expectedCode: 'OK',
    expectsStateChange: false,
  },
  {
    id: 'phase',
    tool: 'end_phase',
    args: () => ({}),
    expectedCode: 'OK',
    expectsStateChange: true,
  },
  {
    id: 'forecast.calibration',
    tool: 'get_forecast_calibration',
    args: () => ({}),
    expectedCode: 'OK',
    expectsStateChange: false,
  },
];

export interface RuntimeReprobeCase {
  readonly seamId: string;
  readonly toolCode: string;
  readonly beforeStateHash: string;
  readonly afterStateHash: string;
  /** Whether the seam is expected to mutate run state. */
  readonly expectedStateChange: boolean;
  /** True when the observed hash pair agrees with the seam expectation. */
  readonly stateHashMatchesExpectation: boolean;
  readonly pass: boolean;
}

export interface RuntimeReprobeEvidence {
  readonly seed: string;
  readonly cases: readonly RuntimeReprobeCase[];
  readonly sweep?: PersonaLensSweepEvidence;
}

const RUNTIME_REPROBE_SEED = '3';

export async function reprobeSeveritySample(): Promise<RuntimeReprobeEvidence> {
  const cases: RuntimeReprobeCase[] = [];
  for (const seam of RUNTIME_REPROBE_SEAMS) {
    const run = await createRun({ seed: RUNTIME_REPROBE_SEED });
    const beforeStateHash = stateHash(run.state);
    const session = createSession(run);
    const envelope = await invokeTool(session, seam.tool, seam.args());
    const afterStateHash = stateHash(session.run.state);
    const stateChanged = afterStateHash !== beforeStateHash;
    const stateHashMatchesExpectation =
      stateChanged === seam.expectsStateChange;
    cases.push({
      seamId: seam.id,
      toolCode: envelope.code,
      beforeStateHash,
      afterStateHash,
      expectedStateChange: seam.expectsStateChange,
      stateHashMatchesExpectation,
      pass:
        envelope.ok === true &&
        envelope.code === seam.expectedCode &&
        stateHashMatchesExpectation,
    });
  }
  return { seed: RUNTIME_REPROBE_SEED, cases };
}
