import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  normalizeCalibratedSpeciesId,
  normalizeLivestockSpeciesId,
} from '../src/farmbench/engine/calibrated-livestock.ts';
import {
  latestHerdDiagnostics,
  recordCareTask,
  recordStateDiagnostics,
} from '../src/farmbench/engine/care.ts';
import {
  advanceIncidentsNight,
  openIncident,
} from '../src/farmbench/engine/emergency-response.ts';
import {
  assessCopperPoisoning,
  COPPER_MG_PER_KG_CATTLE_MINERAL,
  COPPER_TOXICITY_WITHDRAWAL_DAYS,
} from '../src/farmbench/engine/livestock-nutrition.ts';
import {
  evaluateRation,
  FEED_COMPOSITION_CATALOG,
  feedHazardFromCatalog,
  TMR_COMPONENTS,
} from '../src/farmbench/engine/livestock-ration.ts';
import { buildObservation } from '../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit-root#Top-level tests#ration-copper-safety]]
const catalog = await loadCatalogBundle();
const SEED = 'ration-copper-safety';
const context = { catalog, seed: SEED };

function withHerd(
  state: FarmState,
  speciesId: string,
  head: number,
): { state: FarmState; herdId: string } {
  const bought = buyLivestock(state, { speciesId, head }, context);
  if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
  const herd = bought.state.livestock.find(
    (candidate) => candidate.speciesId === speciesId,
  );
  if (herd === undefined) throw new Error('missing bought herd');
  return { state: bought.state, herdId: herd.id };
}

function withLot(
  state: FarmState,
  id: string,
  productId: string,
  quantity = 1000,
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      { id, productId, quantity, unit: 'kg', valueCents: quantity * 30 },
    ],
  };
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('ration completeness and feed composition', () => {
  test('a label-only TMR is a 0.75 substitute until components are persisted', () => {
    const labelOnly = evaluateRation('dairy_cow', ['tmr-ration']);
    expect(labelOnly.complete).toBe(false);
    expect(labelOnly.code).toBe('RATION_INCOMPLETE');
    expect(labelOnly.outputMultiplier).toBe(0.75);
    expect(labelOnly.missing).toEqual([...TMR_COMPONENTS]);

    const persisted = evaluateRation('dairy_cow', ['tmr-ration'], undefined, [
      ...TMR_COMPONENTS,
    ]);
    expect(persisted.complete).toBe(true);
    expect(persisted.outputMultiplier).toBe(1);
  });

  test('copper mg/kg and species scope are catalog fields read by the assessment', () => {
    const mineral = FEED_COMPOSITION_CATALOG['mineral-mix'];
    const sheepMineral = FEED_COMPOSITION_CATALOG['sheep-mineral'];
    expect(mineral?.copperMgPerKg).toBe(160);
    expect(mineral?.speciesScope).not.toContain('sheep');
    expect(sheepMineral?.copperMgPerKg).toBe(0);
    expect(COPPER_MG_PER_KG_CATTLE_MINERAL).toBe(mineral?.copperMgPerKg ?? -1);

    const dosed = assessCopperPoisoning({
      speciesId: 'ewe',
      productId: 'mineral-mix',
      quantityKg: 1,
      head: 10,
    });
    expect(dosed.poisoned).toBe(true);
    expect(dosed.doseMgPerHead).toBe(16);
    expect(dosed.withdrawalDays).toBe(COPPER_TOXICITY_WITHDRAWAL_DAYS);
    expect(
      assessCopperPoisoning({
        speciesId: 'sheep',
        productId: 'sheep-mineral',
        quantityKg: 4,
        head: 10,
      }).poisoned,
    ).toBe(false);
    expect(
      assessCopperPoisoning({
        speciesId: 'beef_cow_calf',
        productId: 'mineral-mix',
        quantityKg: 4,
        head: 10,
      }).poisoned,
    ).toBe(false);
    expect(normalizeLivestockSpeciesId(' EWE ')).toBe('sheep');
    expect(normalizeCalibratedSpeciesId('swine_finish')).toBe('swine_finish');
  });

  test('the feed hazard table is catalog-derived and species-normalized', () => {
    expect(feedHazardFromCatalog('mineral-mix', 'lamb')?.code).toBe(
      'COPPER_TOXICITY',
    );
    expect(feedHazardFromCatalog('mineral-mix', 'feeder_cattle')).toBeNull();
    expect(feedHazardFromCatalog('sheep-mineral', 'sheep')).toBeNull();
  });
});

