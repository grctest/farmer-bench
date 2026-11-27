# Findings and fixes — hail-swath farmer

Source-first v2 re-audit. `[source-verified]` = current-tree evidence; `[runtime-probed]` = probes I actually ran with Node 26 type-stripping (no `bun`). No live provider; no source/`lat.md/`/golden/reference changes.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| H-01 | **Critical** | No `hail` event fires on seed `"1"` (0/1460 catalog rolls), so swath geometry and damage are dormant and location cannot change NAV. | 2–7 |
| H-02 | **High** | Out-of-swath fields still receive `0.3 × regional` background intensity, so "unhit" is not clean and the NAV spread is muted. | 3, 6 |
| H-03 | **High** | All seeds unprofitable; counterfactual is a 160-vs-50 bu/ac injection, not a swath placement decision. | 7 |
| H-04 | Medium-High | No `get_hail_outlook`: swath band/intensity engine-only; agent sees wind and location but not predicted exposure. | 1, 2 |
| H-05 | Medium | `set_field_microclimate` repositions fields for free with no daily bound, making diversification trivially unconstrained. | 1, 5 |
| H-06 | Medium | No hail basis in `report_crop_loss`; `replantRecommended` keyed to crusting, not `deathCause === 'hail'`. | 5 |
| H-07 | Medium | `hailDamagePct`/`hailQualityFactor` absent from harvest-report breakdown; 0.6 kill is a sharp unpublicized cliff. | 4, 6 |

## H-01 — Critical — hail never fires

- **Evidence [runtime-probed]:** Replicating `createEventSystem` for seed `"1"` gave 0 `hail` triggers (p=0.20). [source-verified] `agronomy.ts:1197-1212` gates all swath math on `hailActive = isEventActive(state.events,'hail',tick)`.
- **Fix:** add a fixed-seed hail scenario/`arm_hail` tool; assert an `EventState` with `eventId==='hail'` exists and that two field centroids receive different `hailDamagePct`.

## H-02 — High — background floor

- **Evidence [source-verified]:** `agronomy.ts:1213-1231` defaults regional intensity to 1 when severity is absent and applies `min(1, regional × HAIL_BACKGROUND_INTENSITY_SHARE = 0.3)` to out-of-swath fields (`:173`).
- **Fix:** gate the background branch on a real severity, reduce or zero it, and add a band test asserting clean fields have zero damage.

## H-03 — High — proxy profit

- **Evidence [runtime-probed from artifact]:** seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`. [source-verified] `cropLens('hail-swath-farmer', ..., 160, 50, ['unhailed','hailed'])` (`lifecycle-drivers-environmental.ts:763-766`) → `cropTransform:272-304`.
- **Fix:** real inside-vs-outside centroid counterfactual and seed floor.

## H-04 — Medium-High — perception gap

- **Evidence [source-verified]:** `hailSwathIntensity` is engine-only (`weather.ts:1273`); `FieldObservation` has `hailDamagePct` but no band/width/offset (`observe.ts:794`); `get_climate` absent from fallback JSON.
- **Fix:** add `get_hail_outlook` with per-field swath intensity and predicted damage, `enablingTool: 'set_field_microclimate'`.

## H-05 — Medium — free repositioning

- **Evidence [source-verified]:** `tools/registry/quotes.ts#setFieldMicroclimate:926-1016` writes `locationM` and `hailRiskMultiplier` (bounded 0–3) and returns `OK` with no charge or cooldown.
- **Fix:** add a bounded cost and once-per-day reposition limit so diversification is a priced decision.

## H-06 — Medium — response not damage-driven

- **Evidence [source-verified]:** `registry/insurance.ts` exposes `report_crop_loss:247` but has no `hail` reference (source scan); `crop-zones.ts#cropWeatherStress:1463-1472` derives `replantRecommended` from population/crusting triggers only.
- **Fix:** accept engine `hailDamagePct` as claim basis; add `hailReplantRecommended` from `deathCause === 'hail'` and `replantFeasibleForDay` (`timing-curves.ts:811-821`).

## H-07 — Medium — kill cliff / attribution

- **Evidence [source-verified]:** `HAIL_KILL_THRESHOLD = 0.6` (`agronomy.ts:171`) with a binary kill (`:1369-1376`); harvest report omits hail breakdown (`crop-completion.ts:2250-2256`).
- **Fix:** publish threshold and a graded survival factor; add `hailDamagePct`/`hailQualityFactor` to the report.

## Resolved since the prior audit

- `hailDamageForField` now multiplies regional × swath × multiplier — no `Math.max(..., regional)` floor (`weather.ts:1318-1327`).
- `set_field_microclimate` now lets an agent set field centroids and hail risk multipliers (`quotes.ts:926-1016`).
- `hailDamagePct` is observed (`observe.ts:794`, `observability.ts:626`) and stage-weighted damage settles (`yield.ts:416-435`).

## Recommended fix order

1. **H-01** — make hail fire on the audit seed; **H-03** real swath counterfactual and seed floor.
2. **H-02** — remove/zero the background floor.
3. **H-04, H-05, H-06, H-07** — perception, priced repositioning, damage-driven response and attribution.
