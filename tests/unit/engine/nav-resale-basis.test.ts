/** WP-M01: one resale/NAV basis for machinery, structures and routine service. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  applyStructureConditionWrite,
  machineMaintenanceCostCents,
  machineSaleQuoteCents,
  repairMachine,
  structureResaleValueAtCondition,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  computeNav,
  environmentalQualityBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import type { StructureState } from '../../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#nav-resale-basis]]
const catalog = await loadCatalogBundle();

/** Opening state with one machine replaced by the supplied record. */
function withMachine(
  state: FarmState,
  machineId: string,
  next: FarmState['machinery']['machines'][number],
): FarmState {
  return {
    ...state,
    machinery: {
      machines: state.machinery.machines.map((machine) =>
        machine.machineId === machineId ? next : machine,
      ),
    },
  };
}

describe('opening NAV never exceeds the same-day sale quote', () => {
  test('every opening machine is stamped at its appraisal quote', () => {
    const state = buildStartingState(catalog);
    for (const machine of state.machinery.machines) {
      const quote = machineSaleQuoteCents(machine, state.clock);
      expect(machine.resaleValueCents).toBeLessThanOrEqual(quote);
    }
    const combine = state.machinery.machines.find(
      (machine) => machine.equipmentId === 'combine_class7',
    );
    if (combine === undefined) throw new Error('missing combine');
    // The representative high-value opening asset carries exactly the quote
    // the `sell_machine` handler will pay: one basis, no anchor mark-up.
    expect(combine.resaleValueCents).toBe(
      machineSaleQuoteCents(combine, state.clock),
    );
  });

  test('opening structures value at their gross sale quote in NAV', () => {
    const state = buildStartingState(catalog);
    const nav = computeNav(state);
    const quality = environmentalQualityBreakdown(state);
    const structureQuotes = state.structures.reduce(
      (total, structure) => total + structureResaleValueAtCondition(structure),
      0,
    );
    // The structures bucket is the full-condition basis and the quality bucket
    // is exactly one condition write-down; together they are the sale quotes.
    const infrastructureAndManure =
      nav.structures + quality.structureConditionCents - structureQuotes;
    expect(
      nav.structures + quality.structureConditionCents,
    ).toBeGreaterThanOrEqual(structureQuotes);
    expect(infrastructureAndManure).toBeGreaterThanOrEqual(0);
  });
});

describe('routine service is priced from the condition-gain repair quote', () => {
  test('the posted cost covers the NAV every condition gain restores', () => {
    const state = buildStartingState(catalog);
    const machine = state.machinery.machines.find(
      (candidate) => candidate.equipmentId === 'combine_class7',
    );
    if (machine === undefined) throw new Error('missing combine');
    for (const condition of [5, 20, 40, 58, 75, 99]) {
      const worn = { ...machine, condition };
      const restored = repairMachine(worn, 100 - condition, 0).machine;
      const navGain = restored.resaleValueCents - worn.resaleValueCents;
      expect(navGain).toBeGreaterThan(0);
      expect(machineMaintenanceCostCents(worn)).toBeGreaterThanOrEqual(navGain);
    }
  });

  test('Night service posts the advertised quote and cannot mint NAV', () => {
    const opening = buildStartingState(catalog);
    const machine = opening.machinery.machines.find(
      (candidate) => candidate.equipmentId === 'chisel_plow_12ft',
    );
    if (machine === undefined) throw new Error('missing chisel plow');
    const worn = {
      ...machine,
      condition: 60,
      engineHours: 120,
      lastServiceEngineHours: 0,
      maintenanceScheduled: true,
    };
    const nightState: FarmState = {
      ...withMachine(opening, machine.machineId, worn),
      clock: { ...opening.clock, phase: 'night', ticks: 3 },
    };
    const repairsBefore = accountBalanceCents(nightState.ledger, 'repairs');
    const result = createMachinerySystem().run(nightState, {
      completedClock: { ...opening.clock, phase: 'evening', ticks: 2 },
      seed: 'nav-resale-service',
    });
    const serviced =
      result.machinery.machines.find(
        (candidate) => candidate.machineId === machine.machineId,
      ) ?? worn;
    const postedCost =
      accountBalanceCents(result.ledger, 'repairs') - repairsBefore;
    expect(postedCost).toBe(machineMaintenanceCostCents(worn));
    expect(postedCost).toBeGreaterThan(0);
    // Cold exposure may write the machine down after service, never up.
    expect(
      serviced.resaleValueCents - worn.resaleValueCents,
    ).toBeLessThanOrEqual(postedCost);
  });
});

describe('a damaged structure values below a sound one in both views', () => {
  test('NAV and the sale quote fall together with condition', () => {
    const state = buildStartingState(catalog);
    const sound = {
      id: 'wp_m01_barn',
      name: 'Barn',
      capacity: 1_000,
      capacityUnit: 'sq_ft',
      condition: 100,
      resaleValueCents: 1_000_000,
      fullResaleValueCents: 1_000_000,
    } satisfies StructureState & { fullResaleValueCents: number };
    const damaged = applyStructureConditionWrite(sound, 60);

    const netStructureNav = (extra?: typeof sound): number => {
      const withStructure: FarmState = {
        ...state,
        structures:
          extra === undefined ? state.structures : [...state.structures, extra],
      };
      return (
        computeNav(withStructure).structures +
        environmentalQualityBreakdown(withStructure).structureConditionCents
      );
    };
    const baseline = netStructureNav();
    const soundNet = netStructureNav(sound);
    const damagedNet = netStructureNav(damaged);

    expect(damagedNet).toBeLessThan(soundNet);
    expect(structureResaleValueAtCondition(damaged)).toBeLessThan(
      structureResaleValueAtCondition(sound),
    );
    // Each structure's NAV contribution is exactly its sale quote.
    expect(soundNet - baseline).toBe(structureResaleValueAtCondition(sound));
    expect(damagedNet - baseline).toBe(
      structureResaleValueAtCondition(damaged),
    );
  });
});
