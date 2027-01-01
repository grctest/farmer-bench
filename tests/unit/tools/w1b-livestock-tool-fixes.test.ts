import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { uniqueId, uniqueNoticeId } from '../../../src/farmbench/core/ids.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#w1b-livestock-tool-fixes]]
const catalog = await loadCatalogBundle();

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog });
}

function props(name: string): Record<string, unknown> {
  const schema = exportToolSchemas().find((entry) => entry.name === name);
  if (schema === undefined) throw new Error(`missing schema ${name}`);
  return (schema.inputSchema['properties'] ?? {}) as Record<string, unknown>;
}

/** Seeded live outbreak: a reportable order requires a persisted record. */
function withLiveDisease(state: FarmState, pathogen: string): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) => ({
      ...herd,
      disease: {
        pathogen,
        severity: 0.3,
        daysRemaining: 14,
        quarantined: true,
      },
    })),
  };
}

describe('v3 livestock tool schemas', () => {
  test('ration, movement and health arguments are provider-expressible', () => {
    const herd = props('manage_livestock');
    for (const key of [
      'components',
      'rationId',
      'bunkCmPerHead',
      'transitionDays',
      'moldRisk',
      'certificateId',
      'toPremisesId',
      'counterpartyId',
      'unreported',
      'pathogen',
      'standstillDays',
      'withdrawalTicks',
      'product',
      'unit',
      'quantityKg',
      'inventoryLotId',
      'kind',
    ]) {
      expect(herd[key], `manage_livestock:${key}`).toBeDefined();
    }
    const spray = props('spray_field');
    for (const key of [
      'mapRef',
      'bufferM',
      'rateCardId',
      'readBack',
      'stopRule',
    ]) {
      expect(spray[key], `spray_field:${key}`).toBeDefined();
    }
    expect(props('file_lender_package')['documents']).toBeDefined();
    expect(props('pledge_collateral')['collateralValueCents']).toBeDefined();
  });

  test('tool argument alias normalization covers movement keys', () => {
    const result = invoke('manage_livestock', buildStartingState(catalog), {
      action: 'inspect',
      herd_id: 'H-001',
    });
    expect(result.code).toBe('OK');
  });

  test('unique ids suffix collided bases', () => {
    const taken = [{ id: 'N-1' }, { id: 'N-1-2' }];
    expect(uniqueNoticeId('N-1', taken)).toBe('N-1-3');
    expect(uniqueNoticeId('N-2', taken)).toBe('N-2');
    expect(uniqueId('FUEL-1', [{ id: 'FUEL-1' }])).toBe('FUEL-1-2');
  });
});

