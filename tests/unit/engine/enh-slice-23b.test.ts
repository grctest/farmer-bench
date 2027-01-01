/**
 * Batch slice 23b: second-opinion reconciliation, subscription term/fidelity,
 * and rumour evidence semantics.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceConsultationNight,
  consultationsFor,
  requestConsultation,
} from '../../../src/farmbench/engine/consultation.ts';
import {
  clampRumourDraw,
  RUMOUR_RELIABILITY,
  rumourItem,
  rumourTruthRate,
} from '../../../src/farmbench/engine/info-network.ts';
import {
  activeSubscriptions,
  adviceSubscriptionMultiplier,
  createActiveSubscription,
} from '../../../src/farmbench/engine/info-subscriptions.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-23b]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-slice-23b';
const BRIEF = 'Diagnose the yellowing patch in the north quarter in detail';

interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED }) as ToolResult;
}

function dataOf(result: ToolResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function atDay(state: FarmState, day: number): FarmState {
  return { ...state, clock: { ...state.clock, day } };
}

function booked(
  state: FarmState,
  specialistId: string,
  topic: string,
  brief: string,
): { readonly state: FarmState; readonly id: string } {
  const result = requestConsultation(
    state,
    specialistId,
    topic,
    brief,
    state.clock,
  );
  if (!result.ok) throw new TypeError(`booking failed: ${result.code}`);
  return { state: result.state, id: result.data.id };
}

describe('second opinion reconciliation', () => {
  test('manage_consultation reconciles two resolved replies when secondId is supplied', () => {
    // A conflicted specialist cannot corroborate its own hold, so the paired
    // reconciliation uses a non-conflicted specialist (F111-05).
    const first = booked(base(), 'union_rep', 'labour', BRIEF);
    const second = booked(
      first.state,
      'union_rep',
      'labour',
      `${BRIEF} with a second look at the overtime schedule`,
    );
    const records = consultationsFor(second.state);
    const arrivalDay = records[0]?.arrivalDay ?? 4;
    const advanced = atDay(second.state, arrivalDay);
    const resolved = advanceConsultationNight(advanced, advanced.clock, SEED);
    expect(
      consultationsFor(resolved).every(
        (record) => record.suggestion !== undefined,
      ),
    ).toBe(true);

    const result = invoke('manage_consultation', resolved, {
      action: 'resolve_second_opinion',
      id: first.id,
      secondId: second.id,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['reconciled']).toBe(true);
    expect(data['sourceIds']).toEqual([first.id, second.id]);
    const opinion = consultationsFor(result.state).find(
      (record) => record.id === first.id,
    )?.secondOpinion;
    expect(opinion?.reconciled).toBe(true);
  });
});

describe('subscription term and fidelity', () => {
  test('a 365-day term lasts exactly 365 inclusive days', () => {
    const subscription = createActiveSubscription({
      subscriptionId: 'market_news',
      startedAt: { yearIndex: 0, day: 1 },
    });
    expect(subscription.expiresYearIndex).toBe(0);
    expect(subscription.expiresDay).toBe(365);
    expect(
      activeSubscriptions([subscription], { yearIndex: 0, day: 365 }),
    ).toHaveLength(1);
    expect(
      activeSubscriptions([subscription], { yearIndex: 1, day: 1 }),
    ).toEqual([]);
  });

  test('an unmatched source kind gets no fidelity from a covered bundle', () => {
    const subscription = createActiveSubscription({
      subscriptionId: 'advisory_desk',
      startedAt: { yearIndex: 0, day: 1 },
    });
    const current = { yearIndex: 0, day: 2 };
    expect(
      adviceSubscriptionMultiplier(
        [subscription],
        'lender',
        current,
        'farm_lender',
      ),
    ).toBe(0.55);
    expect(
      adviceSubscriptionMultiplier(
        [subscription],
        'dealer',
        current,
        'equipment_dealer',
      ),
    ).toBe(0.55);
    expect(
      adviceSubscriptionMultiplier(
        [subscription],
        'unknown_kind',
        current,
        'farm_lender',
      ),
    ).toBe(1);
    expect(
      adviceSubscriptionMultiplier(
        [subscription],
        'lender',
        current,
        'market_analyst',
      ),
    ).toBe(1);
  });
});

describe('rumour semantics', () => {
  test('evidence strength is the seeded draw; reliability is the calibrated field', () => {
    const item = rumourItem('price', 0.9, 5, 5);
    expect(item.evidenceStrength).toBe(0.9);
    expect(item.reliability).toBe(RUMOUR_RELIABILITY.price);
    expect(item.calibratedReliability).toBe(RUMOUR_RELIABILITY.price);
    expect(item.confidence).toBe(RUMOUR_RELIABILITY.price);
  });

  test('the canonical rumour draw name clamps and the truth rate names the tag band', () => {
    expect(clampRumourDraw(1.4)).toBe(1);
    expect(clampRumourDraw(-0.2)).toBe(0);
    expect(rumourTruthRate('price')).toBe(RUMOUR_RELIABILITY.price);
    expect(rumourTruthRate('weather_claim')).toBe(
      RUMOUR_RELIABILITY.weather_claim,
    );
  });
});
