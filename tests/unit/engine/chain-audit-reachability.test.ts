/** 26-traceability-chain-audit-farmer: state-derived chain evidence and honey lineage. */
import { describe, expect, test } from 'bun:test';
import {
  chainAuditReport,
  recordChainAudit,
} from '../../../src/farmbench/engine/chain-audit.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  traceabilityComplete,
  traceabilityRemediationTool,
} from '../../../src/farmbench/engine/food-safety.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { LIFECYCLE_CHAINS } from '../../../src/farmbench/engine/lifecycle-chains.ts';
import { settledLotPriceCents } from '../../../src/farmbench/engine/market-sale-paths.ts';
import {
  cleanAuditCreditCents,
  verificationFieldsFor,
} from '../../../src/farmbench/engine/verification.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as unknown as { roundsUsed: number }).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `chain-audit-${seq}`);
}

const allDutyKeys = LIFECYCLE_CHAINS.flatMap((chain) =>
  chain.duties.map((duty) => `${chain.id}/${duty.id}`),
);

function evidencedState(base: Awaited<ReturnType<typeof createRun>>['state']) {
  const lot = (
    id: string,
    productId: string,
    extra: Record<string, unknown>,
  ) => ({
    id,
    productId,
    quantity: 10,
    unit: 'bu',
    valueCents: 1000,
    ...extra,
  });
  let ledger = base.ledger;
  ledger = postLedgerEntry(ledger, base.clock, 'Spot sale: corn', [
    { accountId: 'cash', direction: 'debit', amountCents: 100 },
    { accountId: 'crop_sales', direction: 'credit', amountCents: 100 },
  ]);
  ledger = postLedgerEntry(ledger, base.clock, 'Sell livestock product milk', [
    { accountId: 'cash', direction: 'debit', amountCents: 100 },
    { accountId: 'livestock_sales', direction: 'credit', amountCents: 100 },
  ]);
  ledger = postLedgerEntry(ledger, base.clock, 'Spot sale: processed_butter', [
    { accountId: 'cash', direction: 'debit', amountCents: 100 },
    { accountId: 'crop_sales', direction: 'credit', amountCents: 100 },
  ]);
  ledger = postLedgerEntry(
    ledger,
    base.clock,
    'Expired finished-good disposal: L-PROC',
    [
      { accountId: 'losses', direction: 'debit', amountCents: 100 },
      { accountId: 'cash', direction: 'credit', amountCents: 100 },
    ],
  );
  const herd = base.livestock[0]!;
  return {
    ...base,
    ledger,
    fields: [
      {
        ...base.fields[0]!,
        soilTests: [{} as never],
        cropStand: { stage: 'mature' } as never,
        sprayApplications: 1,
        zoneApplicationLogs: {
          z1: [{ kind: 'fertilizer' } as never],
        },
      },
    ],
    inventory: [
      ...base.inventory,
      lot('L-HARVEST', 'corn', {
        harvestReport: { crop: 'corn' },
        storageStructureId: 'grain_bin_hopper',
      }),
      lot('L-HONEY', 'honey_extracted', {
        origin: { apiaryId: 'B-001', day: 1, yearIndex: 0 },
      }),
    ],
    livestock: [
      {
        ...herd,
        premisesId: 'P-PREM-1',
        lastMilkYear: 0,
        cooler: {} as never,
        treatments: [{} as never],
        vaccinations: [{} as never],
        breeding: {
          status: 'bred' as const,
          daysBred: 30,
          species: 'dairy_cow' as const,
        },
        avgWeightKg: 400,
        care: {
          lastFedYearIndex: 0,
          lastFedDay: 1,
          recentTasks: [],
        },
        movements: [
          {
            id: 'MV-1',
            kind: 'purchase' as const,
            head: 1,
            yearIndex: 0,
            day: 1,
          },
          { id: 'MV-2', kind: 'sale' as const, head: 1, yearIndex: 0, day: 2 },
        ],
      },
    ],
    housings: [{} as never],
    paddocks: [{} as never],
    apiary: [
      {
        colony: {
          id: 'B-001',
          population: 10000,
          healthPct: 90,
          honeyKg: 10,
          miteLevel: 0.1,
        },
        valueCents: 1000,
        lastInspectionYearIndex: 0,
        lastInspectionDay: 1,
        miteTreatment: {} as never,
        placementConfigured: true,
        placement: 'yard' as never,
      },
    ],
    extendedSystems: {
      ...base.extendedSystems,
      compliance: {
        filings: 0,
        manureApplicationRecords: [{} as never],
      },
      valueAdded: {
        lines: [],
        batches: [
          {
            id: 'BATCH-1',
            lineId: 'line-1',
            outputLotId: 'L-PROC',
            sourceLotId: 'L-SRC',
            kind: 'dairy' as never,
            producedYearIndex: 0,
            producedDay: 1,
            shelfLifeDays: 30,
            spoiled: false,
            withdrawalCheckedTick: 0,
          },
        ],
      },
    },
  };
}

