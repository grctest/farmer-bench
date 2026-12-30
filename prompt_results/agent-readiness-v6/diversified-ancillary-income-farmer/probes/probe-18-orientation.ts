/**
 * Fixed-seed dispatcher probe: stage-1 orientation reads on seed 1.
 *
 * In-memory only; no ticks, no live model provider.
 * Run from the repository root:
 *   bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-orientation.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { availableToolsForState } from '../../../../src/farmbench/tools/registry.ts';

const run = await createRun({ seed: '1' });
const session = createSession({
  ...run,
  state: {
    ...run.state,
    clock: { ...run.state.clock, phase: 'evening', ticks: 2 },
  },
});
const state = session.run.state;
const show = (label: string, value: unknown) =>
  console.log(label, JSON.stringify(value));

show('OPENING', {
  day: state.clock.day,
  yearIndex: state.clock.yearIndex,
  phase: state.clock.phase,
  cashCents: state.finance.cashCents,
  operatingLineCents: state.finance.operatingLineCents,
  fields: state.fields.map((f) => ({
    id: f.id,
    acres: f.acres,
    cropStand: f.cropStand !== undefined,
    energyUse: f.energyUse !== undefined,
  })),
  herdHead: state.livestock.reduce((t, h) => t + h.head, 0),
  structures: state.structures.map((s) => s.id),
  machines: state.machinery.machines.map((m) => m.machineId),
  hasDiversified: state.extendedSystems?.diversified !== undefined,
  hasPower: state.extendedSystems?.power !== undefined,
});

const names = availableToolsForState(state, 'evening')
  .map((tool) => tool.name)
  .filter((name) =>
    /agritourism|energy|power_export|digester|digestate|ancillary|custom_offer|enterprise|non_crop|obligations|nav_breakdown|profit_levers|power_status/.test(
      name,
    ),
  );
show('AVAILABLE_TOOLS', names.sort());

const call = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

for (const [name, args] of [
  ['get_enterprise_status', {}],
  ['get_non_crop_insurance', {}],
  ['get_upcoming_obligations', {}],
  ['get_nav_breakdown', {}],
  ['get_power_status', {}],
  ['get_profit_levers', {}],
] as const) {
  const result = await call(name, args as Record<string, unknown>);
  const data = (result.data ?? {}) as Record<string, unknown>;
  show(`CALL ${name}`, {
    code: result.code,
    keys: Object.keys(data).sort(),
    ...(name === 'get_enterprise_status'
      ? {
          energyEconomics: data['energyEconomics'],
          digesterStatus: {
            requiredHead: (data['digesterStatus'] as Record<string, unknown>)[
              'requiredHead'
            ],
            herdHead: (data['digesterStatus'] as Record<string, unknown>)[
              'herdHead'
            ],
            gateMet: (data['digesterStatus'] as Record<string, unknown>)[
              'gateMet'
            ],
            enablingTool: (data['digesterStatus'] as Record<string, unknown>)[
              'enablingTool'
            ],
          },
          decommissionLiabilityCents: data['decommissionLiabilityCents'],
          offeringIds: Object.keys(
            (data['offerings'] ?? {}) as Record<string, unknown>,
          ),
        }
      : {}),
    ...(name === 'get_non_crop_insurance'
      ? { policyActive: data['policyActive'], policy: data['policy'] }
      : {}),
    ...(name === 'get_upcoming_obligations'
      ? { count: (data['items'] as unknown[] | undefined)?.length ?? null }
      : {}),
  });
}
