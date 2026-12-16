import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  createAgronomySystem,
  cropFullyCommittedForField,
  croppingFractionForField,
} from '../src/farmbench/engine/agronomy.ts';
import { clockAtTick } from '../src/farmbench/engine/clock.ts';
import { createRun } from '../src/farmbench/engine/facade.ts';
import {
  advanceLandEnterpriseNight,
  croppingAcresForLandEnterprise,
  enrollLandEnterprise,
  LAND_ENTERPRISES,
  publishedLandEnterpriseBands,
} from '../src/farmbench/engine/land-enterprises.ts';
import { postLedgerEntry } from '../src/farmbench/engine/ledger.ts';
import { createCropStand } from '../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { runTick } from '../src/farmbench/engine/tick.ts';
import {
  planHarvestFanout,
  planPlantFanout,
  rejectOversizedCroppingOrder,
  zonesWithinCroppingAcres,
} from '../src/farmbench/engine/zone-fanout.ts';
import {
  createSession,
  invokeTool,
} from '../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-root#Top-level tests#land-enterprise-gates]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function fullyCommittedStand() {
  return createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    upperTempC: 30,
    gddTarget: 1_000,
    plantingDay: 160,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 500,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
}

describe('T12-03 crop acres scope development, not a blanket multiplier', () => {
  test('croppable acres are the stand acreage basis', () => {
    const field = { acres: 100, enrolledAcres: 40 };
    expect(croppingAcresForLandEnterprise(field)).toBe(60);
    expect(croppingFractionForField(field as never)).toBeCloseTo(0.6, 8);
    expect(
      cropFullyCommittedForField({
        ...field,
        enterpriseUse: 'conservation_easement',
      } as never),
    ).toBe(false);
    expect(
      cropFullyCommittedForField({
        acres: 100,
        enrolledAcres: 100,
        enterpriseUse: 'conservation_easement',
      } as never),
    ).toBe(true);
  });

  test('partial enrollment does not scale per-field crop development', () => {
    const clock = clockAtTick((160 - 1) * 4 + 1);
    const stand = fullyCommittedStand();
    const base = buildStartingState(catalog);
    const fields = base.fields.map((candidate, index) =>
      index === 0 ? { ...candidate, cropStand: stand } : candidate,
    );
    const state = { ...base, clock, fields };
    const plain = runTick(state, [createAgronomySystem(10)], {
      seed: 't12-03',
    });
    const partial = runTick(
      {
        ...state,
        fields: fields.map((candidate, index) =>
          index === 0 ? { ...candidate, enrolledAcres: 40 } : candidate,
        ),
      },
      [createAgronomySystem(10)],
      { seed: 't12-03' },
    );
    const plainGdd = plain.fields[0]?.cropStand?.gddAccrued ?? 0;
    const partialGdd = partial.fields[0]?.cropStand?.gddAccrued ?? 0;
    expect(plainGdd).toBeGreaterThan(0);
    expect(partialGdd).toBe(plainGdd);
  });

  test('zone fan-out advances only zones inside croppable acres', () => {
    const zones = [
      { id: 'Z-1', acres: 40 },
      { id: 'Z-2', acres: 40 },
      { id: 'Z-3', acres: 40 },
    ];
    expect(
      zonesWithinCroppingAcres(zones, { acres: 120, enrolledAcres: 40 }),
    ).toEqual(['Z-1', 'Z-2']);
    expect(zonesWithinCroppingAcres(zones, { acres: 120 })).toEqual([
      'Z-1',
      'Z-2',
      'Z-3',
    ]);
  });

  test('oversized plant and harvest fan-outs are refused with an enabling tool', () => {
    const zones = [
      { id: 'Z-1', acres: 40 },
      { id: 'Z-2', acres: 40 },
    ];
    const field = { acres: 80, enrolledAcres: 50 };
    const plant = planPlantFanout(zones, ['Z-1', 'Z-2'], {
      cropId: 'corn',
      day: 160,
      yearIndex: 0,
      soilTempC: 20,
      catalogMaxYield: 200,
      croppingAcresField: field,
    });
    expect(plant.every((line) => line.code === 'ACRES_EXCEED_CROPPABLE')).toBe(
      true,
    );
    const harvest = planHarvestFanout(zones, ['Z-1', 'Z-2'], 200, 0, field);
    expect(
      harvest.every((line) => line.code === 'ACRES_EXCEED_CROPPABLE'),
    ).toBe(true);
    const gate = rejectOversizedCroppingOrder(field, 30, 'plant');
    expect(gate.ok).toBe(true);
    expect(gate.croppingAcres).toBe(30);
    expect(rejectOversizedCroppingOrder(field, 31, 'harvest')).toMatchObject({
      ok: false,
      code: 'ACRES_EXCEED_CROPPABLE',
      enablingTool: 'terminate_land_enterprise',
    });
  });
});

