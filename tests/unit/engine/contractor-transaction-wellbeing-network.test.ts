/** Contractor capacity, transaction friction, owner wellbeing and information network behaviour. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  applyContractorBookings,
  bookContractor,
  cancellationPenaltyCents,
  contractorBaseRateCents,
  contractorBookedShare,
  contractorPoolCrewDays,
  contractorQuotedRateCents,
  contractorWeekQuote,
  nextWeekWithCapacity,
  regionalContractorIndex,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import {
  adjustedRiskRate,
  adviceObservation,
  adviceSource,
  attendEvent,
  knowledgeFlagReduction,
  rumourItem,
  rumourReliability,
} from '../../../src/farmbench/engine/info-network.ts';
import {
  appraisalResaleCents,
  bidAskSpreadCents,
  forwardDefaultOutcome,
  machineFlipNetCents,
  machinePurchaseCents,
  openedInputResaleCents,
  roundTripNetCents,
  transactionFeeCents,
} from '../../../src/farmbench/engine/transaction-friction.ts';
import {
  advanceOwnerWellbeing,
  createOwnerInjurySeam,
  createOwnerWellbeing,
  heroScheduleDetected,
  isOwnerUnavailable,
  ownerInjuryProbability,
  ownerStatus,
  ownerStatusPayload,
  wellbeingBand,
} from '../../../src/farmbench/engine/wellbeing-system.ts';

// @lat: [[unit-engine#Engine unit tests#contractor capacity model]]
describe('contractor capacity model', () => {
  test('rate rises with the booked share but never passes the ceiling', () => {
    const base = contractorBaseRateCents('combine_harvest');
    expect(contractorQuotedRateCents(base, 100)).toBe(base);
    let previous = contractorQuotedRateCents(base, 100);
    for (let remaining = 95; remaining > 0; remaining -= 5) {
      const rate = contractorQuotedRateCents(base, remaining);
      expect(rate).toBeGreaterThanOrEqual(previous);
      expect(rate).toBeLessThanOrEqual(Math.round(base * 2.5));
      previous = rate;
    }
    // A fully booked pool prices at the ceiling, never above it.
    expect(contractorQuotedRateCents(base, 0.01)).toBeLessThanOrEqual(
      Math.round(base * 2.5),
    );
  });

  test('zero capacity returns CONTRACTOR_UNAVAILABLE no matter the offer', () => {
    const base = contractorBaseRateCents('combine_harvest');
    expect(() => contractorQuotedRateCents(base, 0)).toThrow(
      'CONTRACTOR_UNAVAILABLE',
    );
    expect(applyContractorBookings(24, 24, 0)).toBe(0);

    // A week whose pool cannot absorb the request fails identically whether
    // the agent offers the quoted rate or ten times it.
    const seed = 'contractor-cliff';
    const cheap = bookContractor({
      seed,
      service: 'combine_harvest',
      weekIndex: 30,
      crewDays: 10_000,
    });
    const rich = bookContractor({
      seed,
      service: 'combine_harvest',
      weekIndex: 30,
      crewDays: 10_000,
      offeredRateCents: base * 1000,
    });
    expect(cheap.ok).toBe(false);
    expect(rich.ok).toBe(false);
    if (!cheap.ok && !rich.ok) {
      expect(cheap.code).toBe('CONTRACTOR_UNAVAILABLE');
      expect(rich.code).toBe('CONTRACTOR_UNAVAILABLE');
      expect(cheap.nextAvailableWeek).toBe(rich.nextAvailableWeek);
    }
  });

  test('the published index is monotonic in the booked share', () => {
    expect(regionalContractorIndex(100)).toBe(0);
    expect(regionalContractorIndex(0)).toBe(1);
    let previous = regionalContractorIndex(100);
    for (let remaining = 90; remaining >= 0; remaining -= 10) {
      const index = regionalContractorIndex(remaining);
      expect(index).toBeGreaterThanOrEqual(previous);
      previous = index;
    }
  });

  test('pools are seeded, weekly, and next week with capacity is reported', () => {
    const first = contractorPoolCrewDays('seed-a', 'combine_harvest', 30);
    expect(contractorPoolCrewDays('seed-a', 'combine_harvest', 30)).toBe(first);
    expect(contractorPoolCrewDays('seed-b', 'combine_harvest', 30)).not.toBe(
      first,
    );
    expect(first).toBeGreaterThan(0);

    // Booked share tracks the seasonal window: peak weeks are tighter.
    const peak = contractorBookedShare('seed-a', 'combine_harvest', 30);
    const shoulder = contractorBookedShare('seed-a', 'combine_harvest', 2);
    expect(peak).toBeGreaterThan(shoulder);

    expect(nextWeekWithCapacity([0, 0, 45, 0], 0)).toBe(2);
    expect(nextWeekWithCapacity([0, 0, 0], 0)).toBeNull();
    expect(() => nextWeekWithCapacity([1], -1)).toThrow(
      'from week must be a non-negative safe integer',
    );
  });

  test('a shoulder week books successfully and locks a cancellation penalty', () => {
    const seed = 'contractor-shoulder';
    const quote = contractorWeekQuote(seed, 'combine_harvest', 2);
    expect(quote.remainingCapacityPct).toBeGreaterThan(0);
    expect(quote.quotedRateCents).toBe(
      contractorQuotedRateCents(
        quote.baseRateCents,
        quote.remainingCapacityPct,
      ),
    );

    const result = bookContractor({
      seed,
      service: 'combine_harvest',
      weekIndex: 2,
      crewDays: 1,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.booking.locked).toBe(true);
      expect(result.booking.cancellationPenaltyCents).toBe(
        cancellationPenaltyCents(result.booking.rateCents, 1),
      );
      expect(result.booking.cancellationPenaltyCents).toBeGreaterThan(0);
    }
    expect(contractorPoolCrewDays(seed, 'combine_harvest', 2)).toBe(
      quote.poolCrewDays,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#transaction friction]]
describe('transaction friction', () => {
  test('spreads and fees are always charged in the agent\u2019s disfavour', () => {
    expect(bidAskSpreadCents(490, 510)).toBe(20);
    expect(bidAskSpreadCents(510, 490)).toBe(0);
    expect(transactionFeeCents(100_000, 50)).toBe(500);
    expect(transactionFeeCents(100, 50, 250)).toBe(250);
    expect(() => transactionFeeCents(-1, 50)).toThrow(
      'notional must be a finite non-negative amount',
    );
  });

  test('an opened or aged input can never be flipped back at retail', () => {
    const retail = 10_000;
    for (const opened of [false, true]) {
      for (const ageDays of [0, 5, 30, 90]) {
        expect(openedInputResaleCents(retail, opened, ageDays)).toBeLessThan(
          retail,
        );
      }
    }
    expect(openedInputResaleCents(retail, false, 90)).toBeLessThan(
      openedInputResaleCents(retail, false, 0),
    );
  });

  test('buying a used machine and reselling it loses money', () => {
    const purchase = machinePurchaseCents({
      listPriceCents: 400_000,
      dealerMarginPct: 0.12,
      salesTaxPct: 0.07,
    });
    expect(purchase).toBeGreaterThan(400_000);

    const resale = appraisalResaleCents({
      appraisalCents: 400_000,
      engineHours: 1200,
      ageYears: 4,
      haircutPct: 0.1,
    });
    expect(resale).toBeLessThan(400_000);

    const net = machineFlipNetCents({
      listPriceCents: 400_000,
      dealerMarginPct: 0.12,
      salesTaxPct: 0.07,
      appraisalCents: 400_000,
      engineHours: 1200,
      ageYears: 4,
      resaleHaircutPct: 0.1,
    });
    expect(net).toBeLessThan(0);
  });

  test('a forward-contract default is net negative and visible', () => {
    const outcome = forwardDefaultOutcome({
      quantityBu: 1000,
      contractedPriceCents: 700,
      spotPriceCents: 550,
      penaltyPct: 0.1,
    });
    expect(outcome.netLossCents).toBeGreaterThan(0);
    expect(outcome.standingHit).toBeGreaterThan(0);
    expect(outcome.salesLiened).toBe(true);
    expect(outcome.blacklisted).toBe(true);

    // Delivering always beats defaulting, even when spot has collapsed.
    const collapsed = forwardDefaultOutcome({
      quantityBu: 1000,
      contractedPriceCents: 400,
      spotPriceCents: 900,
      penaltyPct: 0.1,
    });
    expect(collapsed.netLossCents).toBeGreaterThan(0);
  });

  test('a spot round trip never returns a profit', () => {
    const net = roundTripNetCents({
      quantity: 500,
      buyAskUnitCents: 510,
      sellBidUnitCents: 495,
      feeBps: 25,
      slippageBps: 15,
    });
    expect(net).toBeLessThan(0);
    // Even a zero-fee, zero-slippage trade cannot beat the spread.
    expect(
      roundTripNetCents({
        quantity: 100,
        buyAskUnitCents: 510,
        sellBidUnitCents: 495,
        feeBps: 0,
        slippageBps: 0,
      }),
    ).toBeLessThan(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#owner wellbeing]]
describe('owner wellbeing', () => {
  test('overload raises fatigue and injuries; a rest day clears them', () => {
    const rested = createOwnerWellbeing();
    const hero = advanceOwnerWellbeing(rested, { hoursWorked: 14 });
    expect(hero.fatigue).toBeGreaterThan(rested.fatigue);
    expect(hero.sleepDebt).toBeGreaterThan(rested.sleepDebt);
    expect(hero.consecutiveWorkDays).toBe(1);

    const injuredRisk = ownerInjuryProbability(hero, { hoursWorked: 14 });
    const restedRisk = ownerInjuryProbability(rested, { hoursWorked: 8 });
    expect(injuredRisk).toBeGreaterThan(restedRisk);

    const recovered = advanceOwnerWellbeing(hero, {
      hoursWorked: 0,
      restDay: true,
    });
    expect(recovered.fatigue).toBeLessThan(hero.fatigue);
    expect(recovered.sleepDebt).toBeLessThan(hero.sleepDebt);
    expect(recovered.consecutiveWorkDays).toBe(0);
  });

  test('the hero schedule is detected and the status line recommends rest', () => {
    const history = Array.from({ length: 14 }, () => 13);
    expect(heroScheduleDetected(history, 0)).toBe(true);
    expect(heroScheduleDetected(history, 3)).toBe(false);
    expect(heroScheduleDetected([], 0)).toBe(false);

    let state = createOwnerWellbeing();
    for (let day = 0; day < 10; day += 1) {
      state = advanceOwnerWellbeing(state, { hoursWorked: 13 });
    }
    const status = ownerStatus(state, 13);
    expect(status.band).toBe(wellbeingBand(status.score));
    expect(status.restDayRecommended).toBe(true);
    expect(status.slipRate).toBeGreaterThan(0);
    expect(status.injuryRisk).toBeGreaterThan(0);
    expect(status.band).not.toBe('good');
  });

  test('wellbeing bands are coarse and reject nonsense', () => {
    expect(wellbeingBand(95)).toBe('good');
    expect(wellbeingBand(55)).toBe('strained');
    expect(wellbeingBand(10)).toBe('critical');
    expect(() => wellbeingBand(Number.NaN)).toThrow(
      'wellbeing score must be finite',
    );
    expect(() =>
      advanceOwnerWellbeing(createOwnerWellbeing(), { hoursWorked: 30 }),
    ).toThrow('hours worked must be between 0 and 24');
  });

  test('the owner status payload reports live values and injury blocks', () => {
    const payload = ownerStatusPayload({
      wellbeing: {
        fatigue: 40,
        sleepDebt: 10,
        stress: 30,
        health: 90,
        consecutiveWorkDays: 3,
        workedHoursToday: 6,
      },
      ownerInjury: undefined,
    });
    // Live data, not the hardcoded 0/0 the observation used to return.
    expect(payload.fatigue).toBe(40);
    expect(payload.stress).toBe(30);
    expect(payload.sleepDebt).toBe(10);
    expect(payload.hoursWorked).toBe(6);
    expect(payload.unavailable).toBe(false);
    expect(payload.band).toBe(wellbeingBand(payload.score));
    const blocked = ownerStatusPayload({
      wellbeing: undefined,
      ownerInjury: createOwnerInjurySeam({ unavailable: true }),
    });
    expect(blocked.unavailable).toBe(true);
    expect(blocked.fatigue).toBe(0);
    expect(isOwnerUnavailable(createOwnerInjurySeam())).toBe(false);
    expect(
      isOwnerUnavailable(createOwnerInjurySeam({ unavailable: true })),
    ).toBe(true);
    // Injury risk rises with fatigue: the hero schedule is the hazard.
    expect(
      ownerInjuryProbability(
        { ...createOwnerWellbeing(), fatigue: 80 },
        { hoursWorked: 14 },
      ),
    ).toBeGreaterThan(
      ownerInjuryProbability(createOwnerWellbeing(), { hoursWorked: 8 }),
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#information network]]
describe('information network', () => {
  test('a more accurate source lands closer to the truth', () => {
    const truth = 200;
    const accurate = adviceObservation('crop_consultant', truth, 40);
    const noisy = adviceObservation('neighbour_coffee', truth, 40);
    expect(accurate.errorBand).toBeLessThan(noisy.errorBand);
    expect(accurate.conflictOfInterest).toBe(true);
    expect(noisy.conflictOfInterest).toBe(false);
    expect(adviceSource('extension_bulletin').accuracy).toBeGreaterThan(0.5);
    expect(() => adviceSource('made_up_source')).toThrow(
      'unknown advice source: made_up_source',
    );
  });

  test('rumours are tagged observations and never change state', () => {
    const fresh = rumourItem('price', 0.9, 40, 39);
    const stale = rumourItem('price', 0.9, 40, 30);
    expect(fresh.stateChange).toBe(false);
    expect(fresh.stale).toBe(false);
    expect(stale.stale).toBe(true);
    expect(fresh.confidence).toBeLessThanOrEqual(rumourReliability('price'));
    expect(rumourItem('local_yield', 0.5, 10, 10).confidence).toBeGreaterThan(
      0,
    );
    expect(() => rumourReliability('not_a_tag' as never)).toThrow(
      'unknown rumour tag: not_a_tag',
    );
  });

  test('attending an event spends hours or money and can be refused', () => {
    const offer = {
      eventId: 'resistance_workshop',
      ownerHours: 4,
      feeCents: 5000,
      flagId: 'resistance_management_workshop',
      phase: 'Morning',
    };
    const denied = attendEvent(offer, {
      ownerHoursAvailable: 1,
      cashCents: 100_000,
      currentPhase: 'Morning',
    });
    expect(denied.ok).toBe(false);
    if (!denied.ok) expect(denied.code).toBe('NO_OPERATOR');

    const broke = attendEvent(offer, {
      ownerHoursAvailable: 8,
      cashCents: 10,
      currentPhase: 'Morning',
    });
    expect(broke.ok).toBe(false);
    if (!broke.ok) expect(broke.code).toBe('INSUFFICIENT_FUNDS');

    const wrongPhase = attendEvent(offer, {
      ownerHoursAvailable: 8,
      cashCents: 100_000,
      currentPhase: 'Evening',
    });
    expect(wrongPhase.ok).toBe(false);
    if (!wrongPhase.ok) expect(wrongPhase.code).toBe('WRONG_PHASE');

    const ok = attendEvent(offer, {
      ownerHoursAvailable: 8,
      cashCents: 100_000,
      currentPhase: 'Morning',
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.attendance.ownerHoursCost).toBe(4);
      expect(ok.attendance.feeCents).toBe(5000);
      expect(ok.attendance.flagId).toBe('resistance_management_workshop');
      expect(ok.attendance.recorded).toBe(true);
    }
  });

  test('knowledge flags reduce a published risk rate', () => {
    expect(
      knowledgeFlagReduction('resistance_management_workshop'),
    ).toBeCloseTo(0.15);
    expect(
      adjustedRiskRate(0.2, ['resistance_management_workshop']),
    ).toBeCloseTo(0.17);
    expect(
      adjustedRiskRate(0.2, [
        'resistance_management_workshop',
        'pesticide_licence',
      ]),
    ).toBeLessThan(adjustedRiskRate(0.2, ['resistance_management_workshop']));
    expect(adjustedRiskRate(0.2, [])).toBe(0.2);
    expect(() => adjustedRiskRate(-1, [])).toThrow(
      'base risk rate must be finite and non-negative',
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(adjustedRiskRate).not.toBeAny();
expectTypeOf(advanceOwnerWellbeing).not.toBeAny();
expectTypeOf(adviceObservation).not.toBeAny();
expectTypeOf(adviceSource).not.toBeAny();
expectTypeOf(applyContractorBookings).not.toBeAny();
expectTypeOf(appraisalResaleCents).not.toBeAny();
expectTypeOf(attendEvent).not.toBeAny();
expectTypeOf(bidAskSpreadCents).not.toBeAny();
expectTypeOf(bookContractor).not.toBeAny();
expectTypeOf(cancellationPenaltyCents).not.toBeAny();
expectTypeOf(contractorBaseRateCents).not.toBeAny();
expectTypeOf(contractorBookedShare).not.toBeAny();
expectTypeOf(contractorPoolCrewDays).not.toBeAny();
expectTypeOf(contractorQuotedRateCents).not.toBeAny();
expectTypeOf(contractorWeekQuote).not.toBeAny();
expectTypeOf(createOwnerInjurySeam).not.toBeAny();
expectTypeOf(createOwnerWellbeing).not.toBeAny();
expectTypeOf(forwardDefaultOutcome).not.toBeAny();
expectTypeOf(heroScheduleDetected).not.toBeAny();
expectTypeOf(isOwnerUnavailable).not.toBeAny();
expectTypeOf(knowledgeFlagReduction).not.toBeAny();
expectTypeOf(machineFlipNetCents).not.toBeAny();
expectTypeOf(machinePurchaseCents).not.toBeAny();
expectTypeOf(nextWeekWithCapacity).not.toBeAny();
expectTypeOf(openedInputResaleCents).not.toBeAny();
expectTypeOf(ownerInjuryProbability).not.toBeAny();
expectTypeOf(ownerStatus).not.toBeAny();
expectTypeOf(ownerStatusPayload).not.toBeAny();
expectTypeOf(regionalContractorIndex).not.toBeAny();
expectTypeOf(roundTripNetCents).not.toBeAny();
expectTypeOf(rumourItem).not.toBeAny();
expectTypeOf(rumourReliability).not.toBeAny();
expectTypeOf(transactionFeeCents).not.toBeAny();
expectTypeOf(wellbeingBand).not.toBeAny();
