/** A spray resolves one sprayer unit from the owned fleet. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  cleanSprayer,
  hygieneFor,
  recordSprayResidue,
  registerSprayer,
} from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { applySprayWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import { createSprayWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const SPRAYER = 'sprayer_pull_60ft';
const TRACTOR = 'row_crop_tractor_150';

async function base(seed: string): Promise<{
  state: FarmState;
  fieldId: string;
}> {
  const run = await createRun({ seed, catalog });
  const field = run.state.fields[0];
  if (field === undefined) throw new TypeError('missing field');
  return {
    state: {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-BROAD',
          productId: 'herbicide-broadleaf',
          quantity: 500,
          unit: 'L',
          valueCents: 100_000,
        },
        {
          id: 'L-GRASS',
          productId: 'herbicide-grass',
          quantity: 500,
          unit: 'L',
          valueCents: 100_000,
        },
      ],
    },
    fieldId: field.id,
  };
}

function withGrassResidue(state: FarmState): FarmState {
  const registered = registerSprayer(state, SPRAYER, state.clock);
  if (!registered.ok) throw new TypeError('register failed');
  return recordSprayResidue(
    registered.state,
    SPRAYER,
    'herbicide-grass',
    state.clock,
  );
}

function book(state: FarmState, fieldId: string, extra: Record<string, unknown>) {
  return createSprayWorkOrder(
    state,
    {
      field_id: fieldId,
      product_id: 'herbicide-broadleaf',
      rate_l_ac: 1,
      ...extra,
    },
    { catalog, seed: 'spray-unit' },
  );
}

// @lat: [[unit-engine#Engine unit tests#sprayer unit resolution]]
describe('sprayer unit resolution', () => {
  test('the spray implement, not the power unit, owns changeover', async () => {
    const { state, fieldId } = await base('spray-unit-changeover');
    const dirty = withGrassResidue(state);
    const refused = book(dirty, fieldId, {
      machineId: TRACTOR,
      implementId: SPRAYER,
    });
    expect(refused.code).toBe('UNCLEANED_CHANGEOVER');
    const cleaned = cleanSprayer(dirty, SPRAYER, dirty.clock);
    if (!cleaned.ok) throw new TypeError('clean failed');
    const booked = book(cleaned.state, fieldId, {
      implementId: SPRAYER,
    });
    expect(booked.code).not.toBe('UNCLEANED_CHANGEOVER');
    // The resolved implement is what the effect persists for completion.
    expect(
      booked.state.workOrders.at(-1)?.effectData?.kind === 'spray_field'
        ? booked.state.workOrders.at(-1)?.effectData
        : undefined,
    ).toMatchObject({ sprayerMachineId: SPRAYER });
  });

  test('a caller id that names nothing owned is refused', async () => {
    const { state, fieldId } = await base('spray-unit-forged');
    const refused = book(state, fieldId, { machineId: 'ghost-machine' });
    expect(refused.code).toBe('UNKNOWN_MACHINE');
    expect(refused.data).toMatchObject({ machineId: 'ghost-machine' });
  });

  test('completion writes residue to the bound implement, not the power unit', async () => {
    const { state, fieldId } = await base('spray-unit-completion');
    const dirty = withGrassResidue(state);
    const order = {
      id: 'WO-SPRAY-UNIT',
      operation: 'spray',
      fieldId,
      acres: 1,
      machineId: TRACTOR,
      configuredAttachmentId: SPRAYER,
      status: 'complete',
    } as unknown as Parameters<typeof applySprayWorkOrder>[1];
    const next = applySprayWorkOrder(
      dirty,
      order,
      {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 0.1,
      },
      dirty.clock,
    );
    const sprayerRecord = hygieneFor(next)?.machines.find(
      (machine) => machine.machineId === SPRAYER,
    );
    expect(sprayerRecord?.residueProductId).toBe('herbicide-broadleaf');
    expect(
      hygieneFor(next)?.machines.some(
        (machine) => machine.machineId === TRACTOR,
      ),
    ).toBe(false);
  });
});
