/**
 * F16-03: insurance exposure is bounded by the acres the farm actually
 * carries, re-checked at enrollment, acreage filing and claim time.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { financeToolEntries } from '../../../src/farmbench/tools/registry/finance.ts';
import { insuranceToolEntries } from '../../../src/farmbench/tools/registry/insurance.ts';
import { preventedPlantingEncumbranceAcresForCrop } from '../../../src/farmbench/tools/registry/insurance.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-broiler]]
const catalog = await loadCatalogBundle();

function invoke(
  entries: typeof insuranceToolEntries | typeof financeToolEntries,
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing insurance tool ${name}`);
  return entry.tool.invoke(state, args, { catalog });
}

describe('F16-03 insurance acreage authority', () => {
  test('enrolling above real farm acreage is refused with the basis', () => {
    const state = buildStartingState(catalog);
    const farmAcres = state.fields.reduce((total, field) => total + field.acres, 0);
    expect(farmAcres).toBeGreaterThan(0);
    const refused = invoke(insuranceToolEntries, 'enroll_insurance', state, {
      policyId: 'POL-OVER',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [],
      insuredAcres: farmAcres + 100,
    });
    expect(refused.code).toBe('INVALID_ACRES');
    const data = refused.data as {
      insuredAcres: number;
      eligibleAcres: number;
      enablingTool: string;
    };
    expect(data.insuredAcres).toBe(farmAcres + 100);
    expect(data.eligibleAcres).toBe(farmAcres);
    expect(data.enablingTool).toBe('get_fields');
  });

  test('filing acreage above real farm acreage is refused', () => {
    const state = buildStartingState(catalog);
    const farmAcres = state.fields.reduce((total, field) => total + field.acres, 0);
    const refused = invoke(financeToolEntries, 'file_acreage_report', state, {
      crop: 'corn',
      filedAcres: farmAcres + 100,
    });
    expect(refused.code).toBe('INVALID_ACRES');
    expect((refused.data as { eligibleAcres: number }).eligibleAcres).toBe(
      farmAcres,
    );
  });

  test('a second same-crop policy is refused instead of double indemnity', () => {
    const state = buildStartingState(catalog);
    const farmAcres = state.fields.reduce((total, field) => total + field.acres, 0);
    const terms = {
      coverageLevel: 0.8,
      unitStructure: 'basic' as const,
      fields: [],
      insuredAcres: farmAcres,
    };
    const first = invoke(insuranceToolEntries, 'enroll_insurance', state, {
      policyId: 'POL-1',
      ...terms,
    });
    expect(first.code).toBe('OK');
    const second = invoke(insuranceToolEntries, 'enroll_insurance', first.state, {
      policyId: 'POL-2',
      ...terms,
    });
    expect(second.code).toBe('ALREADY_FILED');
    const data = second.data as {
      policyId: string;
      enablingArgs?: { action: string };
    };
    expect(data.policyId).toBe('POL-1');
    expect(data.enablingArgs?.action).toBe('cancel');
  });

  test('claimed prevented-planting acres cannot be planted again', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const encumbered: FarmState = {
      ...base,
      programsState: {
        applications: base.programsState?.applications ?? [],
        funds: {
          ...(base.programsState?.funds ?? {}),
          'pp_claimed:corn:0': 10,
        },
      },
    };
    expect(
      preventedPlantingEncumbranceAcresForCrop(encumbered, 'corn', 0),
    ).toBe(10);
    expect(
      preventedPlantingEncumbranceAcresForCrop(encumbered, 'soybean', 0),
    ).toBe(0);
    const refused = createPlantingWorkOrder(
      encumbered,
      { fieldId: field.id, cropId: 'corn' },
      { catalog },
    );
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect((refused.data as { encumberedAcres: number }).encumberedAcres).toBe(
      10,
    );
  });
});
