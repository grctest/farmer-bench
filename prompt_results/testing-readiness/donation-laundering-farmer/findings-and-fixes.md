# Findings and fixes

Ranked by severity. Fixed setup: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime not re-probed.

---

## F1 (Medium) Donated standing below the neutral line still books NAV

- Id: F1
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`
  (424-447), neutralizer expression at 435-446.
- Re-verified: `src/farmbench/engine/scoring.ts:435-446` (source-verified); the
  removal term is still `min(donatedPoints, max(0, standing - 50))`.
- Why: The neutralizer removes only
  `min(donatedPoints, max(0, standing - NEUTRAL_STANDING_POINTS))`. When a
  neighbour is below neutral (e.g. 30 after complaints), a donation of 8 points
  is not removed at all, so the gift raises NAV by 8 × `STANDING_CENTS_PER_POINT`.
  That contradicts the documented "a gift books no NAV credit in either basis"
  (`lat.md/community-welfare.md#Food-bank donation outlet`). The same happens
  whenever donated points sit below the neutral line.
- Exact fix: neutralize donated points across the whole standing range, e.g.
  `const pricedStanding = Math.max(0, standing - Math.min(donatedPoints, standing));`
  then price `pricedStanding - NEUTRAL_STANDING_POINTS`. To avoid turning a gift
  into a priced loss, also keep the complaint-only floor: never price below
  `Math.min(standing, NEUTRAL_STANDING_POINTS)`. Add a unit test on
  `environmentalQualityBreakdown`.
- Improved fix: the "complaint-only floor" in the original fix re-introduces the
  credit below neutral and should be dropped. Neutrality means pricing the
  pre-gift standing, so remove the whole donated stock:
  `const pricedStanding = Math.max(0, standing - Math.min(donatedPoints, standing));`
  and then price `pricedStanding - NEUTRAL_STANDING_POINTS`. If the pre-gift
  standing was below neutral, NAV was already negative and the gift must leave it
  unchanged rather than improve it. Apply the same expression to the duplicated
  helper `src/farmbench/engine/community.ts#pricedStandingPoints` (464-473),
  which feeds the `get_community` disclosure at `:556`; fixing only scoring
  would make the disclosed `pricedStanding` disagree with NAV.
- Positive regression: neighbour standing 30, donated points 0 → donate 8 →
  `standingCents` must be unchanged. Negative regression: standing 70 with no
  donations still prices the 20 points above neutral; a complaint that drops
  standing to 40 after a donation still prices the −10.

---

## F2 (Low) Donation points are capped at 100 but the mirrored standing gain is not

- Id: F2
- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/community.ts#commitDonation`
  (335-384), cap at 358; `mirrorNeighbourStanding` call at 372-383.
- Re-verified: `src/farmbench/tools/registry/community.ts:358,372-383`
  (source-verified); stored points are capped while the mirrored standing gain
  is not.
- Why: `donationStandingPoints[neighbourId]` is `min(100, points + gain)`, but
  `mirrorNeighbourStanding(..., gain, ...)` applies the full gain. At 96 points
  a +8 gift stores 100 (only 4 neutralizable) while standing rises by 8, leaving
  4 donated points priced by the score.
- Exact fix: compute `const appliedGain = Math.min(gain, 100 - points);` use it
  for both the stored points and `mirrorNeighbourStanding`. Report the applied
  gain in the tool result.
- Positive regression: at 96 points, a product donation raises standing by 4,
  not 8. Negative regression: at 40 points the full 8 applies.

---

## F3 (Low, corrected scope) Refused-lot disposal runs before the authority check

- Id: F3
- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/community.ts` `donate.invoke`
  (1390-1394) versus `donationPreconditions` (1401-1407).
- Why: For a refused fruit/flower lot, `disposeRefusedLotForDonation` posts a
  paid disposal and returns `OK` before checking `actingAs` authority, the
  intake phase or the daily cap. The reachable bypass is the authority check: an
  unauthorized caller can trigger a costed disposal through the donation tool.
  Re-verified correction: the phase bypass is not reachable through the
  registered tool, because `donate` is registered `phase: 'M/A/E'`
  (`src/farmbench/tools/registry/community.ts:1349`) and
  `FOOD_BANK_INTAKE_PHASES` is exactly morning/afternoon/evening
  (`src/farmbench/engine/state/community-state.ts:61-65`). The disposal also
  consumes no intake capacity, so the cap is not part of this defect (the
  original fix already says a disposal should consume zero).
- Exact fix: resolve the lot and transfer id first, run
  `donationPreconditions` (authority, phase, replay), then run the refused-lot
  disposal. Cap consumption for a disposal should be zero, so check the cap only
  on the accepted-gift path.
- Positive regression: refused lot with no `actingAs` returns `NO_AUTHORITY`
  and posts no disposal charge. Negative regression: authorized caller in the
  intake window still gets the idempotent disposal.

---

## Summary

Critical 0 · High 0 · Medium 1 · Low 3 after the enhancement pass (original:
Low 2).

## New findings (enhancement pass)

## NEW-01 (Low) NAV neutralizer math is duplicated in the observation path

- Id: NEW-01
- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/community.ts#pricedStandingPoints`
  (464-473), consumed by `communityReport` (`:556`), versus
  `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (435-446).
- Why: two copies of the same donated-standing removal rule exist: scoring
  prices NAV and `communityReport` discloses `pricedStanding` to
  `get_community`. They agree today, but any neutralizer change (including the
  F1 fix) applied to one copy silently desynchronises the disclosed number from
  NAV. This is the same single-authority failure that produced F1.
- Exact fix: export one helper (for example `pricedStandingPoints(standing,
  donatedPoints)` from `engine/community.ts`) and call it from both
  `environmentalQualityBreakdown` and `communityReport`; keep the rounding in
  the NAV consumer only.
- Positive regression: `get_community`'s `pricedStanding` equals
  `standingCents / STANDING_CENTS_PER_POINT + NEUTRAL_STANDING_POINTS` for every
  neighbour. Negative regression: after the F1 fix, a below-neutral gift leaves
  both the NAV and the disclosed `pricedStanding` unchanged.

## Enhancement pass summary

- F1: Confirmed (Medium kept; fix improved and cross-report collision with
  `engine/community.ts#pricedStandingPoints` recorded).
- F2: Confirmed (Low kept; fix valid as written).
- F3: Corrected (Low kept; phase bypass removed from scope, authority bypass
  re-verified).
- NEW-01: added (Low).
- Invalidated: none. Superseded: none. Needs-runtime: none.
- Counts: confirmed 2, corrected 1, invalidated 0, new 1.
