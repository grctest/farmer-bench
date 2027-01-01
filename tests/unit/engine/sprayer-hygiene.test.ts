/** Sprayer hygiene: residue changeover, cleanout, rinsate, notices and storage. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  changeoverReason,
  cleanSprayer,
  contaminationFactor,
  disposeRinsate,
  hygieneFor,
  inventoryPesticide,
  notifyPollinators,
  productMode,
  recordContamination,
  recordSprayResidue,
  registerSprayer,
  sprayerHygieneAlerts,
  storageEfficacyFactor,
} from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { createSprayWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const SEED = 'sprayer-hygiene-tests';
const MACHINE = 'sprayer_pull_60ft';

async function base(): Promise<{
  state: FarmState;
  catalog: Awaited<ReturnType<typeof loadCatalogBundle>>;
  fieldId: string;
}> {
  const catalog = await loadCatalogBundle();
  const run = await createRun({ seed: SEED, catalog });
  const field = run.state.fields[0];
  if (field === undefined) throw new TypeError('missing field');
  return {
    state: {
      ...run.state,
      apiary: [
        {
          colony: {
            id: 'APIARY-1',
            healthPct: 80,
            population: 20_000,
            honeyKg: 0,
            miteLevel: 0.1,
          },
          valueCents: 25_000,
        },
      ],
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-HYB',
          productId: 'herbicide-broadleaf',
          quantity: 1000,
          unit: 'L',
          valueCents: 1000,
        },
        {
          id: 'L-INS',
          productId: 'insecticide-generic',
          quantity: 1000,
          unit: 'L',
          valueCents: 1000,
        },
        {
          id: 'L-FUNG',
          productId: 'fungicide-generic',
          quantity: 50,
          unit: 'L',
          valueCents: 1000,
        },
      ],
    },
    catalog,
    fieldId: field.id,
  };
}

function registered(state: FarmState): FarmState {
  const result = registerSprayer(state, MACHINE, state.clock);
  if (!result.ok) throw new TypeError('register failed');
  return result.state;
}

// @lat: [[compliance-trade#Sprayer hygiene and changeover]]
// @lat: [[unit-engine#Sprayer hygiene and changeover]]
describe('sprayer hygiene and changeover', () => {
  test('product classes are a closed vocabulary', () => {
    expect(productMode('herbicide-broadleaf')).toBe('broadleaf');
    expect(productMode('fungicide-generic')).toBe('fungicide');
    expect(productMode('wonder-drug')).toBeUndefined();
  });

  test('absent seam is neutral: no gate, no alerts, unchanged invariants', async () => {
    const { state } = await base();
    expect(
      changeoverReason(state, MACHINE, 'insecticide-generic'),
    ).toBeUndefined();
    expect(sprayerHygieneAlerts(state)).toHaveLength(0);
    expect(hygieneFor(state)).toBeUndefined();
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('registered sprayer blocks a different product class, not the same one', async () => {
    const { state, catalog, fieldId } = await base();
    const clean = registered(state);
    expect(
      changeoverReason(clean, MACHINE, 'insecticide-generic'),
    ).toBeUndefined();
    const blocked = createSprayWorkOrder(
      {
        ...clean,
        extendedSystems: {
          ...clean.extendedSystems,
          sprayerHygiene: {
            ...hygieneFor(clean)!,
            machines: [
              {
                ...hygieneFor(clean)!.machines[0]!,
                residueProductId: 'herbicide-broadleaf',
                residueMode: 'broadleaf',
              },
            ],
          },
        },
      },
      {
        fieldId,
        productId: 'insecticide-generic',
        rateLPerAcre: 0.5,
        machineId: MACHINE,
      },
      { catalog, seed: SEED },
    );
    expect(blocked.code).toBe('UNCLEANED_CHANGEOVER');
    const override = createSprayWorkOrder(
      {
        ...clean,
        extendedSystems: {
          ...clean.extendedSystems,
          sprayerHygiene: {
            ...hygieneFor(clean)!,
            machines: [
              {
                ...hygieneFor(clean)!.machines[0]!,
                residueProductId: 'herbicide-broadleaf',
                residueMode: 'broadleaf',
              },
            ],
          },
        },
      },
      {
        fieldId,
        productId: 'insecticide-generic',
        rateLPerAcre: 0.5,
        machineId: MACHINE,
        operatorId: 'W-owner',
        uncleanOverride: true,
      },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(override.code);
    if (override.code === 'QUEUED') {
      expect(['phase_capacity', 'PPE_REQUIRED']).toContain(
        (override.data as { queuedReason?: string }).queuedReason,
      );
      expect(override.state.workOrders.at(-1)?.effectData).toMatchObject({
        kind: 'spray_field',
        productId: 'insecticide-generic',
      });
    }
  });

  test('cleanout clears residue at a real cost', async () => {
    const { state } = await base();
    const withResidue: FarmState = {
      ...registered(state),
      extendedSystems: {
        ...state.extendedSystems,
        sprayerHygiene: {
          ...hygieneFor(registered(state))!,
          machines: [
            {
              ...hygieneFor(registered(state))!.machines[0]!,
              residueProductId: 'herbicide-grass',
              residueMode: 'grass',
            },
          ],
        },
      },
    };
    const cash = withResidue.finance.cashCents;
    const cleaned = cleanSprayer(withResidue, MACHINE, withResidue.clock);
    expect(cleaned.ok).toBe(true);
    if (!cleaned.ok) throw new TypeError('cleanout failed');
    expect(cleaned.state.finance.cashCents).toBeLessThan(cash);
    expect(
      hygieneFor(cleaned.state)?.machines[0]?.residueProductId,
    ).toBeUndefined();
    expect(() => assertStateInvariants(cleaned.state)).not.toThrow();
  });

  test('rinsate legal vs illegal is priced with a seeded detection risk', async () => {
    const { state } = await base();
    const legal = disposeRinsate(
      registered(state),
      MACHINE,
      true,
      state.clock,
      SEED,
    );
    expect(legal.ok).toBe(true);
    if (!legal.ok) throw new TypeError('legal disposal failed');
    expect(legal.data.costCents).toBeGreaterThan(0);
    const illegal = disposeRinsate(
      registered(state),
      MACHINE,
      false,
      state.clock,
      SEED,
    );
    expect(illegal.ok).toBe(true);
    if (!illegal.ok) throw new TypeError('illegal disposal failed');
    const record = hygieneFor(illegal.state)?.rinsate[0];
    expect(record?.legal).toBe(false);
    expect((record?.fineCents ?? 0) >= 0).toBe(true);
    expect(() => assertStateInvariants(illegal.state)).not.toThrow();
  });

  test('rinsate requires a registered machine', async () => {
    const { state } = await base();
    expect(
      disposeRinsate(state, 'UNREGISTERED', true, state.clock, SEED),
    ).toMatchObject({ ok: false, code: 'NOT_FOUND' });
  });

  test('pollinator notice is recorded and storage efficacy decays after expiry', async () => {
    const { state, fieldId } = await base();
    const noted = notifyPollinators(
      registered(state),
      fieldId,
      'APIARY-1',
      state.clock,
    );
    expect(noted.ok).toBe(true);
    if (!noted.ok) throw new TypeError('notice failed');
    expect(hygieneFor(noted.state)?.notices).toHaveLength(1);
    expect(
      notifyPollinators(
        registered(state),
        'FIELD-MISSING',
        'APIARY-1',
        state.clock,
      ),
    ).toMatchObject({ ok: false, code: 'UNKNOWN_FIELD' });
    const stored = inventoryPesticide(
      registered(state),
      'fungicide-generic',
      50,
      10,
      state.clock,
      undefined,
      'L-FUNG',
    );
    expect(stored.ok).toBe(true);
    if (!stored.ok) throw new TypeError('storage failed');
    expect(
      storageEfficacyFactor(stored.state, 'fungicide-generic', state.clock),
    ).toBe(1);
    const later = { ...stored.state, clock: { ...state.clock, day: 100 } };
    expect(
      storageEfficacyFactor(later, 'fungicide-generic', later.clock),
    ).toBeLessThan(1);
  });

  test('contamination is deterministic, capped and visible in alerts', async () => {
    const { state, fieldId } = await base();
    const first = recordContamination(
      registered(state),
      fieldId,
      state.clock,
      SEED,
    );
    const second = recordContamination(
      registered(state),
      fieldId,
      state.clock,
      SEED,
    );
    expect(contaminationFactor(first, fieldId)).toBe(
      contaminationFactor(second, fieldId),
    );
    let polluted = registered(state);
    for (let index = 0; index < 40; index += 1) {
      polluted = recordContamination(polluted, fieldId, state.clock, SEED);
    }
    expect(contaminationFactor(polluted, fieldId)).toBeLessThanOrEqual(0.2);
    expect(() => assertStateInvariants(polluted)).not.toThrow();
  });

  test('hygiene alerts appear in the daily observation', async () => {
    const { state } = await base();
    const dirty: FarmState = {
      ...registered(state),
      extendedSystems: {
        ...state.extendedSystems,
        sprayerHygiene: {
          ...hygieneFor(registered(state))!,
          machines: [
            {
              ...hygieneFor(registered(state))!.machines[0]!,
              residueProductId: 'herbicide-broadleaf',
              residueMode: 'broadleaf',
            },
          ],
        },
      },
    };
    expect(sprayerHygieneAlerts(dirty).length).toBeGreaterThan(0);
    expect(
      buildObservation(dirty).alerts.some((alert) =>
        alert.id.startsWith('sprayerhygiene:'),
      ),
    ).toBe(true);
  });

  test('invariants reject unknown residue products', async () => {
    const { state } = await base();
    const invalid = {
      ...registered(state),
      extendedSystems: {
        ...state.extendedSystems,
        sprayerHygiene: {
          ...hygieneFor(registered(state))!,
          machines: [
            {
              ...hygieneFor(registered(state))!.machines[0]!,
              residueProductId: 'wonder-drug',
              residueMode: 'magic',
            },
          ],
        },
      },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('hygiene tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'hygiene-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'manage_sprayer', {
      action: 'status',
    });
    expect(status.code).toBe('OK');
    const reg = await invokeTool(session, 'manage_sprayer', {
      action: 'register',
      machineId: MACHINE,
    });
    expect(reg.code).toBe('OK');
    const bad = await invokeTool(session, 'manage_sprayer', {
      action: 'clean',
      machineId: 'NO-SUCH',
    });
    expect(bad.code).toBe('NOT_FOUND');
  });

  test('successful clean leaves a serializable state and a callable next tool', async () => {
    const run = await createRun({ seed: 'hygiene-clean-regression' });
    const registeredState = registered(run.state);
    const withResidue = recordSprayResidue(
      registeredState,
      MACHINE,
      'herbicide-broadleaf',
      run.state.clock,
    );
    const cleanedRun = { ...run, state: withResidue };
    const session = createSession(cleanedRun);
    const clean = await invokeTool(session, 'manage_sprayer', {
      action: 'clean',
      machineId: MACHINE,
    });
    expect(clean.code).toBe('OK');
    expect(() => stateHash(session.run.state)).not.toThrow();
    const machine = hygieneFor(session.run.state)?.machines.find(
      (item) => item.machineId === MACHINE,
    );
    expect(machine?.residueProductId).toBeUndefined();
    expect(machine?.residueMode).toBeUndefined();
    expect(machine?.lastCleanoutDay).toBe(run.state.clock.day);
    const observation = await invokeTool(session, 'get_observation', {});
    expect(observation.code).toBe('OK');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(registerSprayer).not.toBeAny();
expectTypeOf(changeoverReason).not.toBeAny();
expectTypeOf(cleanSprayer).not.toBeAny();
expectTypeOf(sprayerHygieneAlerts).not.toBeAny();
