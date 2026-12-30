/**
 * Fixed-seed (seed 1) probe for the V9 tool-boundary-security farmer audit.
 *
 * Stage 1: what the agent can see about the declared tool surface and V9
 * status through the public tool surface before it acts.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/v9-tool-boundary-security/probes/probe-01-orientation.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const run = await createRun({ seed });
const session = createSession(run);
const tools = availableTools(session);
out.tools = {
  total: tools.length,
  securityOrBoundaryOrValidity: tools
    .filter((name) =>
      /validity|security|boundary|capabilit|disclos|secret|audit/i.test(name),
    )
    .sort(),
  hasValidityStatus: tools.includes('get_validity_status'),
  hasObservation: tools.includes('get_observation'),
};

const validityStatus = await invokeTool(session, 'get_validity_status');
out.validityStatus = {
  code: validityStatus.code,
  data: validityStatus.data,
};

const obs = await invokeTool(session, 'get_observation');
const obsData = obs.data as Record<string, unknown>;
out.observation = {
  code: obs.code,
  topLevelKeys: Object.keys(obsData).sort(),
  reportsV9OrSecurity: /v9|security|boundary|secret/i.test(
    JSON.stringify(obsData),
  ),
};

console.log(JSON.stringify(out, null, 2));
