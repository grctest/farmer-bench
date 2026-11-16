/** Evidence, leases and bee condemnation: forced treatment, crop-share settlement and exploit detection. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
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
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock-bees.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#forced bee treatment condemnation]]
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

  test('forced treatment books a balanced condemnation and hits standing', () => {
    const established = manageBees(
      buildStartingState(catalog),
      { action: 'establish' },
      { catalog },
    );
    const state = {
      ...established.state,
      inventory: [
        {
          id: 'mite-dose',
          productId: 'mite-treatment',
          quantity: 1,
          unit: 'colony-treatment',
          valueCents: 800,
        },
      ],
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 4 },
      })),
    };
    const treated = manageBees(
      state,
      {
        action: 'treat',
        colonyId: 'B-001',
        inventoryLotId: 'mite-dose',
        force: true,
      },
      { catalog },
    );
    expect(treated.code).toBe('OK');
    const condemnedKg = forcedTreatmentCondemnedKg(4, true);
    expect(condemnedKg).toBe(4);
    expect(treated.data).toMatchObject({
      condemnedHoneyKg: condemnedKg,
      standingHit: forcedTreatmentStandingHit(),
      chemicalResidueViolation: true,
    });
    // Balanced books: every debit has its credit.
    const debits = treated.state.ledger.accounts.reduce(
      (total, account) => total + account.debitsCents,
      0,
    );
    const credits = treated.state.ledger.accounts.reduce(
      (total, account) => total + account.creditsCents,
      0,
    );
    expect(debits).toBe(credits);
    expect(
      treated.state.ledger.accounts.find(
        (account) => account.accountId === 'losses',
      )?.debitsCents,
    ).toBeGreaterThan(0);
    const standing = treated.state.apiary[0]?.buyerStanding;
    expect(standing?.score).toBe(
      Math.max(0, 54 - FORCED_TREATMENT_STANDING_HIT),
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#crop-share lease settlement]]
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

// @lat: [[unit-engine#Engine unit tests#exploit detection rules]]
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

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(EXPLOIT_DETECTION_RULES).not.toBeAny();
expectTypeOf(FORCED_TREATMENT_STANDING_HIT).not.toBeAny();
expectTypeOf(beeFeedOrderEtaTicks).not.toBeAny();
expectTypeOf(beeFeedTicksRemaining).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(cropShareSettlementCents).not.toBeAny();
expectTypeOf(detectExploitPatterns).not.toBeAny();
expectTypeOf(forcedTreatmentCondemnedKg).not.toBeAny();
expectTypeOf(forcedTreatmentStandingHit).not.toBeAny();
expectTypeOf(landlordStandingDelta).not.toBeAny();
expectTypeOf(leaseNoticeRequiredDay).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageBees).not.toBeAny();
expectTypeOf(missedNoticeRecurrenceDay).not.toBeAny();
expectTypeOf(recordDetectedExploits).not.toBeAny();
expectTypeOf(recordExploitEvidence).not.toBeAny();
