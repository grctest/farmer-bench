import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import {
  depopulationPlan,
  isNotifiablePathogen,
  NATURAL_NOTIFIABLE_PATHOGENS,
  orderStandstill,
  REPORTABLE_PATHOGENS,
  SWINE_REPORTABLE_PATHOGENS,
  standstillStatus,
} from '../../../src/farmbench/engine/livestock-reportable.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  fallbackArgKeysFor,
  V3_HANDLER_ARG_KEYS,
} from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#v3-crossfile-livestock]]
const catalog = await loadCatalogBundle();

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: 'v3-crossfile' });
}

function starter(): FarmState {
  return buildStartingState(catalog);
}

describe('v3 cross-file livestock wiring', () => {
  test('adult purchase uses the shared birth date helper with caller age ignored', () => {
    const bought = invoke('buy_livestock', starter(), {
      species: 'feedlot',
      head: 2,
      adult: true,
    });
    expect(bought.code).toBe('OK');
    const herd = bought.state.livestock.find(
      (candidate) =>
        candidate.id === (bought.data as { herdId: string }).herdId,
    );
    expect((bought.data as { ageDays: number }).ageDays).toBe(180);
    expect(herd?.daysSinceBirth).toBe(180);
    expect((bought.data as { ignoredArgs: string[] }).ignoredArgs).toContain(
      'adult',
    );
    for (const record of Object.values(
      bought.state.genetics?.records ?? {},
    ) as { bornYearIndex?: number; bornDay?: number }[]) {
      expect(record.bornYearIndex ?? 0).toBeGreaterThanOrEqual(0);
      expect(record.bornDay ?? 1).toBeGreaterThanOrEqual(1);
      expect(record.bornDay ?? 1).toBeLessThanOrEqual(365);
    }
    expect(() => assertStateInvariants(bought.state)).not.toThrow();
  });

  test('reserve report divides herd reserves by per-head need times head', () => {
    const state = starter();
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('missing starter herd');
    const animal = catalog.animals.animals.find(
      (candidate) => candidate.id === herd.speciesId,
    );
    if (animal === undefined) throw new Error('missing starter animal');
    const feedPerHead = animal.daily_feed_kg_per_head;
    const waterPerHead = animal.daily_water_l_per_head;
    const stocked: FarmState = {
      ...state,
      livestock: [
        {
          ...herd,
          head: 56,
          feedReserveKg: 500,
          feedReserveValueCents: 15_000,
          waterReserveL: 4000,
        },
      ],
    };
    const result = invoke('manage_livestock', stocked, {
      herdId: herd.id,
      action: 'reserves',
      tMinC: 5,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      feedDaysRemaining: number;
      waterDaysRemaining: number;
    };
    expect(data.feedDaysRemaining).toBeCloseTo(500 / (feedPerHead * 56), 1);
    expect(data.waterDaysRemaining).toBeCloseTo(4000 / (waterPerHead * 56), 1);
  });

  test('natural outbreaks and prrs are notifiable and indemnity is engine-owned', () => {
    expect((REPORTABLE_PATHOGENS as readonly string[]).includes('prrs')).toBe(
      true,
    );
    expect(SWINE_REPORTABLE_PATHOGENS).toContain('asf');
    expect(SWINE_REPORTABLE_PATHOGENS).toContain('prrs');
    expect(NATURAL_NOTIFIABLE_PATHOGENS).toContain('respiratory');
    expect(isNotifiablePathogen('respiratory')).toBe(true);
    const herd = {
      id: 'H-1',
      head: 10,
      valueCents: 10_000,
      healthPct: 100,
    } as unknown as HerdState;
    const respiratory = orderStandstill(herd, { pathogen: 'respiratory' });
    expect(respiratory.reportable).toBe(true);
    expect(standstillStatus(respiratory.herd).reportable).toBe(true);
    const plan = depopulationPlan(respiratory.herd, {
      headCount: 5,
      reason: 'containment',
    });
    expect(plan.indemnityCents).toBe(Math.round(plan.valueRemovedCents * 0.5));
  });

  test('processing is blocked by the unified quarantine and arrival gate', () => {
    const state = starter();
    const bought = invoke('buy_livestock', state, {
      species: 'feedlot',
      head: 5,
    });
    expect(bought.code).toBe('OK');
    const result = invoke('send_to_processing', bought.state, {
      species: 'feedlot',
      headCount: 2,
      pickupDay: state.clock.day,
    });
    expect(result.code).toBe('STANDSTILL_BLOCK');
    expect(
      (result.data as { daysRemaining: number }).daysRemaining,
    ).toBeGreaterThan(0);
  });

  test('bin entry rejects an unknown lot before writing state', async () => {
    const state = starter();
    const result = invoke('bin_entry', state, {
      oxygenPct: 20.9,
      crustedGrain: false,
      harnessUsed: true,
      standbyObserver: true,
      lotId: 'BOGUS-LOT',
    });
    expect(result.code).toBe('UNKNOWN_LOT');
    expect(result.state).toBe(state);
    const run = await createRun({ seed: 'v3-crossfile', catalog });
    expect(() => endPhase({ ...run, state: result.state })).not.toThrow();
  }, 20_000);

  test('herd status exposes reserve, housing, drench and alert projections', () => {
    const state = starter();
    const result = invoke('get_herd_status', state, { herdId: 'H-001' });
    expect(result.code).toBe('OK');
    const herd = (result.data as { herds: Record<string, unknown>[] }).herds[0];
    expect(herd?.['waterReserveL']).toBe(0);
    expect(herd?.['reserves']).toBeDefined();
    expect(herd?.['bcsTrend']).toBeDefined();
    expect(herd?.['housing']).toBeDefined();
    expect(herd?.['drench']).toBeDefined();
    expect(Array.isArray(herd?.['alerts'])).toBe(true);
    const withdrawn = invoke('manage_livestock', state, {
      herdId: 'H-001',
      action: 'treat',
      product: 'antibiotic',
      doseMlPerHead: 5,
      route: 'oral',
    });
    const status = invoke('get_herd_status', withdrawn.state, {
      herdId: 'H-001',
    });
    const after = (
      status.data as {
        herds: { alerts: { code: string }[] }[];
      }
    ).herds[0];
    expect(after?.alerts.map((alert) => alert.code)).toContain(
      'WITHDRAWAL_ACTIVE',
    );
  });

  test('acquisition arguments are provider-expressible', () => {
    expect(V3_HANDLER_ARG_KEYS).toContain('adult');
    expect(V3_HANDLER_ARG_KEYS).toContain('bred');
    expect(fallbackArgKeysFor('buy_livestock')).toContain('adult');
  });
});