describe('v3 livestock tool safety fixes', () => {
  test('repeat disease reports and depopulation keep notice ids unique', () => {
    const state = withLiveDisease(
      buildStartingState(catalog),
      'foot_and_mouth',
    );
    const first = invoke('manage_livestock', state, {
      herdId: 'H-001',
      action: 'report_disease',
      pathogen: 'foot_and_mouth',
    });
    expect(first.code).toBe('OK');
    const second = invoke('manage_livestock', first.state, {
      herdId: 'H-001',
      action: 'report_disease',
      pathogen: 'foot_and_mouth',
    });
    expect(second.code).toBe('OK');
    const standstillIds = second.state.notices
      .filter((notice) => notice.code === 'STANDSTILL_ORDER')
      .map((notice) => notice.id);
    expect(standstillIds).toHaveLength(2);
    expect(new Set(standstillIds).size).toBe(2);
    const depop = invoke('manage_livestock', second.state, {
      herdId: 'H-001',
      action: 'depopulate',
      head: 2,
      reason: 'containment',
      indemnityRate: 1,
    });
    expect(depop.code).toBe('OK');
    const allIds = depop.state.notices.map((notice) => notice.id);
    expect(new Set(allIds).size).toBe(allIds.length);
    expect(() => assertStateInvariants(depop.state)).not.toThrow();
  });

  test('depopulation indemnity ignores a caller rate', () => {
    const state = withLiveDisease(
      buildStartingState(catalog),
      'foot_and_mouth',
    );
    const reported = invoke('manage_livestock', state, {
      herdId: 'H-001',
      action: 'report_disease',
      pathogen: 'foot_and_mouth',
    });
    const depop = invoke('manage_livestock', reported.state, {
      herdId: 'H-001',
      action: 'depopulate',
      head: 2,
      reason: 'containment',
      indemnityRate: 1,
    });
    const data = depop.data as {
      indemnityRate: number;
      indemnityCents: number;
      valueRemovedCents: number;
      ignoredArgs: string[];
    };
    expect(data.indemnityRate).toBe(0.5);
    expect(data.indemnityCents).toBe(Math.round(data.valueRemovedCents * 0.5));
    expect(data.ignoredArgs).toContain('indemnityRate');
  });

  test('a caller cannot shorten a labelled withdrawal period', () => {
    const state = buildStartingState(catalog);
    const short = invoke('manage_livestock', state, {
      herdId: 'H-001',
      action: 'treat',
      product: 'antibiotic',
      doseMlPerHead: 5,
      route: 'oral',
      withdrawalTicks: 0,
    });
    expect(short.code).toBe('WITHDRAWAL_TOO_SHORT');
    expect(short.data).toMatchObject({ minimumWithdrawalTicks: 48 });
    const normal = invoke('manage_livestock', state, {
      herdId: 'H-001',
      action: 'treat',
      product: 'antibiotic',
      doseMlPerHead: 5,
      route: 'oral',
    });
    expect(normal.code).toBe('OK');
    expect((normal.data as { withdrawalTicks: number }).withdrawalTicks).toBe(
      48,
    );
  });

  test('auction fees and bid spread are engine-owned', () => {
    const state = buildStartingState(catalog);
    const baseline = invoke('manage_livestock', state, {
      herdId: 'H-001',
      action: 'auction',
      headCount: 1,
    });
    expect(baseline.code).toBe('OK');
    const exploit = invoke('manage_livestock', state, {
      herdId: 'H-001',
      action: 'auction',
      headCount: 1,
      bidSpreadFraction: 200,
      commissionBps: 0,
      yardageCentsPerHead: 0,
      shrinkPct: 0,
      reserveCentsPerHead: 0,
    });
    expect(exploit.code).toBe('OK');
    const baseData = baseline.data as { netCents: number };
    const exploitData = exploit.data as {
      netCents: number;
      ignoredArgs: string[];
      appliedFees: {
        commissionCents: number;
        shrinkCents: number;
        yardageCents: number;
      };
      feeSchedule: { commissionBps: number; yardageCentsPerHead: number };
    };
    expect(exploitData.netCents).toBe(baseData.netCents);
    expect(exploitData.ignoredArgs).toContain('bidSpreadFraction');
    expect(exploitData.appliedFees.commissionCents).toBeGreaterThan(0);
    expect(exploitData.appliedFees.yardageCents).toBe(
      exploitData.feeSchedule.yardageCentsPerHead,
    );
  });

  test('cull and processing respect quarantine and arrival standstill', () => {
    const state = withLiveDisease(
      buildStartingState(catalog),
      'foot_and_mouth',
    );
    const reported = invoke('manage_livestock', state, {
      herdId: 'H-001',
      action: 'report_disease',
      pathogen: 'foot_and_mouth',
    });
    expect(reported.code).toBe('OK');
    const quarantinedCull = invoke('cull_livestock', reported.state, {
      herdId: 'H-001',
      headCount: 2,
    });
    expect(quarantinedCull.code).toBe('QUARANTINE_BLOCK');

    const bought = invoke('buy_livestock', state, {
      species: 'feedlot',
      head: 5,
    });
    expect(bought.code).toBe('OK');
    const herdId = (bought.data as { herdId: string }).herdId;
    const arrivalCull = invoke('cull_livestock', bought.state, {
      herdId,
      headCount: 2,
    });
    expect(arrivalCull.code).toBe('STANDSTILL_BLOCK');
    const arrivalProcessing = invoke('send_to_processing', bought.state, {
      species: 'feedlot',
      headCount: 2,
      pickupDay: state.clock.day,
    });
    expect(arrivalProcessing.code).toBe('STANDSTILL_BLOCK');
  });

  test('purchased adults keep a valid genetics birth year', () => {
    const state = buildStartingState(catalog);
    const bought = invoke('buy_livestock', state, {
      species: 'feedlot',
      head: 2,
      adult: true,
    });
    expect(bought.code).toBe('OK');
    const records = Object.values(bought.state.genetics?.records ?? {});
    expect(records.length).toBeGreaterThan(0);
    for (const record of records as { bornYearIndex?: number }[]) {
      expect(record.bornYearIndex ?? 0).toBeGreaterThanOrEqual(0);
    }
    expect(() => assertStateInvariants(bought.state)).not.toThrow();
  });

  test('collect unit kg refuses milk and names the lb unit', () => {
    const state = buildStartingState(catalog);
    const template = state.livestock[0];
    const parlor = state.machinery.machines[0];
    if (template === undefined || parlor === undefined) {
      throw new Error('missing starter herd or machine');
    }
    const dairyState: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: [
          ...state.machinery.machines,
          { ...parlor, machineId: 'M-PARLOR', equipmentId: 'milking_parlor' },
        ],
      },
      livestock: [
        {
          ...template,
          id: 'H-DAIRY',
          speciesId: 'dairy_cow',
          productUnits: 60,
          productUnitsByProductId: { milk: 60 },
          lastMilkDay: state.clock.day,
          lastMilkYear: state.clock.yearIndex,
        },
      ],
    };
    const result = invoke('manage_livestock', dairyState, {
      herdId: 'H-DAIRY',
      action: 'collect',
      product: 'milk',
      unit: 'kg',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as { unit?: string }).unit).toBe('lb');
  });

  test('herd status exposes withdrawal and standstill state', () => {
    const state = withLiveDisease(
      buildStartingState(catalog),
      'foot_and_mouth',
    );
    const reported = invoke('manage_livestock', state, {
      herdId: 'H-001',
      action: 'report_disease',
      pathogen: 'foot_and_mouth',
    });
    const result = invoke('get_herd_status', reported.state, {
      herdId: 'H-001',
    });
    expect(result.code).toBe('OK');
    const herds = result.data as {
      herds: { withdrawal: { active: boolean }; standstill: unknown }[];
    };
    expect(herds.herds[0]?.withdrawal.active).toBe(false);
    expect(herds.herds[0]?.standstill).toBeDefined();
  });
});
