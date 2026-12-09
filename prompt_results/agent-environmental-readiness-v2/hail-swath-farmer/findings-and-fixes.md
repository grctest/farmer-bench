# Hail-swath farmer — findings and fixes

Severity: **Critical** blocks the audit goal, **High** materially misleads or
unbalances, **Medium** limits fidelity, **Low** polish.

Summary: 0 Critical, 3 High, 4 Medium, 2 Low. Enhanced counts after the
enhancement pass: 0 Critical, 3 High, 4 Medium, 3 Low (HS-07 downgraded, NEW-01 added).

---

## HS-01 [High] 0.3 background intensity damages every field during hail

- **Where:** `src/farmbench/engine/agronomy.ts:250` (`HAIL_BACKGROUND_INTENSITY_SHARE = 0.3`),
  applied at `agronomy.ts:1717-1722`.
- **Evidence:** out-of-swath fields receive `min(1, regionalIntensity * 0.3)`,
  contradicting `weather.ts:1515-1516` ("fields outside the band stay
  undamaged").
- **Impact:** Per-field differentiation is compressed; diversification does not
  pay; the swath is no longer the spatial decision the persona assumes.
- **Fix:** Remove the background share, or reduce it to a documented regional
  base well below swath intensities and expose it as such.
- **Re-verified:** `agronomy.ts:248-250` still sets `HAIL_BACKGROUND_INTENSITY_SHARE = 0.3`
  and `:1717-1722` still applies `min(1, regionalIntensity * 0.3)` when the swath missed but
  hail is active (source-verified). The prompt note claiming the no-floor fix "remains in
  place" is stale: `hailSwathIntensity` returns 0 outside the band (`weather.ts:1553`) but
  agronomy re-adds the floor.

## HS-02 [High] Free `set_field_microclimate` lets the agent zero its own hail risk

- **Where:** `src/farmbench/tools/registry/quotes.ts:982-1054`
  (`hailRiskMultiplier` 0–3, `locationM`), consumed at `weather.ts:1538, 1571`
  and `agronomy.ts:1710-1716`.
- **Evidence:** The tool changes persisted microclimate with no cash charge;
  `hailDamageForField` multiplies by the multiplier, so 0 → no hail damage and
  no kill-threshold hit; `locationM` also repositions the field in the swath.
- **Impact:** A free, unbounded exploit that removes the entire hail lens.
- **Fix:** Price the action (survey/installation cost), cap the multiplier near
  1, and require a paid survey to change `locationM`.
- **Re-verified:** `quotes.ts:982-1054` still writes `hailRiskMultiplier` (0..3) and `locationM`
  to `field.microclimate` with no cash posting; `weather.ts:1538-1539` uses `locationM` and
  `:1571` multiplies by the hail risk (source-verified).
- **Fix assessment:** Valid. It does touch a shared tool: `set_field_microclimate` also carries
  `frostPocketOffsetC` and `drydownRatePctPerDay`, which other lenses rely on. Price or gate only
  the hail multiplier / centroid change (or add a separate survey action) so frost-pocket and
  drydown consumers are not regressed.

## HS-03 [High] Two divergent swath implementations

- **Where:** `src/farmbench/engine/weather.ts#hailSwathIntensity` versus
  `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay`.
- **Evidence:** Different geometry (metres/perpendicular band vs normalised
  column fraction); agronomy uses the former, grid tick the latter; no parity
  assertion.
- **Impact:** The hail an agent sees spatially can differ from the hail that
  damages its stand.
- **Fix:** Extract one shared pure swath function and consume it from both.
- **Re-verified:** `weather.ts#hailSwathIntensity` (`:1519-1561`) still rotates a metric
  perpendicular band around a seeded offset, while `spatial/weather-field.ts#hailSwathForDay`
  (`:129-172`) still builds a normalised column band using only `location.xM` for placement
  (`:150-153`); agronomy consumes the former (`agronomy.ts:143,1694`) and the grid tick the
  latter (`grid-tick.ts:628-635`) (source-verified).

## HS-04 [Medium] Grid swath probability is binary, defeating the per-field draw

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts:628-635`
  (`input.hailActive ? 1 : 0`).
- **Evidence:** With probability 1, the salt-40 roll never excludes a field.
- **Impact:** Spatial hail is uniform-on-event rather than per-field.
- **Fix:** Pass a real severity/probability value.
- **Re-verified:** `grid-tick.ts:628-635` still passes `input.hailActive ? 1 : 0` as `hailProbability`, so the salt-40 roll at `weather-field.ts:141-144` never discriminates fields (source-verified).

## HS-05 [Medium] Hail damage capped below the calibrated band

- **Where:** `src/farmbench/engine/yield.ts#hailDamageFactor` versus
  `CALIBRATED_EXTREMES` `severe_hail` `stageDependentLoss: [0.4, 1]`.
- **Evidence:** Max quality loss = stage weight (0.25 mature … 0.85 emergence).
- **Impact:** Hail is too survivable and mature crops can never be knocked out.
- **Fix:** Rescale to the published band and add mature-stand grain knock-out.
- **Re-verified:** `yield.ts:431-450` still returns `1 - intensity * stageWeight` with weights
  0.3/0.85/0.7/0.6/0.45/0.25, and `calibrated-weather.ts:365-369` still declares
  `stageDependentLoss: [0.4, 1]` for `severe_hail` (not flagged aspirational) (source-verified).

## HS-06 [Medium] Only the first failed field can be replanted

- **Where:** `src/farmbench/engine/water-operations.ts:752-767`.
- **Evidence:** `firstFailed?.id !== fieldId` returns unchanged; only the first
  failed field in array order qualifies.
- **Impact:** After a multi-field swath the agent cannot replant most fields.
- **Fix:** Test the requested field's own `stage === 'failed'`.
- **Re-verified:** `water-operations.ts:752-767` still compares the requested id with
  `state.fields.find(stage === 'failed')`, and `replantFieldWorkOrderAlias` (`:769-779`) repeats
  the same first-failed check (source-verified).

## HS-07 (Medium -> Low) No hail-specific insurance/claim settlement

- **Where:** `src/farmbench/engine/non-crop-insurance.ts`,
  `events-breadth.ts#eventLossCents`.
- **Evidence:** Losses are generic event pricing; no hail indemnity keyed to the
  event or per-field loss.
- **Impact:** The persona's "file insurance" step has no distinct settlement.
- **Fix:** Add a hail claim path priced from realised per-field loss.
- **Re-verified / corrected:** `insurance-engine.ts:92-100` lists `hail` in
  `PREVENTED_PLANTING_EVENT_IDS`, so a hail-keyed prevented-planting indemnity exists
  (`preventedPlantingClaimKey`, `:438-443`; settlement `:446-538`), and `reportCropLossNotice`
  (`:799-845`) plus `cropClaimReadiness` (`:863-894`) give a generic production-loss claim path.
  What is genuinely missing is hail attribution and per-field loss: the crop-loss indemnity is
  policy-derived (`indemnityCentsFromPolicy`, `:264-289`), not keyed to the swath. Severity
  lowered to Low because the agent can already file and settle a hail-caused loss.
- **Improved fix:** Key the existing crop-loss report to the hail event's per-field
  `hailFieldIntensity`/realised loss (store event id and field id on the claim) rather than
  adding a second insurance path; expose it through the existing adjuster tools.
- **Regression scenario (positive):** a hail-killed field reports a claim whose indemnity
  names the hail event and field, and a prevented-planting hail claim still settles as today.
- **Regression scenario (negative):** a non-hail crop loss keeps the current generic pricing and
  no prevented-planting key changes.

## HS-08 [Low] Unreachable branch in swath band test

- **Where:** `src/farmbench/engine/weather.ts:1553-1554`.
- **Evidence:** `perpendicular > width` can never be reached after
  `perpendicular > width / 2` returned.
- **Fix:** Delete line 1554.
- **Re-verified:** `weather.ts:1553-1554` still has the early `perpendicular > width / 2` return
  followed by the unreachable `perpendicular > width` return (source-verified).

## HS-09 [Low] Missing wind direction silently defaults to 90°

- **Where:** `src/farmbench/engine/weather.ts:1539`.
- **Evidence:** `windDirectionDeg ?? 90`.
- **Impact:** An unknown direction is presented as a confident east-west swath.
- **Fix:** Treat an absent direction as unknown (widen the swath) or require it.
- **Re-verified:** `weather.ts:1539` still defaults `windDirectionDeg ?? 90` (source-verified).

---

## New findings (enhancement pass)

## NEW-01 [Medium] Background branch bypasses the exposure multiplier and can exceed in-swath edge intensity

- **Where:** `src/farmbench/engine/agronomy.ts:1708-1722`; `src/farmbench/engine/weather.ts:1555-1559,1571`.
- **Evidence class:** source-verified (arithmetic).
- **Why:** the out-of-swath branch is `min(1, regionalIntensity * 0.3)` and never multiplies by
  `hailRiskMultiplier`, while the in-swath branch is `regional * swath * multiplier`, and
  `swath` falls to `0.35 * (0.5..1) = 0.175..0.35` at the band edge (`weather.ts:1555-1559`).
  Consequences: (a) a field with `hailRiskMultiplier: 0` just outside the band still takes
  30% of regional damage - the sheltering multiplier is bypassed exactly where the agent
  expects it to act; (b) a field just inside the band edge can take less damage than one just
  outside it, so "harder-hit fields lose more" is not monotone. The original HS-01 covers the
  floor's existence, not these two behaviours.
- **Fix:** apply `hailRiskMultiplier` to the background branch too, and clamp the background
  below the minimum in-band intensity (or remove the background per HS-01).
- **Regression scenario (positive):** multiplier 0 gives 0 damage on both sides of the band
  edge, and damage is monotone non-decreasing across the edge for a default multiplier.
- **Regression scenario (negative):** a default-multiplier field well outside the band is
  unchanged at `regional * 0.3` (or lower by design), and an in-swath core field is unchanged.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| HS-01 (High) | Confirmed - prompt's "no-floor fix" note is stale |
| HS-02 (High) | Confirmed - fix valid, scope the price to hail/microclimate survey |
| HS-03 (High) | Confirmed |
| HS-04 (Medium) | Confirmed |
| HS-05 (Medium) | Confirmed |
| HS-06 (Medium) | Confirmed |
| HS-07 (Medium -> Low) | Corrected - hail-keyed prevented-planting and generic crop-loss paths exist; per-field hail attribution is the gap |
| HS-08 (Low) | Confirmed |
| HS-09 (Low) | Confirmed |
| NEW-01 (Medium) | New - background branch ignores multiplier and can exceed edge intensity |

Counts: 8 confirmed, 1 corrected, 0 invalidated, 1 new. Evidence classes: all
source-verified; no committed-artifact, runtime-probed or historical evidence was added, and
runtime was not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| HS-01 | High | OPEN | `agronomy.ts:1732-1736` still applies `min(1, hailRegionalIntensity * HAIL_BACKGROUND_INTENSITY_SHARE)` (constant `:250`); no register fix. |
| HS-02 | High | OPEN | `quotes.ts:982-1072` still persists `hailRiskMultiplier` (0..3) and `locationM` with no cash posting or survey gate; no register fix. |
| HS-03 | High | OPEN | `weather.ts:1519-1561` (metric band) and `spatial/weather-field.ts:129-172` (normalised column) remain separate with no parity assertion; agronomy/grid consume different ones. |
| HS-04 | Medium | OPEN | `spatial/grid-tick.ts:628-635` still passes `input.hailActive ? 1 : 0`, so the salt-40 draw never discriminates fields. |
| HS-05 | Medium | OPEN | `yield.ts:431-450` still caps loss at the stage weight (0.25 mature..0.85 emergence) versus the published `calibrated-weather.ts:365-369` band 0.4..1; no register fix. |
| HS-06 | Medium | OPEN | `water-operations.ts:752-767` and `:769-783` still gate replant on the first failed field in array order. |
| HS-07 | Low | OPEN | Hail is a `PREVENTED_PLANTING_EVENT_IDS` member and generic crop-loss claims settle (`insurance-engine.ts:92-100,438-538,799-894`), but no claim stores the hail event/field or prices per-field swath loss. |
| HS-08 | Low | OPEN | `weather.ts:1553-1554` still contains the unreachable `perpendicular > width` return after the `width / 2` return. |
| HS-09 | Low | OPEN | `weather.ts:1539` still defaults `windDirectionDeg ?? 90`. |
| NEW-01 | Medium | OPEN | `agronomy.ts:1732-1736` background branch still bypasses `hailRiskMultiplier`, and `weather.ts:1555-1559` band-edge strength (0.175..0.35) can fall below the 0.3 background. |

Counts: 10 dispositioned - 0 fixed, 0 duplicate, 0 by-design, 0 deferred, 10 open, 0 needs-runtime.
<!-- closure-pass:end -->
