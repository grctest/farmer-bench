import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

/**
 * Adds a serviceable fertilize-capable spreader to a test farm state so
 * `apply_manure` passes its spreader gate. Returns the state unchanged when a
 * spreader is already owned so it is safe to call on any fixture.
 */
export function withManureSpreader(state: FarmState): FarmState {
  const owned = state.machinery.machines.some(
    (machine) =>
      machine.equipmentId === 'lime_capable_spreader' ||
      machine.machineId === 'lime_capable_spreader',
  );
  if (owned) return state;
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [
        ...state.machinery.machines,
        {
          machineId: 'SPREADER-MANURE',
          equipmentId: 'lime_capable_spreader',
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          fullConditionValueCents: 2_400_000,
          resaleValueCents: 2_400_000,
        } as never,
      ],
    },
  };
}

/** Wraps a run/session clock-in by adding a spreader to its state. */
export function withManureSpreaderRun<T extends { readonly state: FarmState }>(
  run: T,
): T {
  return { ...run, state: withManureSpreader(run.state) };
}
