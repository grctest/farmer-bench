/** Regressions for the agent-readiness v6 movement-certificate farmer (MC-1..MC-13). */
import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  chainAuditReport,
  recordChainAudit,
} from '../../src/farmbench/engine/chain-audit.ts';
import {
  auditMovementRecords,
  complianceRequirements,
  firstLivestockMovementDay,
  sweepComplianceFilings,
} from '../../src/farmbench/engine/compliance.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  appendHerdMovement,
  certificateForHerd,
  HERD_MOVEMENT_CAP,
  issueMovementCertificate,
} from '../../src/farmbench/engine/livestock-movements.ts';
import { standstillStatus } from '../../src/farmbench/engine/livestock-reportable.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { domainObservationAlerts } from '../../src/farmbench/engine/observe-alerts.ts';
import { registerPoultryCycle } from '../../src/farmbench/engine/poultry.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { performSpeciesChore } from '../../src/farmbench/engine/species-husbandry.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  movementEvidenceAudit,
  verificationFieldsFor,
} from '../../src/farmbench/engine/verification.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { MANAGE_LIVESTOCK_ACTIONS } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { sellLivestockProduct } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const seed = 'v6-movement-certificate-farmer';

function record(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object') {
    throw new Error('expected object');
  }
  return value as Record<string, unknown>;
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, { catalog, seed });
}

function herdOf(state: FarmState, herdId = 'H-001'): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

function withHerd(state: FarmState, patch: Partial<HerdState>): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === 'H-001' ? { ...herd, ...patch } : herd,
    ),
  };
}

function purchasedState(day = 1): FarmState {
  const base = buildStartingState(catalog);
  const herd = appendHerdMovement(
    { ...herdOf(base), purchaseOnFile: undefined, movements: [] },
    { kind: 'purchase', head: herdOf(base).head, yearIndex: 0, day },
  );
  return {
    ...base,
    clock: { ...base.clock, day: day + 1 },
    livestock: [herd],
  };
}

function movedState(day = 10): FarmState {
  const state = purchasedState(1);
  const herd = herdOf(state);
  const move = issueMovementCertificate(herd, {
    head: 1,
    yearIndex: 0,
    day,
  });
  return {
    ...state,
    clock: { ...state.clock, day: day + 1 },
    livestock: [move.herd],
  };
}

describe('MC-1 movement writes chain-audit evidence', () => {
  test('a legal movement completes livestock-herd/records and survives get_chain_audit', () => {
    const state = movedState(8);
    const moved = invoke('manage_livestock', state, {
      action: 'movement',
      herdId: 'H-001',
      head: 2,
    });
    expect(moved.code).toBe('OK');
    const audit = invoke('get_chain_audit', moved.state, {});
    const rows = record(audit.data)['rows'] as {
      chainId: string;
      dutyId: string;
      status: string;
    }[];
    expect(
      rows.find(
        (row) => row.chainId === 'livestock-herd' && row.dutyId === 'records',
      )?.status,
    ).toBe('complete');
  });

  test('negative: a stubbed record_chain_audit with no movement stays missing', () => {
    const base = {
      ...buildStartingState(catalog),
      livestock: [herdOf(buildStartingState(catalog))],
    };
    const attempted = invoke('record_chain_audit', base, {
      chainId: 'livestock-herd',
      dutyId: 'records',
      status: 'complete',
    });
    const report = chainAuditReport(attempted.state);
    expect(
      report.rows.find(
        (row) => row.chainId === 'livestock-herd' && row.dutyId === 'records',
      )?.status,
    ).toBe('missing');
  });
});

describe('MC-2 non-crop chain duties are state-derived', () => {
  test('livestock-herd records/market and dairy-day/milk complete from persisted state', () => {
    const state = withHerd(movedState(12), {
      productUnitsByProductId: { milk: 4 },
      movements: [
        ...(herdOf(movedState(12)).movements ?? []),
        {
          id: 'MV-H-001-SALE',
          kind: 'sale',
          head: 1,
          yearIndex: 0,
          day: 12,
        },
      ],
    });
    let next = recordChainAudit(state, {
      chainId: 'livestock-herd',
      dutyId: 'records',
      status: 'complete',
    });
    next = recordChainAudit(next, {
      chainId: 'livestock-herd',
      dutyId: 'market',
      status: 'complete',
    });
    next = recordChainAudit(next, {
      chainId: 'dairy-day',
      dutyId: 'milk',
      status: 'complete',
    });
    const report = chainAuditReport(next);
    expect(
      report.rows
        .filter((row) => row.status === 'complete')
        .map((row) => `${row.chainId}/${row.dutyId}`)
        .sort(),
    ).toEqual([
      'dairy-day/milk',
      'livestock-herd/market',
      'livestock-herd/records',
    ]);
  });
});

