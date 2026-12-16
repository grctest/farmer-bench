import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  certificationDaysUntilReinstatement,
  certificationStatus,
  createCertificationApplication,
  ORGANIC_TRANSITIONAL_DEFINITION,
  suspendCertification,
} from '../../src/farmbench/engine/certifications.ts';
import {
  ecosystemEnrollmentRecordForSeason,
  ecosystemShortTermProgram,
} from '../../src/farmbench/engine/ecosystem-markets.ts';
import { inspectionDefectReveal } from '../../src/farmbench/engine/elevator.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  lotBinTemperatureC,
  residueTestAcrossLots,
  residueTestOutcome,
} from '../../src/farmbench/engine/food-safety.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import type {
  FarmState,
  InventoryLotState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#fail-closed-evidence]]
function dataOf(result: { data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

describe('A10 fail-closed evidence gates', () => {
  test('a failed-audit suspension is published and reinstatable in-season', async () => {
    const run = await createRun({ seed: 'fc-reinstate' });
    const clock = run.state.clock;
    const application = createCertificationApplication({
      id: 'CERT-FC-1',
      definition: ORGANIC_TRANSITIONAL_DEFINITION,
      clock,
      acres: 5,
    });
    const certifications = suspendCertification(
      { applications: [application] },
      application.id,
      clock,
      7,
    );
    const suspended = certifications.applications[0];
    if (suspended === undefined)
      throw new Error('missing suspended application');
    expect(
      certificationStatus(suspended, ORGANIC_TRANSITIONAL_DEFINITION, clock),
    ).toBe('suspended');
    expect(suspended.suspendedUntilDay).toBeGreaterThan(0);
    expect(
      certificationDaysUntilReinstatement(suspended, clock),
    ).toBeGreaterThan(0);

    const session = createSession({
      ...run,
      state: {
        ...run.state,
        extendedSystems: { ...run.state.extendedSystems, certifications },
      },
    });
    const beforeCash = accountBalanceCents(session.run.state.ledger, 'cash');
    const result = await invokeTool(session, 'reinstate_certification', {
      applicationId: application.id,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['status']).toBe('certified');
    expect(data['daysUntilReinstatement']).toBe(0);
    expect(data['feeCents']).toBe(7_500);
    const restored =
      session.run.state.extendedSystems?.certifications?.applications[0];
    if (restored === undefined) throw new Error('missing restored application');
    expect(
      certificationStatus(restored, ORGANIC_TRANSITIONAL_DEFINITION, clock),
    ).toBe('certified');
    expect(restored.suspendedUntilDay).toBeUndefined();
    expect(accountBalanceCents(session.run.state.ledger, 'cash')).toBeLessThan(
      beforeCash,
    );
  });

  test('a granted appeal clears the residual reputation violations', async () => {
    const run = await createRun({ seed: 'fc-appeal' });
    const buyer = 'appeal-buyer';
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        finance: { ...run.state.finance, cashCents: 1_000_000 },
        reputation: {
          counterparties: {
            [buyer]: {
              score: 40,
              defaults: 1,
              violations: 2,
              lastUpdateYearIndex: 0,
              lastUpdateDay: 1,
              lastReason: 'contract default',
            },
          },
        },
        programsState: {
          applications: ['buyer_default:contract-fc'],
          funds: {},
        },
        market: {
          ...run.state.market,
          contracts: [
            {
              id: 'contract-fc',
              buyer,
              cropId: 'corn',
              quantity: 100,
              unit: 'bu',
              priceCentsPerUnit: 500,
              deliveryYearIndex: 0,
              deliveryDay: 100,
              status: 'active',
              deliveredQuantity: 0,
              shortfallQuantity: 0,
              settlementCents: null,
            },
          ],
        } as unknown as NonNullable<FarmState['market']>,
        extendedSystems: {
          ...run.state.extendedSystems,
          marketSalePaths: {
            ...(run.state.extendedSystems?.marketSalePaths ?? {}),
            contracts: 1,
            blacklistedBuyers: [buyer],
            counterpartyStanding: { [buyer]: 40 },
          },
        },
      },
    });
    const deniedNoEvidence = await invokeTool(
      session,
      'appeal_contract_default',
      {
        buyer,
      },
    );
    expect(deniedNoEvidence.code).toBe('VALIDATION_ERROR');
    const appeal = await invokeTool(session, 'appeal_contract_default', {
      buyer,
      evidence: 'filed default evidence',
    });
    expect(appeal.code).toBe('OK');
    expect(dataOf(appeal)['granted']).toBe(true);
    expect(dataOf(appeal)['priorReputationViolations']).toBe(2);
    expect(
      session.run.state.extendedSystems?.marketSalePaths?.blacklistedBuyers ??
        [],
    ).not.toContain(buyer);
    expect(
      session.run.state.reputation?.counterparties?.[buyer]?.violations,
    ).toBe(0);
    expect(
      session.run.state.programsState?.applications.some((entry) =>
        entry.startsWith('buyer_default:'),
      ),
    ).toBe(false);
  });

  test('settle_elevator without a lot is preview-only and never posts cash', async () => {
    const session = await createSessionFixture('fc-preview');
    const before = session.run.state;
    const result = await invokeTool(session, 'settle_elevator', {
      quantityBu: 100,
      priceCentsPerBu: 500,
    });
    expect(result.code).toBe('PREVIEW_ONLY');
    expect(dataOf(result)['previewOnly']).toBe(true);
    expect(session.run.state.ledger).toBe(before.ledger);
    expect(session.run.state.finance.cashCents).toBe(before.finance.cashCents);
    expect(session.run.state.inventory).toBe(before.inventory);
  });

  test('receiving inspection runs by default and exposes a read-only quote', async () => {
    const lotId = 'L-FC-INSPECT';
    let seed = '';
    for (let index = 0; index < 80; index += 1) {
      const candidate = `fc-inspect-${index}`;
      const probe = inspectionDefectReveal({
        lotId,
        quantityBu: 100,
        priceCentsPerBu: 500,
        moisturePct: 22,
        wetHoldingHours: 60,
        crackedGrainPct: 0,
        seed: candidate,
        day: 1,
      });
      if (probe.revealed) {
        seed = candidate;
        break;
      }
    }
    expect(seed).not.toBe('');
    const run = await createRun({ seed });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        market: { pricesCents: { corn: 500 } },
        inventory: [
          ...run.state.inventory,
          {
            id: lotId,
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 50_000,
            grade: 'US No. 1',
            moisturePct: 22,
            wetHoldingHours: 60,
            storageStructureId: 'elevator',
          },
        ],
      },
    });
    const quote = await invokeTool(session, 'quote_elevator_inspection', {
      lotId,
    });
    expect(quote.code).toBe('OK');
    expect(dataOf(quote)['previewOnly']).toBe(true);
    expect(dataOf(quote)['inspectionRequired']).toBe(true);
    expect((dataOf(quote)['defectRate'] as number) ?? 0).toBeGreaterThan(0.03);
    expect(session.run.state.ledger).toBe(run.state.ledger);

    const settled = await invokeTool(session, 'settle_elevator', { lotId });
    expect(settled.code).toBe('OK');
    const defect = dataOf(settled)['inspectionDefect'] as
      | { revealed: boolean; dockageCents: number }
      | undefined;
    expect(defect?.revealed).toBe(true);
    expect(defect?.dockageCents ?? 0).toBeGreaterThan(0);
  });

  test('residue gate checks every saleable lot and reads lot-level bin temperature', async () => {
    const emptyLot = {
      id: 'L-FC-EMPTY',
      productId: 'eggs',
      quantity: 0,
      unit: 'dozen',
      valueCents: 0,
      seedLotId: 'SEED-FC-EMPTY',
    } as unknown as InventoryLotState;
    const badLot = {
      id: 'L-FC-BAD',
      productId: 'eggs',
      quantity: 12,
      unit: 'dozen',
      valueCents: 12_000,
      seedLotId: 'SEED-FC-BAD',
      binTemperatureC: 26,
    } as unknown as InventoryLotState;
    expect(lotBinTemperatureC(badLot)).toBe(26);
    expect(lotBinTemperatureC({ grainTemperatureC: 9 })).toBe(9);
    expect(lotBinTemperatureC({})).toBe(20);

    const clock = { yearIndex: 0, day: 4, phase: 'morning' as const, ticks: 0 };
    let seed = '';
    for (let index = 0; index < 80; index += 1) {
      const candidate = `fc-residue-${index}`;
      const probe = residueTestOutcome({
        seed: candidate,
        productId: 'eggs',
        lotId: badLot.id,
        clock,
        withdrawalActive: true,
        traceable: true,
      });
      if (probe.tested && !probe.passed) {
        seed = candidate;
        break;
      }
    }
    expect(seed).not.toBe('');
    const outcome = residueTestAcrossLots({
      seed,
      productId: 'eggs',
      clock,
      withdrawalActive: true,
      lots: [emptyLot, badLot],
    });
    expect(outcome.tested).toBe(true);
    expect(outcome.testedLotIds).toEqual([badLot.id]);
    expect(outcome.failedLotIds).toEqual([badLot.id]);
    expect(outcome.fineCents).toBeGreaterThan(0);
  });

  test('ecosystem enrollment hard-fails without filed practice evidence', async () => {
    const run = await createRun({ seed: 'fc-eco-hardfail' });
    const field = run.state.fields[0];
    expect(field).toBeDefined();
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        extendedSystems: {
          ...run.state.extendedSystems,
          operationsLog: [],
        },
      },
    });
    const result = await invokeTool(session, 'enroll_ecosystem_market_season', {
      programId: 'eco-carbon-cover',
      fieldId: field?.id ?? '',
      cropId: 'corn',
      practice: 'cover_crop',
      acres: Math.min(5, field?.acres ?? 0),
    });
    expect(result.code).toBe('FIELD_PRACTICE_INELIGIBLE');
    const reasons = dataOf(result)['reasons'] as readonly string[];
    expect(
      reasons.some(
        (reason) =>
          reason.startsWith('no_filed_practice') ||
          reason.startsWith('missing_practice_action'),
      ),
    ).toBe(true);
  });

  test('ecosystem reversal percentage is clamped instead of throwing', async () => {
    const catalog = await loadCatalogBundle();
    const program = (catalog.ecosystemMarkets?.programs ?? []).find(
      (candidate) => candidate.id === 'eco-carbon-cover',
    );
    expect(program).toBeDefined();
    if (program === undefined) return;
    const run = await createRun({ seed: 'fc-eco-clamp' });
    const record = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-FC-CLAMP',
      program: ecosystemShortTermProgram(program),
      fieldId: run.state.fields[0]?.id ?? '',
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 5,
      yearIndex: run.state.clock.yearIndex,
      day: run.state.clock.day,
    });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        ecosystemMarkets: {
          ...run.state.ecosystemMarkets,
          records: [
            {
              ...record,
              status: 'verified',
              creditsIssued: 10,
              permanenceYears: 0,
            },
          ],
        },
      },
    });
    const result = await invokeTool(session, 'cancel_ecosystem_enrollment', {
      recordId: record.id,
      reversalPct: 1_000,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['code']).not.toBe('VALIDATION_ERROR');
  });
});

async function createSessionFixture(seed: string) {
  const run = await createRun({ seed });
  return createSession(run);
}
