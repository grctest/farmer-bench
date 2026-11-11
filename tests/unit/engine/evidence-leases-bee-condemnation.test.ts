/** Evidence, leases and bee condemnation: forced treatment, crop-share settlement and exploit detection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  detectExploitPatterns,
  EXPLOIT_DETECTION_RULES,
  recordDetectedExploits,
  recordExploitEvidence,
} from '../../../src/farmbench/engine/evidence.ts';
import {
  cropShareSettlementCents,
  landlordStandingDelta,
  leaseNoticeRequiredDay,
  missedNoticeRecurrenceDay,
} from '../../../src/farmbench/engine/leases.ts';
import {
  beeFeedOrderEtaTicks,
  beeFeedTicksRemaining,
  FORCED_TREATMENT_STANDING_HIT,
  forcedTreatmentCondemnedKg,
  forcedTreatmentStandingHit,
} from '../../../src/farmbench/engine/operational-rule-helpers.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('forced bee treatment condemnation', () => {
  test('condemns every stored kilogram when supers are on', () => {
    expect(forcedTreatmentCondemnedKg(40, true)).toBe(40);
    expect(forcedTreatmentCondemnedKg(40, false)).toBe(0);
    expect(() => forcedTreatmentCondemnedKg(-1, true)).toThrow(RangeError);
    expect(forcedTreatmentStandingHit()).toBe(FORCED_TREATMENT_STANDING_HIT);
  });

  test('feed order eta and reserve ticks are accounted', () => {
    expect(beeFeedOrderEtaTicks(100, 100, 3)).toBe(3);
    expect(beeFeedOrderEtaTicks(100, 102, 3)).toBe(1);
    expect(beeFeedOrderEtaTicks(100, 110, 3)).toBe(0);
    expect(() => beeFeedOrderEtaTicks(100, 99, 3)).toThrow(RangeError);
    expect(beeFeedTicksRemaining(10, 2.5)).toBe(4);
    expect(beeFeedTicksRemaining(0, 2)).toBe(0);
    expect(beeFeedTicksRemaining(5, 0)).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('crop-share lease settlement', () => {
  test('settles the published landlord share', () => {
    const settlement = cropShareSettlementCents(100_000, 25);
    expect(settlement.landlordCents).toBe(25_000);
    expect(settlement.tenantCents).toBe(75_000);
    expect(() => cropShareSettlementCents(-1, 25)).toThrow(RangeError);
    expect(() => cropShareSettlementCents(100, 100)).toThrow(RangeError);
  });

  test('missed notice recurs to the next lease term deadline', () => {
    const base = leaseNoticeRequiredDay();
    expect(missedNoticeRecurrenceDay(365)).toBe(365 + base);
    expect(missedNoticeRecurrenceDay(730)).toBe(730 + base);
    expect(missedNoticeRecurrenceDay(365) + 365 - 365).toBe(365 + base);
    expect(() => missedNoticeRecurrenceDay(-1)).toThrow(RangeError);
  });

  test('landlord standing follows timely payment and obligations', () => {
    expect(landlordStandingDelta(true, true)).toBe(1);
    expect(landlordStandingDelta(true, false)).toBe(0);
    expect(landlordStandingDelta(false, true)).toBe(0);
    expect(landlordStandingDelta(false, false)).toBe(-1);
  });
});

describe('exploit detection rules', () => {
  test('publishes detection rules and scans clean state', () => {
    expect(EXPLOIT_DETECTION_RULES.length).toBeGreaterThanOrEqual(2);
    expect(detectExploitPatterns(buildStartingState(catalog))).toEqual([]);
  });

  test('records duplicate event ids as immutable evidence', () => {
    const state = buildStartingState(catalog);
    const event = state.events[0] ?? {
      id: 'EV-0-M-test',
      eventId: 'drought',
      name: 'Drought',
      yearIndex: 0,
      day: 1,
      phase: 'night' as const,
      startTick: 0,
      expiresAtTick: 4,
      severity: 'high' as const,
      affectedSystems: ['agronomy'],
    };
    const matched = detectExploitPatterns({ ...state, events: [event, event] });
    expect(matched.length).toBe(1);
    expect(matched[0]?.code).toBe('EXPLOIT_DUPLICATE_EVENT');
    expect(matched[0]?.sourceEventId).toBe(event.id);
  });

  test('recordDetectedExploits preserves all matches and prior evidence', () => {
    let state = recordExploitEvidence(buildStartingState(catalog), {
      code: 'EXPLOIT_PRIOR',
      detail: 'prior record',
    });
    const event = state.events[0] ?? {
      id: 'EV-0-M-chain',
      eventId: 'drought',
      name: 'Drought',
      yearIndex: 0,
      day: 1,
      phase: 'night' as const,
      startTick: 0,
      expiresAtTick: 4,
      severity: 'high' as const,
      affectedSystems: ['agronomy'],
    };
    state = { ...state, events: [event, event] };
    const recorded = recordDetectedExploits(state);
    const codes = (recorded.evidence?.exploitEvidence ?? []).map(
      (item) => item.code,
    );
    expect(codes).toContain('EXPLOIT_PRIOR');
    expect(codes).toContain('EXPLOIT_DUPLICATE_EVENT');
  });
});
