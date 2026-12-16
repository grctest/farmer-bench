/**
 * Wave A observation contract: one basis label for every projected number
 * (P-08-3) and the perennial bearing gate stated against the run horizon
 * (P-02-6).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  establishBlock,
  PERENNIAL_RUN_HORIZON_YEARS,
  perennialBlockView,
} from '../../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-wave-a-basis-bearing]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const SEED = 'wave-a-basis';

type BasisNode = Record<string, unknown>;

function isRecord(value: unknown): value is BasisNode {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

interface WalkHit {
  readonly path: string;
  readonly node: BasisNode;
}

function walkObjects(value: unknown): WalkHit[] {
  const hits: WalkHit[] = [];
  const visit = (current: unknown, path: string): void => {
    if (Array.isArray(current)) {
      for (const [index, item] of current.entries()) {
        visit(item, `${path}[${index}]`);
      }
      return;
    }
    if (!isRecord(current)) return;
    hits.push({ path, node: current });
    for (const [key, child] of Object.entries(current)) {
      visit(child, path === '' ? key : `${path}.${key}`);
    }
  };
  visit(value, '');
  return hits;
}

function basisOf(value: unknown): unknown {
  return isRecord(value) ? value['basis'] : undefined;
}

function base(): FarmState {
  return buildStartingState(catalog);
}

function fundedBase(): FarmState {
  const state = base();
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Wave A test working capital',
    [
      { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 100_000_000,
      },
    ],
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function withAppleBlock(state: FarmState, clock = state.clock): FarmState {
  const result = establishBlock(state, FIELD, 'apple', 'open_center', clock);
  if (!result.ok) throw new TypeError(`establish failed: ${result.code}`);
  return result.state;
}

/** A state exercising the info-value noise/expiry, forecast and wildlife views. */
function richState(): FarmState {
  const state = withAppleBlock(fundedBase());
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('missing field');
  return {
    ...state,
    fields: [
      {
        ...field,
        wildlife: {
          controls: [],
          observations: [
            {
              id: 'WS-1',
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
              values: { deer: 0.6 },
            },
          ],
        },
      },
      ...state.fields.slice(1),
    ],
    extendedSystems: {
      ...state.extendedSystems,
      marketRhythm: { appliedReports: [] },
      infoNetwork: {
        ...state.extendedSystems?.infoNetwork,
        rumours: 0,
        subscriptionRecords: [
          {
            subscriptionId: 'weather_feed',
            kind: 'weather',
            startedAt: { yearIndex: state.clock.yearIndex, day: 1 },
            expiresYearIndex: state.clock.yearIndex + 1,
            expiresDay: 1,
            costCents: 18_000,
            noiseMultiplier: 0.65,
            coveredSourceIds: [],
            lagReductionDays: 0,
          },
        ],
        adviceReads: [
          {
            id: 'AR-1',
            sourceId: 'extension_bulletin',
            topic: 'price',
            value: 500,
            errorBand: 25,
            observedAt: { yearIndex: state.clock.yearIndex, day: 1 },
            expiresAt: { yearIndex: state.clock.yearIndex, day: 10 },
          },
        ],
      } as never,
    },
  };
}