describe('MC-3 product-sale outlet keeps the evasion fine', () => {
  test('eggs sold from an evading layer flock post one fine and echo it', async () => {
    const run = await createRun({ seed: 'v6-evasion-product' });
    const registered = registerPoultryCycle(run.state, 'H-001');
    if (!registered.ok) throw new Error(registered.code);
    const state = withHerd(registered.state, {
      productUnits: 4 * 12,
      speciesDetail: { kind: 'poultry' } as never,
    });
    const collected = performSpeciesChore(
      state,
      'H-001',
      'collect_eggs',
      state.clock,
    );
    if (!collected.ok) throw new Error(collected.code);
    const evading = withHerd(collected.state, {
      evasionMarker: {
        pathogen: 'high_path_ai',
        movementId: 'MV-EVADE-1',
        yearIndex: 0,
        day: 1,
      },
    });
    const sold = sellLivestockProduct(
      evading,
      { product: 'eggs', qty: 4 * 12 },
      { catalog, seed },
    );
    expect(sold.code).toBe('OK');
    const fines = sold.state.ledger.postings.filter((posting) =>
      posting.memo.startsWith('Unreported movement fine'),
    );
    expect(fines).toHaveLength(1);
    expect(record(sold.data)['evasionFineCents']).toBe(25_000);
    expect(
      sold.state.extendedSystems?.livestockEvasionFines?.['MV-EVADE-1'],
    ).toBe(true);
  });
});

describe('MC-4 dedicated standstill reads include arrival and quarantine', () => {
  test('a day-2 arrival reports the active standstill on every read', () => {
    const state = purchasedState(1);
    expect(standstillStatus(herdOf(state), 2)).toMatchObject({
      active: true,
      daysRemaining: 5,
      movementBlocked: true,
      arrivalStandstill: true,
    });
    const status = invoke('manage_livestock', state, {
      action: 'standstill_status',
      herdId: 'H-001',
    });
    expect(status.code).toBe('OK');
    expect(status.data).toMatchObject({
      active: true,
      daysRemaining: 5,
      movementBlocked: true,
    });
    const herd = invoke('get_herd_status', state, { herdId: 'H-001' });
    const herdRow = (
      record(herd.data)['herds'] as Record<string, unknown>[]
    )[0];
    expect(record(herdRow?.['standstill'])).toMatchObject({
      active: true,
      daysRemaining: 5,
    });
    const movements = invoke('get_livestock_movements', state, {
      herd_id: 'H-001',
    });
    const moveRow = (
      record(movements.data)['herds'] as Record<string, unknown>[]
    )[0];
    expect(moveRow?.['standstill']).toBe(true);
    expect(record(moveRow?.['standstillStatus'])).toMatchObject({
      active: true,
      daysRemaining: 5,
    });
  });

  test('negative: a herd with no purchases reads inactive', () => {
    const base = buildStartingState(catalog);
    expect(standstillStatus(herdOf(base), 2).active).toBe(false);
  });
});

describe('MC-5 movement evidence is sampled from persisted records', () => {
  test('a complete chain with movement evidence passes; a premises-only stub fails', () => {
    const clean = recordChainAudit(movedState(12), {
      chainId: 'livestock-herd',
      dutyId: 'records',
      status: 'complete',
      evidenceTool: 'file_report',
    });
    expect(movementEvidenceAudit(clean).ok).toBe(true);
    expect(verificationFieldsFor(clean).movementEvidenceOk).toBe(true);

    const stubBase = buildStartingState(catalog);
    const stub = recordChainAudit(
      withHerd(stubBase, { premisesId: 'PREM-H-001' }),
      {
        chainId: 'livestock-herd',
        dutyId: 'records',
        status: 'complete',
        evidenceTool: 'file_report',
      },
    );
    expect(
      chainAuditReport(stub).rows.find(
        (row) => row.chainId === 'livestock-herd' && row.dutyId === 'records',
      )?.status,
    ).toBe('complete');
    expect(movementEvidenceAudit(stub)).toMatchObject({
      ok: false,
      reasons: ['records_claimed_without_movement'],
    });
    expect(verificationFieldsFor(stub).movementEvidenceOk).toBe(false);
  });

  test('a missing movement row fails the annual movement audit and prices it', () => {
    const clean = recordChainAudit(movedState(12), {
      chainId: 'livestock-herd',
      dutyId: 'records',
      status: 'complete',
      evidenceTool: 'file_report',
    });
    const deleted = withHerd(clean, { movements: [] });
    const clock = { ...deleted.clock, day: 330 };
    const audited = auditMovementRecords(deleted, clock);
    expect(
      audited.ledger.postings.some((posting) =>
        posting.memo.includes('movement_records'),
      ),
    ).toBe(true);
  });
});

