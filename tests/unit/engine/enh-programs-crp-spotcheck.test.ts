/** Programs readout and once-only guards: CRP state, spot-check outcome, no double post. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { createMarketState } from '../../../src/farmbench/engine/markets.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  FSA_PAID_PREFIX,
  FSA_PAYMENT_DAY,
  postFsaArcPlc,
} from '../../../src/farmbench/engine/programs.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { financeToolEntries } from '../../../src/farmbench/tools/registry/finance.ts';
import { observeToolEntries } from '../../../src/farmbench/tools/registry/observe.ts';
import type { OrderedToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-programs-crp-spotcheck]]
const SEED = 'enh-programs-crp-spotcheck';

/** Finds one ordered tool entry by name. */
function tool(
  entries: readonly OrderedToolDefinition[],
  name: string,
): OrderedToolDefinition['tool'] {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`${name} tool not registered`);
  return entry.tool;
}

/** A corn stand on every field, so planted-acre evidence is the field total. */
function cornFields(state: FarmState): FarmState['fields'] {
  return state.fields.map((field) => ({
    ...field,
    cropStand: createCropStand({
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
  }));
}

/** PLC election, a filed acreage report and (optionally) closed documents. */
async function programState(options: {
  readonly filedAcres: (plantedAcres: number) => number;
  readonly documentsClosed?: boolean;
}): Promise<FarmState> {
  const run = await createRun({ seed: SEED });
  const fields = cornFields(run.state);
  const plantedAcres = fields.reduce((total, field) => total + field.acres, 0);
  return {
    ...run.state,
    fields,
    market: createMarketState({ corn: 300 }),
    clock: { ...run.state.clock, yearIndex: 0, day: FSA_PAYMENT_DAY },
    programsState: {
      applications: [
        'arc_plc:PLC:corn',
        `acreage_report:0:corn:${options.filedAcres(plantedAcres)}:100`,
        ...(options.documentsClosed === true
          ? ['program_docs_closed:0:arc_plc']
          : []),
      ],
      funds: {},
    },
  };
}

describe('programs structured readouts', () => {
  test('get_programs returns CRP enrollment as structured program state', async () => {
    const run = await createRun({ seed: SEED });
    const state: FarmState = {
      ...run.state,
      programsState: {
        applications: ['crp:home_place_40'],
        funds: {},
      },
    };
    const result = tool(observeToolEntries, 'get_programs').invoke(state, {});
    expect(result.code).toBe('OK');
    const data = result.data as {
      applications: string[];
      programs: Record<string, unknown>[];
    };
    expect(data.applications).toContain('crp:home_place_40');
    const crp = data.programs.find((entry) => entry['programId'] === 'crp');
    expect(crp).toMatchObject({
      parcels: ['home_place_40'],
      contractLengthYears: { min: 10, max: 15 },
      paymentMonth: 10,
      annualCapCents: 5_000_000,
      enablingTool: 'enroll_crp',
    });
  });

  test('get_fsa_payment returns the structured spot-check outcome', async () => {
    const state = await programState({
      filedAcres: (plantedAcres) => plantedAcres * 2,
    });
    const result = tool(financeToolEntries, 'get_fsa_payment').invoke(state, {
      programId: 'arc_plc',
      crop: 'corn',
      spotCheck: true,
    });
    expect(result.code).toBe('ACREAGE_SPOT_CHECK_FAILED');
    const check = (
      result.data as {
        acreageSpotCheck: {
          passed: boolean;
          code: string;
          filedAcres: number;
          plantedAcres: number;
          varianceAcres: number;
          variancePct: number;
          tolerancePct: number;
        };
      }
    ).acreageSpotCheck;
    expect(check.passed).toBe(false);
    expect(check.code).toBe('FILED_EXCEEDS_PLANTED');
    expect(check.filedAcres).toBe(check.plantedAcres * 2);
    expect(check.varianceAcres).toBe(check.plantedAcres);
    expect(check.variancePct).toBe(100);
    expect(check.tolerancePct).toBe(5);
  });
});

describe('program once-only guards', () => {
  test('a rejected spot check posts nothing and stays rejected on replay', async () => {
    const state = await programState({
      filedAcres: (plantedAcres) => plantedAcres * 2,
    });
    const govBefore = accountBalanceCents(state.ledger, 'gov_payments');
    const first = postFsaArcPlc(state, state.clock);
    const second = postFsaArcPlc(first, first.clock);
    for (const after of [first, second]) {
      expect(accountBalanceCents(after.ledger, 'gov_payments')).toBe(govBefore);
      expect(
        after.ledger.postings.filter((posting) =>
          posting.memo.startsWith('FSA '),
        ),
      ).toHaveLength(0);
      expect(
        after.programsState?.applications.filter((application) =>
          application.startsWith(FSA_PAID_PREFIX),
        ),
      ).toHaveLength(0);
      expect(
        after.notices.filter(
          (notice) => notice.code === 'ACREAGE_SPOT_CHECK_FAILED',
        ),
      ).toHaveLength(1);
    }
  });

  test('a paid year carries the persisted marker and a ledger once key', async () => {
    const state = await programState({
      filedAcres: (plantedAcres) => plantedAcres,
      documentsClosed: true,
    });
    const govBefore = accountBalanceCents(state.ledger, 'gov_payments');
    const paid = postFsaArcPlc(state, state.clock);
    expect(accountBalanceCents(paid.ledger, 'gov_payments')).toBeGreaterThan(
      govBefore,
    );
    expect(paid.programsState?.applications).toContain(
      `${FSA_PAID_PREFIX}0:corn`,
    );
    const paymentPostings = paid.ledger.postings.filter((posting) =>
      posting.memo.startsWith('FSA PLC payment'),
    );
    expect(paymentPostings).toHaveLength(1);
    expect(paymentPostings[0]?.onceKey).toBe('fsa-arc-plc-payment:0:corn');

    const again = postFsaArcPlc(paid, paid.clock);
    expect(accountBalanceCents(again.ledger, 'gov_payments')).toBe(
      accountBalanceCents(paid.ledger, 'gov_payments'),
    );
    expect(
      again.ledger.postings.filter((posting) =>
        posting.memo.startsWith('FSA PLC payment'),
      ),
    ).toHaveLength(1);

    // The ledger once key is independent of the persisted marker: losing the
    // marker cannot reopen the same year's payment.
    const markerLost: FarmState = {
      ...paid,
      programsState: {
        applications: (paid.programsState?.applications ?? []).filter(
          (application) => application !== `${FSA_PAID_PREFIX}0:corn`,
        ),
        funds: paid.programsState?.funds ?? {},
      },
    };
    const replayed = postFsaArcPlc(markerLost, markerLost.clock);
    expect(accountBalanceCents(replayed.ledger, 'gov_payments')).toBe(
      accountBalanceCents(paid.ledger, 'gov_payments'),
    );
    expect(
      replayed.ledger.postings.filter((posting) =>
        posting.memo.startsWith('FSA PLC payment'),
      ),
    ).toHaveLength(1);
  });
});
