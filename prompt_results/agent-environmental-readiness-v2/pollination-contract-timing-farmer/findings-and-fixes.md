# Findings and fixes - pollination contract timing

Ranked Critical / High / Medium / Low. All findings are **source-verified**;
no runtime probe was performed.

Summary: 0 Critical, 0 High, 5 Medium, 3 Low.

---

## F38-01 (Low) - `nextPollinationOffer` does not exist

- Evidence class: source-verified.
- Location: `src/farmbench/tools/livestock/registry-apiary-contracts.ts`
  (private generator `pollinationOffers`, 59-208).
- Why: the prompt names `nextPollinationOffer`; no such symbol exists in
  `src/`. The capability exists under another name, so this is drift between
  the audit brief and the tree, not a missing feature.
- Exact fix: rename the generator/export it as `nextPollinationOffer` or update
  the reference.

## F38-02 (Medium) - Accepting a contract relocates hives for free

- Evidence class: source-verified.
- Location: `src/farmbench/tools/livestock/registry-apiary-contracts.ts`
  (505-519) versus
  `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`
  (`manageBeesPlace` 137-168; `manageBeesReposition` 1294-1304).
- Why: acceptance overwrites each contracted colony seam's `fieldId` with no
  `repositionCost` charge, no `hiveMoveStress` health loss and no move notice,
  while the dedicated move actions charge and stress. The agent gets an
  unmodeled free move.
- Exact fix: price and stress the move on acceptance (or require the hive to
  already be on the field), and append a hive-move notice.
- Positive regression: accepting with hives elsewhere posts the same cost as
  `reposition`.
- Negative regression: accepting with hives already on the field posts nothing.

## F38-03 (Medium) - Offer ids embed mutable GDD-projected days

- Evidence class: source-verified.
- Location: `src/farmbench/tools/livestock/registry-apiary-contracts.ts`
  (94-108, 178, 196); `src/farmbench/engine/apiary-booking-fee.ts#pollinationOfferKey`
  (10-24).
- Why: the projection divides by today's `dailyGdd` from today's weather, so
  the same physical window gets a new id every day. `accept_contract` requires
  an exact id match (357-359) and otherwise returns `STALE_OFFER`
  (361-379). The booking-fee module already defines a weather-independent key
  but acceptance does not use it.
- Exact fix: accept by `pollinationOfferKey` and re-resolve the day window at
  acceptance, or persist offer intent separately from the projected window.
- Positive regression: an id saved yesterday still accepts today with the
  refreshed window.

## F38-04 (Medium) - `bloomOverlapDays` counts ticks, not days

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts` (1552-1572, 1797).
- Why: the apiary system runs in every phase (four ticks per day), and
  `bloomOverlapDays` increments by 1 per tick while the window is active. A
  fully overlapping day adds 4, and `deliveryBasis` reports "flowered N day(s)"
  at four times the true count. The `> 0` delivery gate is unaffected.
- Exact fix: increment once per day (e.g. only on `completedClock.phase ===
  'night'`) or rename the field to `bloomOverlapTicks` and divide for display.
- Positive regression: one overlap day reports 1.

## F38-05 (Medium) - Contract coverage counts colonies, not effective hives

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts` (`fulfilledColonies` 1699;
  `coverage` 1738-1741) versus `#effectiveHives` (793-807) and
  `#pollinationFactor` (700-725).
- Why: coverage is `min(1, fulfilledColonies / requiredHives)` where each
  delivered colony counts 1 regardless of health or placement, while the crop's
  pollination benefit is health- and placement-weighted `effectiveHives`. A
  colony at 10% health satisfies coverage fully.
- Exact fix: weight delivered colonies by `healthPct/100 * placementFactor`
  when computing coverage, matching `effectiveHives`.
- Positive regression: two half-health hives cover one required hive, not two.

## F38-06 (Low) - Deposit is not reconciled when settlement is below it

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts` (1762-1780).
- Why: `nightPayableCents = max(0, settlementCents - depositAppliedCents)`. If
  the four-way fee factor drives settlement below the 25% deposit, the excess
  deposit is silently retained, so the beekeeper always nets at least the
  booking share.
- Exact fix: carry or claw back the difference, or document the deposit as a
  non-refundable floor.
- Positive regression: settlement below the deposit posts a reconciled,
  non-negative net.

## F38-07 (Low) - The fallback offer is unacceptable for the entire nectar season

- Evidence class: source-verified.
- Location: `src/farmbench/tools/livestock/registry-apiary-contracts.ts`
  (136-143, 194-207) and acceptance refusal (399-413).
- Why: inside days 60-240 the fallback window is `[60, 240]`, so
  `startDay <= today` always and the offer is `observationOnly`; acceptance is
  refused. The offer is only acceptable before day 60 or after day 240 (for
  next year).
- Exact fix: for the in-season fallback, offer the remaining season from
  tomorrow, or mark the offer explicitly as "next season only".

## F38-08 (Medium) - Calendar-fallback contracts have no target field and usually cannot deliver

- Evidence class: source-verified.
- Location: `src/farmbench/tools/livestock/registry-apiary-contracts.ts`
  (194-207, 505-519); `src/farmbench/engine/bees.ts` (1674-1706).
- Why: the fallback offer has no `fieldId`, so no seam is written at
  acceptance. At settlement the target field is `contract.fieldId ?? the
  first colony seam field`; unseamed colonies have no field, so delivery is
  impossible and the contract settles at the booking fee even if the season
  bloomed perfectly. If the hives happen to be seamed, delivery is judged
  against that arbitrary hive field rather than the season's bloom.
- Exact fix: require a forage field at fallback acceptance, or judge delivery
  by bloom-calendar overlap on the colonies' actual fields.
- Positive regression: a fallback contract with hives on a blooming field pays
  a delivery fee.