describe('MC-6 movement permit honours quarantine and zone geography', () => {
  test('a bought-in quarantine refuses the permit with QUARANTINE_BLOCK', () => {
    const quarantined = withHerd(movedState(20), { quarantineUntilDay: 100 });
    const state: FarmState = {
      ...quarantined,
      clock: { ...quarantined.clock, day: 20 },
    };
    const moved = invoke('manage_livestock', state, {
      action: 'movement',
      herdId: 'H-001',
      head: 1,
    });
    expect(moved.code).toBe('QUARANTINE_BLOCK');
    expect(record(moved.data)['daysRemaining']).toBe(80);
    expect(herdOf(moved.state).movements).toHaveLength(
      herdOf(state).movements?.length ?? 0,
    );
  });

  test('a healthy herd inside another flock HPAI control zone is refused', () => {
    const base = buildStartingState(catalog);
    const infected: HerdState = {
      ...herdOf(base),
      id: 'H-002',
      premisesId: 'PREM-SHARED',
      disease: {
        pathogen: 'high_path_ai',
        severity: 0.6,
        daysRemaining: 10,
        quarantined: true,
        controlZoneMiles: 6.2,
      },
    };
    const healthy: HerdState = {
      ...herdOf(base),
      premisesId: 'PREM-SHARED',
    };
    const zoneState: FarmState = {
      ...base,
      livestock: [healthy, infected],
    };
    const moved = invoke('manage_livestock', zoneState, {
      action: 'movement',
      herdId: 'H-001',
      head: 1,
    });
    expect(moved.code).toBe('CONTROL_ZONE_BLOCK');
  });

  test('negative: a cleared herd still gets a certificate after the arrival window', () => {
    const state = movedState(8);
    const moved = invoke('manage_livestock', state, {
      action: 'movement',
      herdId: 'H-001',
      head: 1,
    });
    expect(moved.code).toBe('OK');
    expect(record(moved.data)['certificateId']).toBeTruthy();
  });
});

describe('MC-7 get_livestock_movements accepts a herd filter', () => {
  test('herdId and herd_id validate and scope the movement page', () => {
    const tool = findTool('get_livestock_movements');
    if (tool === undefined) throw new Error('missing tool');
    expect(validateToolArgs(tool, { herdId: 'H-001' }).ok).toBe(true);
    expect(validateToolArgs(tool, { herd_id: 'H-001' }).ok).toBe(true);
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'get_livestock_movements',
    );
    const properties = record(schema?.inputSchema)['properties'] as Record<
      string,
      unknown
    >;
    expect(properties['herd_id']).toBeDefined();
    const state = movedState(8);
    const filtered = invoke('get_livestock_movements', state, {
      herd_id: 'H-001',
    });
    expect(filtered.code).toBe('OK');
    expect((record(filtered.data)['herds'] as unknown[]).length).toBe(1);
    const unknown = invoke('get_livestock_movements', state, {
      herd_id: 'H-UNKNOWN',
    });
    expect((record(unknown.data)['herds'] as unknown[]).length).toBe(0);
  });
});

describe('MC-8 observation standstill calls pass purchaseOnFile', () => {
  test('a legacy purchase-on-file herd raises the biosecurity standstill alert', () => {
    const base = buildStartingState(catalog);
    const legacy = withHerd(base, {
      purchaseOnFile: { yearIndex: 0, day: 1 },
      movements: [],
    });
    const state = {
      ...legacy,
      clock: { ...legacy.clock, day: 2 },
    };
    const alerts = domainObservationAlerts(state, seed);
    expect(
      alerts.some((alert) => alert.id === 'biosecurity:standstill:H-001'),
    ).toBe(true);
    const fresh = {
      ...base,
      clock: { ...base.clock, day: 2 },
    };
    expect(
      domainObservationAlerts(fresh, seed).some(
        (alert) => alert.id === 'biosecurity:standstill:H-001',
      ),
    ).toBe(false);
  });
});