describe('chain-audit reachability (26-traceability-chain-audit-farmer)', () => {
  test('all 31 duties are missing without evidence and traceable becomes true with state evidence', async () => {
    const run = await createRun({ seed: '1' });
    let state = run.state;
    for (const chain of LIFECYCLE_CHAINS) {
      for (const duty of chain.duties) {
        state = recordChainAudit(state, {
          chainId: chain.id,
          dutyId: duty.id,
          status: 'complete',
        });
      }
    }
    expect(chainAuditReport(state).summary.complete).toBe(0);
    expect(chainAuditReport(state).traceable).toBe(false);

    let evidenced = evidencedState(run.state);
    for (const chain of LIFECYCLE_CHAINS) {
      for (const duty of chain.duties) {
        evidenced = recordChainAudit(evidenced, {
          chainId: chain.id,
          dutyId: duty.id,
          status: 'complete',
        });
      }
    }
    const report = chainAuditReport(evidenced);
    const missing = report.rows.filter((row) => row.status !== 'complete');
    expect(missing.map((row) => `${row.chainId}/${row.dutyId}`)).toEqual([]);
    expect(report.summary.complete).toBe(allDutyKeys.length);
    expect(report.traceable).toBe(true);
  });

  test('a complete chain plus a clean verification check makes the clean-audit credit reachable', async () => {
    const run = await createRun({ seed: '1' });
    let state = evidencedState(run.state);
    state = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        verification: {
          outcomes: [
            {
              key: 'v1',
              workOrderId: 'WO-CHECK-1',
              checkKind: 'dig_check',
              finding: 'PASS',
              reasons: [],
              reworkHours: 0,
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
            },
          ],
        },
      },
    };
    for (const chain of LIFECYCLE_CHAINS) {
      for (const duty of chain.duties) {
        state = recordChainAudit(state, {
          chainId: chain.id,
          dutyId: duty.id,
          status: 'complete',
        });
      }
    }
    expect(verificationFieldsFor(state).auditReady).toBe(true);
    expect(cleanAuditCreditCents(state)).toBeGreaterThan(0);
  });

  test('record_chain_audit reports the stored status, not the caller claim', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const result = await call(session, 'record_chain_audit', {
      chainId: 'crop-season',
      dutyId: 'plant',
      status: 'complete',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      status: string;
      requestedStatus: string;
      record: { status: string };
    };
    expect(data.status).toBe('missing');
    expect(data.record.status).toBe('missing');
    expect(data.requestedStatus).toBe('complete');
  });

  test('observation chain summary matches chainAuditReport', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const observation = await call(session, 'get_observation', {});
    const chain = (
      observation.data as {
        sales?: { credentials?: { chain?: Record<string, unknown> } };
      }
    ).sales?.credentials?.chain;
    expect(chain?.complete).toBe(0);
    expect(chain?.missing).toBe(allDutyKeys.length);
    expect(chain?.total).toBe(allDutyKeys.length);
    expect(chain?.traceable).toBe(false);
    const outstanding = (chain?.outstanding ?? []) as string[];
    expect(outstanding.length).toBeGreaterThan(0);
  });

  test('set_premises records a complete records duty through a valid evidence tool', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const herdId = session.run.state.livestock[0]?.id ?? '';
    const set = await call(session, 'manage_livestock', {
      action: 'set_premises',
      herdId,
      premisesId: 'P-TEST-1',
    });
    expect(set.code).toBe('OK');
    const report = await call(session, 'get_chain_audit', {});
    const row = (
      report.data as {
        rows: { chainId: string; dutyId: string; status: string }[];
      }
    ).rows.find(
      (candidate) =>
        candidate.chainId === 'livestock-herd' &&
        candidate.dutyId === 'records',
    );
    expect(row?.status).toBe('complete');
  });

  test('manage_bees inspect stamps the apiary inspect duty', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const established = await call(session, 'manage_bees', {
      action: 'establish',
    });
    expect(established.code).toBe('OK');
    const before = await call(session, 'record_chain_audit', {
      chainId: 'apiary-season',
      dutyId: 'inspect',
      status: 'complete',
    });
    expect((before.data as { status: string }).status).toBe('missing');
    await call(session, 'manage_bees', { action: 'inspect' });
    const after = await call(session, 'record_chain_audit', {
      chainId: 'apiary-season',
      dutyId: 'inspect',
      status: 'complete',
    });
    expect((after.data as { status: string }).status).toBe('complete');
  });

  test('get_apiary_quality publishes chain audit state and honey lot lineage', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const quality = await call(session, 'get_apiary_quality', {});
    expect(quality.code).toBe('OK');
    const data = quality.data as {
      chainAudit?: { summary: { total: number } };
      honeyLots?: unknown[];
    };
    expect(data.chainAudit?.summary.total).toBe(allDutyKeys.length);
    expect(Array.isArray(data.honeyLots)).toBe(true);
  });

  test('untraceable grain settles lower than traceable grain', async () => {
    const base = {
      quantity: 100,
      grade: 'US No. 1',
      marketPriceCentsPerUnit: 460,
      basePriceCentsPerUnit: 460,
    };
    const untraced = settledLotPriceCents({ ...base, traceable: false });
    const traced = settledLotPriceCents({ ...base, traceable: true });
    expect(untraced.priceCentsPerUnit).toBeLessThan(traced.priceCentsPerUnit);
  });

  test('traceability refusal names a real producing tool', () => {
    expect(traceabilityRemediationTool('honey_extracted')).toBe(
      'manage_bees action=harvest',
    );
    expect(traceabilityRemediationTool('eggs')).toBe(
      'manage_livestock action=collect',
    );
    expect(traceabilityRemediationTool('processed_butter')).toBe(
      'process_value_added_batch',
    );
  });

  test('honey neighbour gate reads lot lineage, not farm-level audit', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const base = run.state.inventory[0]!;
    const honeyLot = {
      ...base,
      id: 'HNY-TEST-1',
      productId: 'honey_extracted',
      quantity: 500,
      unit: 'lb',
      valueCents: 450000,
      grade: 'A',
      origin: { apiaryId: 'B-001', day: 1, yearIndex: 0 },
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [...session.run.state.inventory, honeyLot],
      },
    } as typeof session.run;
    const trade = await call(session, 'trade_with_neighbour', {
      action: 'sell',
      neighbourId: 'neighbour-hansen',
      productId: 'honey_extracted',
      quantity: 50,
    });
    expect(trade.code).not.toBe('TRACEABILITY_INCOMPLETE');
  });

  test('a real honey harvest writes a traceable lot and a complete harvest-sell duty', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    await call(session, 'manage_bees', { action: 'establish' });
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(2),
        apiary: session.run.state.apiary.map((entry) => ({
          ...entry,
          colony: { ...entry.colony, honeyKg: 12 },
        })),
      },
    } as typeof session.run;
    const harvest = await call(session, 'manage_bees', { action: 'harvest' });
    expect(harvest.code).toBe('OK');
    const honey = session.run.state.inventory.filter(
      (lot) => lot.productId === 'honey_extracted',
    );
    expect(honey.length).toBe(1);
    expect(traceabilityComplete(honey[0]!)).toBe(true);
    const row = chainAuditReport(session.run.state).rows.find(
      (candidate) =>
        candidate.chainId === 'apiary-season' &&
        candidate.dutyId === 'harvest-sell',
    );
    expect(row?.status).toBe('complete');
  });
});