describe('T12-03 published payment day with enrollment-time authority', () => {
  test('published bands carry a payment due day and the booking authority', () => {
    for (const band of publishedLandEnterpriseBands()) {
      expect(band.paymentDueDay).toBe(LAND_ENTERPRISES[band.id].paymentDueDay);
      expect(band.paymentAuthority).toBe('enrollment');
    }
  });

  test('enrollment books once with a keyed posting and Night never rebooks', () => {
    const state = buildStartingState(catalog);
    const enrolled = enrollLandEnterprise(
      state,
      FIELD,
      'conservation_easement',
      10,
      state.clock,
    );
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) throw new TypeError('enroll failed');
    expect(enrolled.data.enrollment.paymentDueDay).toBe(
      LAND_ENTERPRISES.conservation_easement.paymentDueDay,
    );
    expect(enrolled.state.finance.cashCents).toBeGreaterThan(
      state.finance.cashCents,
    );
    const onceKey = `land-payment:${enrolled.data.enrollment.id}`;
    expect(
      enrolled.state.ledger.postings.some(
        (posting) => posting.onceKey === onceKey,
      ),
    ).toBe(true);
    const replay = postLedgerEntry(
      enrolled.state.ledger,
      state.clock,
      'replay',
      [
        { accountId: 'gov_payments', direction: 'debit', amountCents: 1 },
        { accountId: 'cash', direction: 'credit', amountCents: 1 },
      ],
      onceKey,
    );
    expect(replay).toBe(enrolled.state.ledger);
    const night = advanceLandEnterpriseNight(enrolled.state, {
      ...state.clock,
      day: enrolled.data.enrollment.paymentDueDay ?? 30,
      phase: 'night',
    });
    expect(night.ledger.postings).toHaveLength(
      enrolled.state.ledger.postings.length,
    );
  });
});

describe('T12-03 land-rights quotes stay labelled advisory in reads', () => {
  test('get_field_status publishes quotes without any ledger posting', async () => {
    const run = await createRun({ seed: 't12-03-land-rights' });
    const session = createSession(run);
    const before = session.run.state.ledger.postings.length;
    const status = await invokeTool(session, 'get_field_status', {
      field_ids: [FIELD],
    });
    expect(status.code).toBe('OK');
    const rows =
      (status.data as { fields?: readonly Record<string, unknown>[] }).fields ??
      [];
    const advisory = rows[0]?.['landRightsAdvisory'] as
      | Record<string, unknown>
      | undefined;
    expect(advisory).toBeDefined();
    if (advisory === undefined) throw new TypeError('no advisory');
    expect(advisory['advisory']).toBe(true);
    expect(advisory['advisoryOnly']).toBe(true);
    expect(advisory['settlementAuthority']).toBe('none');
    expect(advisory['noLedgerPosting']).toBe(true);
    expect(advisory['seedProductionContractQuoteCents']).toBeGreaterThan(0);
    expect(session.run.state.ledger.postings).toHaveLength(before);
  });
});