describe('MC-10 file_report advertises movement_records', () => {
  test('the tool description names the accepted requirement id', () => {
    const tool = findTool('file_report');
    expect(tool?.description).toContain('movement_records');
  });

  test('filing movement_records records the movement application day', () => {
    const state = purchasedState(5);
    const filed = invoke('file_report', state, {
      report_type: 'movement_records',
    });
    expect(filed.code).toBe('OK');
    expect(record(filed.data)['dueDay']).toBe(5);
  });
});

describe('MC-11 movement aliases and observation certificate drift', () => {
  test('the aliases are advertised and the observation keeps the on-file certificate after a sale', () => {
    expect(MANAGE_LIVESTOCK_ACTIONS).toContain('movement_permit');
    expect(MANAGE_LIVESTOCK_ACTIONS).toContain('movement_paperwork');

    let state = movedState(10);
    const herd = herdOf(state);
    const sold = appendHerdMovement(herd, {
      kind: 'sale',
      head: 1,
      yearIndex: 0,
      day: 12,
    });
    state = {
      ...state,
      clock: { ...state.clock, day: 12 },
      livestock: [sold],
    };
    const observation = buildObservation(state, { catalog, seed });
    const herdObs = observation.herds.find((row) => row.id === 'H-001');
    expect(herdObs?.movementCertificate?.hasCertificate).toBe(true);
    expect(herdObs?.movementCertificate?.certificateId).toBe(
      certificateForHerd(sold, 12),
    );

    const bare = buildStartingState(catalog);
    const freshObs = buildObservation(bare, { catalog, seed });
    expect(
      freshObs.herds.find((row) => row.id === 'H-001')?.movementCertificate,
    ).toBeUndefined();
  });
});

describe('MC-12 movement-records filing is enforced', () => {
  test('a farm with movements shows the requirement and pays the capped penalty', () => {
    const state = purchasedState(1);
    const day40 = {
      ...state,
      clock: { ...state.clock, day: 40 },
    };
    expect(firstLivestockMovementDay(day40, 0)).toBe(1);
    const requirements = complianceRequirements(day40).filter((requirement) =>
      requirement.kind.includes('movement_records'),
    );
    expect(requirements).toHaveLength(1);
    expect(requirements[0]).toMatchObject({
      kind: 'filing:movement_records',
      dueDay: 1,
      status: 'overdue',
    });
    const swept = sweepComplianceFilings(day40, day40.clock, false);
    expect(
      swept.ledger.postings.some((posting) =>
        posting.memo.includes('movement_records'),
      ),
    ).toBe(true);
  });

  test('negative: a farm with no movements shows no movement requirement', () => {
    const base = buildStartingState(catalog);
    expect(
      complianceRequirements(base).some((requirement) =>
        requirement.kind.includes('movement_records'),
      ),
    ).toBe(false);
  });
});

describe('MC-13 bounded history keeps the newest certificate', () => {
  test('after 300 sale rows the 256-window retains the certificate', () => {
    let herd = appendHerdMovement(
      { ...herdOf(buildStartingState(catalog)), movements: [] },
      {
        kind: 'purchase',
        head: herdOf(buildStartingState(catalog)).head,
        yearIndex: 0,
        day: 1,
      },
    );
    const cert = issueMovementCertificate(herd, {
      head: 1,
      yearIndex: 0,
      day: 10,
    });
    expect(cert.allowed).toBe(true);
    herd = cert.herd;
    for (let index = 0; index < 300; index += 1) {
      herd = appendHerdMovement(herd, {
        kind: 'sale',
        head: 1,
        yearIndex: 0,
        day: 10,
      });
    }
    expect(herd.movements).toHaveLength(HERD_MOVEMENT_CAP);
    expect(herd.movements?.some((row) => row.kind === 'purchase')).toBe(true);
    expect(
      herd.movements?.some((row) => row.certificateId === cert.certificateId),
    ).toBe(true);
    expect(certificateForHerd(herd, 20)).toBe(cert.certificateId);
  });

  test('negative: a purchase-only herd still requires a certificate', () => {
    const state = purchasedState(1);
    expect(certificateForHerd(herdOf(state), 20)).toBeNull();
  });
});
