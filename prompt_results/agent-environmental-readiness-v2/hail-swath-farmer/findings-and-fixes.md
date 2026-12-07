# Hail-swath farmer — findings and fixes

Severity: **Critical** blocks the audit goal, **High** materially misleads or
unbalances, **Medium** limits fidelity, **Low** polish.

Summary: 0 Critical, 3 High, 4 Medium, 2 Low.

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

## HS-03 [High] Two divergent swath implementations

- **Where:** `src/farmbench/engine/weather.ts#hailSwathIntensity` versus
  `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay`.
- **Evidence:** Different geometry (metres/perpendicular band vs normalised
  column fraction); agronomy uses the former, grid tick the latter; no parity
  assertion.
- **Impact:** The hail an agent sees spatially can differ from the hail that
  damages its stand.
- **Fix:** Extract one shared pure swath function and consume it from both.

## HS-04 [Medium] Grid swath probability is binary, defeating the per-field draw

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts:628-635`
  (`input.hailActive ? 1 : 0`).
- **Evidence:** With probability 1, the salt-40 roll never excludes a field.
- **Impact:** Spatial hail is uniform-on-event rather than per-field.
- **Fix:** Pass a real severity/probability value.

## HS-05 [Medium] Hail damage capped below the calibrated band

- **Where:** `src/farmbench/engine/yield.ts#hailDamageFactor` versus
  `CALIBRATED_EXTREMES` `severe_hail` `stageDependentLoss: [0.4, 1]`.
- **Evidence:** Max quality loss = stage weight (0.25 mature … 0.85 emergence).
- **Impact:** Hail is too survivable and mature crops can never be knocked out.
- **Fix:** Rescale to the published band and add mature-stand grain knock-out.

## HS-06 [Medium] Only the first failed field can be replanted

- **Where:** `src/farmbench/engine/water-operations.ts:752-767`.
- **Evidence:** `firstFailed?.id !== fieldId` returns unchanged; only the first
  failed field in array order qualifies.
- **Impact:** After a multi-field swath the agent cannot replant most fields.
- **Fix:** Test the requested field's own `stage === 'failed'`.

## HS-07 [Medium] No hail-specific insurance/claim settlement

- **Where:** `src/farmbench/engine/non-crop-insurance.ts`,
  `events-breadth.ts#eventLossCents`.
- **Evidence:** Losses are generic event pricing; no hail indemnity keyed to the
  event or per-field loss.
- **Impact:** The persona's "file insurance" step has no distinct settlement.
- **Fix:** Add a hail claim path priced from realised per-field loss.

## HS-08 [Low] Unreachable branch in swath band test

- **Where:** `src/farmbench/engine/weather.ts:1553-1554`.
- **Evidence:** `perpendicular > width` can never be reached after
  `perpendicular > width / 2` returned.
- **Fix:** Delete line 1554.

## HS-09 [Low] Missing wind direction silently defaults to 90°

- **Where:** `src/farmbench/engine/weather.ts:1539`.
- **Evidence:** `windDirectionDeg ?? 90`.
- **Impact:** An unknown direction is presented as a confident east-west swath.
- **Fix:** Treat an absent direction as unknown (widen the swath) or require it.