describe('feeding gates and copper settlement', () => {
  test('an incomplete declared ration is refused unless the haircut is opted in', () => {
    const { state, herdId } = withHerd(
      buildStartingState(catalog),
      'beef_cow_calf',
      10,
    );
    const stocked = withLot(
      withLot(state, 'T-HAY', 'hay'),
      'T-GRAIN',
      'cattle-grain',
    );
    const args = {
      action: 'feed',
      herdId,
      inventoryLotId: 'T-HAY',
      quantityKg: 40,
      components: ['hay', 'cattle-grain'],
      rationPolicy: 'strict',
    };
    const refused = manageLivestock(stocked, args, context);
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(refused)['rejectionCode']).toBe('RATION_INCOMPLETE');
    expect(dataOf(refused)['enablingTool']).toBe('manage_livestock');
    expect(refused.state).toBe(stocked);

    const accepted = manageLivestock(
      stocked,
      { ...args, allowIncompleteRation: true },
      context,
    );
    expect(accepted.code).toBe('OK');
    expect(dataOf(accepted)['rationComplete']).toBe(false);
    expect(dataOf(accepted)['outputMultiplier']).toBe(0.7);
  });

  test('allowHazard copper books the poisoning path, withdrawal and vet cost', () => {
    const { state, herdId } = withHerd(
      buildStartingState(catalog),
      'sheep',
      10,
    );
    const stocked = withLot(state, 'T-MIN', 'mineral-mix', 100);
    const cashBefore = stocked.finance.cashCents;
    const fed = manageLivestock(
      stocked,
      {
        action: 'feed',
        herdId,
        inventoryLotId: 'T-MIN',
        quantityKg: 10,
        allowHazard: true,
      },
      context,
    );
    expect(fed.code).toBe('OK');
    const data = dataOf(fed);
    expect(data['hazard']).toBe('COPPER_TOXICITY');
    expect(data['copperPoisoning']).toBe(true);
    expect(data['copperWithdrawalDays']).toBe(28);
    expect(data['copperVetCostCents']).toBeGreaterThan(0);
    expect(fed.state.finance.cashCents).toBeLessThan(cashBefore);

    const herd = fed.state.livestock.find(
      (candidate) => candidate.id === herdId,
    );
    expect(herd?.treatments?.length ?? 0).toBeGreaterThan(0);
    expect(
      herd?.care?.diagnostics?.some((row) => row.kind === 'quarantine'),
    ).toBe(true);
    const repeated = manageLivestock(
      fed.state,
      {
        action: 'feed',
        herdId,
        inventoryLotId: 'T-MIN',
        quantityKg: 10,
        allowHazard: true,
      },
      context,
    );
    expect(dataOf(repeated)['copperAlreadyDosed']).toBe(true);
    expect(dataOf(repeated)['copperVetCostCents']).toBe(0);
  });
});

describe('persisted diagnostics and incident loss dedupe', () => {
  test('BCS, FEC and quarantine readings persist and surface in observation', () => {
    const base = buildStartingState(catalog);
    const source = base.livestock[0] as HerdState;
    const seeded: FarmState = {
      ...base,
      livestock: [
        {
          ...source,
          conditionScoreHistory: [3, 3.25],
          parasiteProgramme: { fecEpg: 140 },
          disease: {
            pathogen: 'respiratory',
            severity: 0.4,
            daysRemaining: 10,
            quarantined: true,
          },
        },
      ],
    };
    const cared = recordCareTask(seeded, source.id, 'inspect', seeded.clock);
    const diagnosed = cared.livestock[0] as HerdState;
    expect(latestHerdDiagnostics(diagnosed).map((row) => row.kind)).toEqual([
      'bcs',
      'fec',
      'quarantine',
    ]);
    expect(recordStateDiagnostics(diagnosed, seeded.clock)).toBe(diagnosed);

    const observation = buildObservation(cared);
    const row = observation.readiness.herdCare.find(
      (candidate) => candidate.herdId === source.id,
    );
    expect(row?.diagnostics?.map((entry) => entry.kind)).toEqual([
      'bcs',
      'fec',
      'quarantine',
    ]);
  });

  test('an overdue incident posts one bounded loss per deadline key', () => {
    const base = buildStartingState(catalog);
    const opened = openIncident(base, 'barn_fire', base.clock, SEED);
    if (!opened.ok) throw new Error('incident did not open');
    const later = { ...opened.state, clock: { ...base.clock, day: 5 } };
    const first = advanceIncidentsNight(later, later.clock);
    const second = advanceIncidentsNight(first, later.clock);
    expect(second.finance.cashCents).toBe(first.finance.cashCents);
    expect(
      first.extendedSystems?.incidents?.[0]?.lossDeadlineKeys?.length,
    ).toBe(1);
    const nextDay = { ...second, clock: { ...later.clock, day: 6 } };
    const third = advanceIncidentsNight(nextDay, nextDay.clock);
    expect(third.finance.cashCents).toBeLessThan(second.finance.cashCents);
    expect(
      third.extendedSystems?.incidents?.[0]?.lossDeadlineKeys?.length,
    ).toBe(2);
  });
});
