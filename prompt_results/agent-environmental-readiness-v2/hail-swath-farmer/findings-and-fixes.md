# Findings and fixes — hail-swath farmer

Source-first v2 re-audit against the **current** source. `[source-verified]` = current-tree file/symbol evidence; `[runtime-probed]` = probes executed with Node 26 type-stripping (no `bun`); `[committed-artifact]` = checked-in reference file. No live provider; no source/`lat.md/`/golden/reference changes. Findings that no longer reproduce are explicitly marked **RESOLVED** in the last section.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| H-01 | **Critical** | Hail never fires on the audit seed | OPEN | 2-7 |
| H-02 | **High** | Background floor on out-of-swath fields | OPEN | 3,6 |
| H-03 | **High** | Proxy profit | OPEN | 7 |
| H-04 | **Medium-High** | Perception gap | OPEN | 1,2 |
| H-05 | **Medium** | Free field repositioning | OPEN | 1,5 |
| H-06 | **Medium** | Response not damage-driven | OPEN | 5 |
| H-07 | **Medium** | Kill cliff / attribution | OPEN | 4,6 |

## H-01 — Critical — Hail never fires on the audit seed (OPEN)

- **Evidence [runtime-probed]:** 0 hail triggers on seed "1" across 365×4 draws (p=0.20). [source-verified] `agronomy.ts:950` gates all swath math on `hailActive`; a `hail_replant_squeeze` run-config campaign can arm hail but is not a public tool.
- **Why it blocks:** Swath geometry and damage are dormant; field location cannot change NAV.
- **Fix:** Add a fixed-seed hail scenario/arming tool; assert an event with eventId "hail" and two centroids with different damage.

## H-02 — High — Background floor on out-of-swath fields (OPEN)

- **Evidence [source-verified]:** `agronomy.ts:1229` applies `min(1, regional × HAIL_BACKGROUND_INTENSITY_SHARE=0.3)` (`:173`) to out-of-swath fields.
- **Why it blocks:** "Unhit" is not clean and the NAV spread is muted.
- **Fix:** Gate the background branch on real severity, reduce/zero it, add a clean-field band test.

## H-03 — High — Proxy profit (OPEN)

- **Evidence [committed-artifact]:** Seeds 1/2/3 all `profitable:false`; `cropLens("hail-swath-farmer", …, 160, 50, …)` (`runner/lifecycle-drivers-environmental.ts:763-766`).
- **Why it blocks:** No fixed-seed reward for swath placement.
- **Fix:** Real inside-vs-outside counterfactual and seed floor.

## H-04 — Medium-High — Perception gap (OPEN)

- **Evidence [source-verified]:** `hailSwathIntensity` engine-only (`weather.ts:1273`); `FieldObservation` has `hailDamagePct` but no band/width/offset (`observe.ts:794`); no `get_hail_outlook`; `get_climate` absent from fallback JSON.
- **Why it blocks:** The agent sees wind/location but not predicted exposure.
- **Fix:** Add `get_hail_outlook` with per-field intensity and predicted damage.

## H-05 — Medium — Free field repositioning (OPEN)

- **Evidence [source-verified]:** `setFieldMicroclimate` (`quotes.ts:926-1016`) writes `locationM`/`hailRiskMultiplier` (bounded 0–3) with no charge or cooldown.
- **Why it blocks:** Diversification is trivially unconstrained.
- **Fix:** Add a bounded cost and once-per-day reposition limit.

## H-06 — Medium — Response not damage-driven (OPEN)

- **Evidence [source-verified]:** `report_crop_loss` has no hail basis; `crop-zones.ts#cropWeatherStress:1463-1472` derives `replantRecommended` from population/crusting only.
- **Why it blocks:** Severity does not drive scout/replant/claim decisions.
- **Fix:** Accept `hailDamagePct` as claim basis; add `hailReplantRecommended` from `deathCause === hail`.

## H-07 — Medium — Kill cliff / attribution (OPEN)

- **Evidence [source-verified]:** `HAIL_KILL_THRESHOLD=0.6` binary kill (`agronomy.ts:171,1369-1376`); harvest report omits hail breakdown (`crop-completion.ts:2250-2256`).
- **Why it blocks:** Attribution and graded response are missing.
- **Fix:** Publish threshold and graded survival; add hail breakdown to the report.
## Previously reported — now resolved (verified in current source)

- `hailDamageForField` now multiplies regional × swath × multiplier — no `Math.max(..., regional)` floor (`weather.ts:1318-1327`).
- `set_field_microclimate` lets an agent set field centroids and hail risk multipliers (`quotes.ts:926-1016`); `hailDamagePct` observed and stage-weighted damage settles (`yield.ts:416-435`).
- NEW this pass: a `hail_replant_squeeze` run-config campaign can arm a seeded hail swath (`weather-compound-disasters.ts:99-131`, `events.ts:386-417`) — but it is not a public agent tool, so H-01 stands for the tool-only persona.

## Recommended fix order

1. H-01 — make hail fire on the audit seed; H-03 — real swath counterfactual and seed floor.
2. H-02 — remove/zero the background floor.
3. H-04–H-07 — perception, priced repositioning, damage-driven response, attribution.
