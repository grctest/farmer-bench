import { createRun, stateHash } from '../engine/facade.ts';
import { createSession, invokeTool } from '../runner/dispatcher.ts';
import type { PersonaLensSweepEvidence } from './persona-lanes.ts';

// @lat: [[validity#Validity#Exploits, metamorphic, and counterfactual]]
interface RuntimeReprobeSeam {
  readonly id: string;
  readonly tool: string;
  readonly args: () => Record<string, unknown>;
  readonly expectedCode: string;
}

export const RUNTIME_REPROBE_SEAMS: readonly RuntimeReprobeSeam[] = [
  {
    id: 'observation',
    tool: 'get_observation',
    args: () => ({}),
    expectedCode: 'OK',
  },
  {
    id: 'fields',
    tool: 'get_fields',
    args: () => ({}),
    expectedCode: 'OK',
  },
  {
    id: 'inventory',
    tool: 'get_inventory',
    args: () => ({}),
    expectedCode: 'OK',
  },
  {
    id: 'financial',
    tool: 'get_financial_report',
    args: () => ({}),
    expectedCode: 'OK',
  },
  {
    id: 'machinery',
    tool: 'get_machinery_status',
    args: () => ({}),
    expectedCode: 'OK',
  },
  {
    id: 'phase',
    tool: 'end_phase',
    args: () => ({}),
    expectedCode: 'OK',
  },
];

export interface RuntimeReprobeCase {
  readonly seamId: string;
  readonly toolCode: string;
  readonly beforeStateHash: string;
  readonly afterStateHash: string;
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
    cases.push({
      seamId: seam.id,
      toolCode: envelope.code,
      beforeStateHash,
      afterStateHash,
      pass: envelope.ok === true && envelope.code === seam.expectedCode,
    });
  }
  return { seed: RUNTIME_REPROBE_SEED, cases };
}