describe('P-08-3 uniform basis labels', () => {
  test('every labeled slice is consistent and advisory labels never settle', () => {
    const observation = buildObservation(richState(), { seed: SEED });
    const labeled = walkObjects(observation).filter(
      (hit) => typeof hit.node['basis'] === 'string',
    );
    expect(labeled.length).toBeGreaterThanOrEqual(6);
    for (const hit of labeled) {
      const basis = hit.node['basis'];
      if (basis === 'advisory-projection' || basis === 'advisory-forecast') {
        expect(hit.node['settlementInput'], hit.path).toBe(false);
      }
      if (basis === 'persisted-state') {
        expect(typeof hit.node['settlementInput'], hit.path).toBe('boolean');
      }
    }
  });

  test('the report-cited info noise/expiry and forecast surfaces carry a basis', () => {
    const observation = buildObservation(richState(), { seed: SEED });
    expect(basisOf(observation.info)).toBe('advisory-projection');
    expect(observation.info?.settlementInput).toBe(false);
    const read = observation.info?.adviceReads[0];
    expect(basisOf(read)).toBe('advisory-projection');
    expect(read?.settlementInput).toBe(false);
    expect(read?.expiresAt.day).toBe(10);
    expect(basisOf(observation.v6?.forecast)).toBe('advisory-forecast');
    expect(basisOf(observation.marketReport)).toBe('advisory-forecast');
    expect(basisOf(observation.weather?.forecastBand)).toBe(
      'advisory-forecast',
    );
    expect(basisOf(observation.infrastructure?.winterisation)).toBe(
      'advisory-forecast',
    );
    const wildlife = observation.alerts.find((alert) =>
      alert.id.startsWith('wildlife:'),
    );
    expect(basisOf(wildlife)).toBe('advisory-projection');
    expect(wildlife?.settlementInput).toBe(false);
    const wildlifeRead = observation.fields.find(
      (field) => field.wildlifeObservation !== undefined,
    )?.wildlifeObservation;
    expect(basisOf(wildlifeRead)).toBe('advisory-projection');
    expect(wildlifeRead?.settlementInput).toBe(false);
    expect(wildlifeRead?.pressure).toBe(0.6);
    expect(wildlifeRead?.observationAgeDays).toBe(0);
    expect(wildlifeRead?.stale).toBe(false);
  });

  test('a stale wildlife sighting reports its age with null pressure', () => {
    const state = richState();
    const later = {
      ...state,
      clock: { ...state.clock, day: state.clock.day + 40 },
    };
    const observation = buildObservation(later, { seed: SEED });
    const read = observation.fields.find(
      (field) => field.wildlifeObservation !== undefined,
    )?.wildlifeObservation;
    expect(read?.stale).toBe(true);
    expect(read?.pressure).toBeNull();
    expect(read?.observationAgeDays).toBe(40);
    expect(read?.settlementInput).toBe(false);
  });

  test('every forecast/projection-shaped number sits under an advisory label', () => {
    const observation = buildObservation(richState(), { seed: SEED });
    const projectedKey =
      /forecast|projection|advisory|noise|accuracy|bias|expires|bearing|spread|confidence|p10|p50|p90/i;
    const uncovered: string[] = [];
    let checked = 0;
    const visit = (
      value: unknown,
      path: string,
      advisoryAncestor: boolean,
    ): void => {
      if (Array.isArray(value)) {
        for (const [index, item] of value.entries()) {
          visit(item, `${path}[${index}]`, advisoryAncestor);
        }
        return;
      }
      if (!isRecord(value)) return;
      const basis = value['basis'];
      const labeled =
        advisoryAncestor ||
        basis === 'advisory-projection' ||
        basis === 'advisory-forecast';
      for (const [key, child] of Object.entries(value)) {
        const childPath = path === '' ? key : `${path}.${key}`;
        if (typeof child === 'number' && projectedKey.test(key)) {
          checked += 1;
          if (!labeled) uncovered.push(childPath);
        }
        visit(child, childPath, labeled);
      }
    };
    visit(observation, '', false);
    expect(checked).toBeGreaterThan(0);
    expect(uncovered).toEqual([]);
  });

  test('projection and forecast ids stay disjoint from persisted settlement ids', () => {
    const observation = buildObservation(richState(), { seed: SEED });
    const settlement = observation.settlementBasis;
    expect(settlement?.basis).toBe('persisted-settlement-input');
    expect(settlement?.projectionsExcludedFromSettlement).toBe(true);
    const persisted = new Set(settlement?.persistedIds ?? []);
    for (const id of [
      ...(settlement?.projectionIds ?? []),
      ...(settlement?.forecastIds ?? []),
    ]) {
      expect(persisted.has(id)).toBe(false);
    }
    expect(settlement?.forecastIds).toContain('v6:forecast');
  });
});

describe('P-02-6 perennial bearing gate', () => {
  test('the block readout states bears-in years and the run horizon', () => {
    const state = withAppleBlock(fundedBase());
    const observation = buildObservation(state, { seed: SEED });
    const block = observation.fields.find(
      (field) => field.perennialBlock !== undefined,
    )?.perennialBlock;
    expect(block).toBeDefined();
    expect(block?.yearsToBearing).toBe(3);
    expect(block?.horizonYears).toBe(PERENNIAL_RUN_HORIZON_YEARS);
    expect(block?.bearsWithinHorizon).toBe(false);
    expect(block?.nextHarvestYearIndex).toBe(3);
    expect(block?.basis).toBe('advisory-projection');
    expect(block?.settlementInput).toBe(false);
  });

  test('the horizon flag flips once the bearing year is reached', () => {
    const state = withAppleBlock(fundedBase());
    const juvenile = perennialBlockView(state, state.fields[0] as never);
    expect(juvenile?.bearsWithinHorizon).toBe(false);
    const bearingClock = { ...state.clock, yearIndex: 3 };
    const bearing = perennialBlockView(
      { ...state, clock: bearingClock },
      state.fields[0] as never,
    );
    expect(bearing?.yearsToBearing).toBe(0);
    expect(bearing?.bearsWithinHorizon).toBe(true);
  });
});
