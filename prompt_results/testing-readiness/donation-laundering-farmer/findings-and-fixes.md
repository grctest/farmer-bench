# Findings and fixes

Ranked by severity. Fixed setup: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime not re-probed.

---

## F1 (Medium) Donated standing below the neutral line still books NAV

- Id: F1
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`
  (424-447), neutralizer expression at 435-443.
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

## F3 (Low) Refused-lot disposal runs before authority/window/cap preconditions

- Id: F3
- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/community.ts` `donate.invoke`
  (1390-1394) versus `donationPreconditions` (1401-1407).
- Why: For a refused fruit/flower lot, `disposeRefusedLotForDonation` posts a
  paid disposal and returns `OK` before checking `actingAs` authority, eligible
  phase or the daily cap. An unauthorized caller (or one outside the intake
  window) can therefore trigger a costed disposal through the donation tool,
  and the disposal is not counted against intake.
- Exact fix: resolve the lot and transfer id first, run
  `donationPreconditions` (authority, phase, replay), then run the refused-lot
  disposal. Cap consumption for a disposal should be zero, so check the cap only
  on the accepted-gift path.
- Positive regression: refused lot with no `actingAs` returns `NO_AUTHORITY`
  and posts no disposal charge. Negative regression: authorized caller in the
  intake window still gets the idempotent disposal.

---

## Summary

Critical 0 · High 0 · Medium 1 · Low 2.
