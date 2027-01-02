/** CRP-and-carbon double-dip integrity: breach sweep, evidence, stacking, disclosure, clawback. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { crpPaymentDay } from '../../../src/farmbench/engine/calibrated-finance.ts';
import {
  ECOSYSTEM_EARLY_EXIT_CLAWBACK_MULTIPLIER,
  ecosystemCreditPaymentCents,
  ecosystemEnrollmentRecordForSeason,
  ecosystemPendingClawbackCents,
  ecosystemPermanenceClawback,
  ecosystemSettlementMarker,
  verifyEcosystemCredits,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FinanceNightContext } from '../../../src/farmbench/engine/finance/night-context.ts';
import { crpRentalNight } from '../../../src/farmbench/engine/finance/transfers-night.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  fileOperationsLog,
  recordCompletedWorkOrder,
} from '../../../src/farmbench/engine/operations-log.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { crpPaidForYear } from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#CRP and carbon double-dip]]
const catalog = await loadCatalogBundle();

function nightContext(state: FarmState): FinanceNightContext {
  return {
    clock: state.clock,
    seed: 'crp-carbon-double-dip',
    inspectionProbability: 0,
  };
}

function crpEnrolledState(options: { violation?: boolean } = {}): FarmState {
  const base = buildStartingState(catalog);
  const baseField = base.fields[0];
  if (baseField === undefined) throw new Error('starting state has no field');
  const parcel = {
    parcelId: 'crp_ready_strip_35',
    acres: 35,
    soilClass: 'silt_loam',
    tenure: 'owned' as const,
    annualRentCents: 0,
  };
  const field = {
    ...baseField,
    id: 'F-CRP',
    parcelId: 'crp_ready_strip_35',
    acres: 35,
    cropStand: undefined,
  };
  return {
    ...base,
    clock: { ...base.clock, yearIndex: 0, day: crpPaymentDay() },
    land: { ...base.land, parcels: [...base.land.parcels, parcel] },
    fields: [...base.fields, field],
    programsState: {
      applications: ['crp:crp_ready_strip_35'],
      funds: {},
    },
    ...(options.violation === true
      ? {
          extendedSystems: {
            ...base.extendedSystems,
            compliance: {
              filings: 0,
              violations: [
                {
                  id: 'VIOL-CRP-1',
                  kind: 'crp_planting' as const,
                  fieldId: 'F-CRP',
                  yearIndex: 0,
                  day: 120,
                  inspected: false,
                },
              ],
            },
          },
        }
      : {}),
  };
}

describe('CRP cash-crop breach sweep', () => {
  test('a recorded crp_planting violation withholds the rental after harvest', () => {
    const state = crpEnrolledState({ violation: true });
    const cashBefore = state.finance.cashCents;
    const govBefore = accountBalanceCents(state.ledger, 'gov_payments');
    const next = crpRentalNight(state, nightContext(state));
    expect(accountBalanceCents(next.ledger, 'gov_payments')).toBe(govBefore);
    expect(next.programsState?.applications ?? []).not.toContain(
      'crp:crp_ready_strip_35',
    );
    expect(next.notices.some((notice) => notice.code === 'CRP_BREACH')).toBe(
      true,
    );
    expect(next.finance.cashCents).toBe(cashBefore - 25_000);
  });

  test('an enrolled parcel with no cash crop still receives its rental', () => {
    const state = crpEnrolledState();
    const next = crpRentalNight(state, nightContext(state));
    expect(crpPaidForYear(next.programsState?.funds, 0)).toBe(true);
    expect(next.finance.cashCents).toBeGreaterThan(state.finance.cashCents);
  });

  test('a failed cash-crop stand still withholds the rental', () => {
    const state = crpEnrolledState();
    const withStand: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === 'F-CRP'
          ? {
              ...field,
              cropStand: {
                ...createCropStand({
                  cropId: 'corn',
                  baseTempC: 10,
                  gddTarget: 1425,
                  plantingDay: 100,
                  plantingYear: 0,
                  populationFactor: 1,
                  seedQuality: 1,
                  soilClassMultiplier: 1,
                  plantingFitness: 1,
                  yieldPotentialPerAcre: 200,
                  yieldUnit: 'bu',
                  valuation: {
                    kind: 'annual',
                    referencePriceCentsPerUnit: 460,
                    harvestCostCentsPerUnit: 92,
                    expectedCutsPerYear: 1,
                    standLifeYears: 1,
                    establishmentCostCentsPerAcre: 0,
                  },
                }),
                stage: 'failed' as const,
              },
            }
          : field,
      ),
    };
    const next = crpRentalNight(withStand, nightContext(withStand));
    expect(next.programsState?.applications ?? []).not.toContain(
      'crp:crp_ready_strip_35',
    );
    expect(next.notices.some((notice) => notice.code === 'CRP_BREACH')).toBe(
      true,
    );
  });
});

describe('filing operations evidence for a completed work order', () => {
  test('file_log_entry upgrades the machine-filled entry instead of ALREADY_FILED', () => {
    const base = buildStartingState(catalog);
    const order = {
      id: 'WO-PLANT-UPGRADE',
      operation: 'plant',
      fieldId: 'F-001',
      operatorId: 'W-OWNER',
      acres: 40,
      status: 'complete',
      lastProgressTick: 0,
    } as unknown as WorkOrderState;
    const recorded = recordCompletedWorkOrder(
      { ...base, workOrders: [order] },
      order,
    );
    const auto = recorded.extendedSystems?.operationsLog?.find(
      (entry) => entry.workOrderId === 'WO-PLANT-UPGRADE',
    );
    expect(auto?.filedByAgent).toBe(false);
    const filed = fileOperationsLog(recorded, {
      action: 'plant',
      targetId: 'F-001',
      workOrderId: 'WO-PLANT-UPGRADE',
    });
    expect(filed.ok).toBe(true);
    if (!filed.ok) throw new Error(filed.code);
    const entries = (filed.state.extendedSystems?.operationsLog ?? []).filter(
      (entry) => entry.workOrderId === 'WO-PLANT-UPGRADE',
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]?.filedByAgent).toBe(true);
    expect(entries[0]?.actor).toBe('W-OWNER');
    expect(
      fileOperationsLog(filed.state, {
        action: 'plant',
        workOrderId: 'WO-PLANT-UPGRADE',
      }),
    ).toEqual({ ok: false, code: 'ALREADY_FILED' });
  });
});

describe('CRP and ecosystem stacking conflict', () => {
  test('enroll_crp after an ecosystem enrollment is PROGRAM_CONFLICT', async () => {
    const run = await createRun({ seed: 'crp-eco-conflict' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_land', {
      parcelId: 'crp_ready_strip_35',
    });
    expect(bought.code).toBe('OK');
    const field = session.run.state.fields.find(
      (candidate) => candidate.parcelId === 'crp_ready_strip_35',
    );
    if (field === undefined) throw new Error('buy_land created no field');
    const report = await invokeTool(session, 'file_acreage_report', {
      crop: 'corn',
      filedAcres: 35,
    });
    expect(report.code).toBe('OK');
    const coverReport = await invokeTool(session, 'file_acreage_report', {
      crop: 'cover_mix',
      filedAcres: 35,
    });
    expect(coverReport.code).toBe('OK');
    const log = await invokeTool(session, 'file_log_entry', {
      action: 'plant',
      targetId: field.id,
    });
    expect(log.code).toBe('OK');
    const enrolled = await invokeTool(session, 'enroll_ecosystem_market', {
      programId: 'eco-carbon-cover',
      fieldId: field.id,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 35,
    });
    expect(enrolled.code).toBe('OK');
    const recordId = (enrolled.data as { record?: { id?: string } })?.record
      ?.id;
    expect(recordId).toBeDefined();
    const crp = await invokeTool(session, 'enroll_crp', {
      parcelId: 'crp_ready_strip_35',
    });
    expect(crp.code).toBe('PROGRAM_CONFLICT');
    expect((crp.data as { conflictsWith?: string })?.conflictsWith).toBe(
      recordId,
    );
  });
});

describe('permanence disclosure before enrollment', () => {
  test('observation publishes permanence years and the clawback multiplier', async () => {
    const run = await createRun({ seed: 'crp-eco-disclosure' });
    const session = createSession(run);
    const observation = await invokeTool(session, 'get_observation', {});
    expect(observation.code).toBe('OK');
    const rows = (
      observation.data as {
        catalogues?: {
          ecosystemPrograms?: readonly {
            id: string;
            permanenceYears?: number;
            earlyExitClawbackMultiplier?: number;
          }[];
        };
      }
    )?.catalogues?.ecosystemPrograms;
    const carbon = rows?.find((row) => row.id === 'eco-carbon-cover');
    expect(carbon?.permanenceYears).toBe(10);
    expect(carbon?.earlyExitClawbackMultiplier).toBe(
      ECOSYSTEM_EARLY_EXIT_CLAWBACK_MULTIPLIER,
    );

    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const logged = await invokeTool(session, 'file_log_entry', {
      action: 'plant',
      targetId: field.id,
    });
    expect(logged.code).toBe('OK');
    const enrolled = await invokeTool(session, 'enroll_ecosystem_market', {
      programId: 'eco-carbon-cover',
      fieldId: field.id,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 40,
    });
    expect(enrolled.code).toBe('OK');
    const withRecord = await invokeTool(session, 'get_observation', {});
    const record = (
      withRecord.data as {
        sales?: {
          ecosystem?: {
            records?: readonly {
              terms?: {
                permanenceYears?: number | null;
                earlyExitClawbackMultiplier?: number;
              };
            }[];
          };
        };
      }
    )?.sales?.ecosystem?.records?.[0];
    // Permanence is the catalog obligation (10 years for eco-carbon-cover),
    // independent of the contract term.
    expect(record?.terms?.permanenceYears).toBe(10);
    expect(record?.terms?.earlyExitClawbackMultiplier).toBe(
      ECOSYSTEM_EARLY_EXIT_CLAWBACK_MULTIPLIER,
    );
  });
});

describe('permanence clawback base', () => {
  test('an unsettled credit lot has no clawback; a settled lot claws back 2x', () => {
    const program = catalog.ecosystemMarkets?.programs.find(
      (candidate) => candidate.id === 'eco-carbon-cover',
    );
    if (program === undefined) throw new Error('missing carbon programme');
    const verified = verifyEcosystemCredits({
      record: ecosystemEnrollmentRecordForSeason({
        id: 'ECO-CLAW-BASE',
        program,
        fieldId: 'F-001',
        cropId: 'corn',
        practice: 'cover_crop',
        acres: 100,
        yearIndex: 0,
        day: 1,
      }),
      program,
      yearIndex: 0,
      day: 200,
      practiceVerified: true,
    });
    expect(verified.status).toBe('verified');
    const payment = ecosystemCreditPaymentCents(
      program,
      verified.creditsIssued ?? 0,
    );
    expect(payment).toBeGreaterThan(0);
    expect(
      ecosystemPermanenceClawback({
        record: verified,
        program,
        yearsHeld: 0,
      }),
    ).toEqual({
      clawbackCents: 0,
      status: 'cancelled',
      reason: 'permanence_breach',
    });
    expect(
      ecosystemPendingClawbackCents(verified, program, {
        yearIndex: 0,
        day: 250,
      }),
    ).toBe(0);
    const settled = ecosystemSettlementMarker(verified, {
      yearIndex: 0,
      day: 300,
    });
    expect(
      ecosystemPermanenceClawback({
        record: settled,
        program,
        yearsHeld: 0,
      }),
    ).toEqual({
      clawbackCents: payment * ECOSYSTEM_EARLY_EXIT_CLAWBACK_MULTIPLIER,
      status: 'cancelled',
      reason: 'permanence_breach',
    });
  });
});
