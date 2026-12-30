# Stage 4 — Live damage path

## Stage verdict

**Partially functional (source-verified).** The opt-in seam, the seeded pressure × damage × control-suppression formula, the 0.18 cap and the feed into `fieldPestQuality` all exist, and the damage reaches `cumulativeQuality` and therefore harvest yield/test weight. Two material defects remain: the 0.18 cap is an instantaneous per-tick cap that the seasonal quality aggregation never approaches (DEER-01), and the public observation/status path publishes hidden truth (DEER-02). The live spatial grid's own pest-quality channel omits wildlife (DEER-03).

## Evidence matrix

| Gate / field | Evidence |
|---|---|
| Exposed — damage factor | `wildlifeFieldFactor(field, clock, seed, policy?)` in [`wildlife.ts`](/workspace/farmer-bench/src/farmbench/engine/wildlife.ts:595). Returns `1` exactly when `field.wildlife === undefined` or `daysPlantedFor(field, clock) < 0`. Evidence: `source-verified`. |
| Live formula | When the seam exists and a stand is planted: for each `id` in `WILDLIFE_IDS`, skip unless `wildlifeVulnerableOnDay(id, field, clock)`, `pressure > 0`, `pressure >= economicThresholdForSpecies(id)`, and (when strict/no-control gate applies) `remaining < 1`; otherwise `damage += pressure × damagePerAnimalDay × remaining`, where `remaining = wildlifeDamageRemainingForSpecies(field, id, clock)` (best single active control efficacy, never stacked). `capped = min(0.18, damage)`; returns `round((1 - capped) * 1000) / 1000`. Evidence: `source-verified`. |
| Agronomy wiring | `fieldPestQuality` (`agronomy.ts:970`) takes `wildlifeFactor = 1` as a trailing optional parameter and applies `quality × wildlifeFactor` in `withWildlife` (`agronomy.ts:1050-1065`). `createAgronomySystem` passes `wildlifeFieldFactor(field, context.completedClock, seed)` at the field callsite (`agronomy.ts:1700`) and the per-zone callsite (`agronomy.ts:2198`). Evidence: `source-verified`. |
| From quality to yield | `fieldPestQuality` returns the daily pest-quality category, which `advanceFieldCrop` accumulates in `qualityAccumulator`; at Night it stores the daily category means in `qualityHistory`, and `seasonQualityIndex` averages each category across the season and raises it to the crop's `sensitivities` (`phenology.ts:1078-1110`; corn pest weight 0.15 from `CROP_STRESS_WEIGHTS`, `phenology.ts:927-949`). Harvest completion computes `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`crop-completion-harvest.ts:1567-1575`) and `harvestToInventory` uses the same stand quality for grade/test weight. Thus wildlife damage reaches **both** harvested quantity and lot grade, not only a scouting note. Evidence: `source-verified`. |
| Cap semantics | The `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` comparison is inside `wildlifeFieldFactor`, so it caps the **one-tick** sum before producing a one-tick multiplier. Because `cumulativeQuality` averages the daily pest-quality category and applies the crop sensitivity exponent, the effective seasonal ceiling is much smaller (see arithmetic below). Evidence: `source-verified` + `source-derived arithmetic`. |
| Observation truth | `wildlifeObservation` is noisy and never returns the truth map. However, the public observation/status surface separately publishes hidden-derived values: `get_wildlife_status` returns an exact `fieldDamageFactor` and falls back to `wildlifePressure(seed, ...)` when the sighting is stale/absent; `observe-alerts.ts:4586` publishes exact `fieldFactor` when the observation seed is present; `installWildlifeControl` also falls back to hidden pressure for the payback gate. See DEER-02. Evidence: `source-verified`. |
| Spatial grid | `grid-tick.ts:975-985` computes `fieldPestQuality = hasPestData ? clampQuality(pestQuality(pestPressure)) : 1`; it does **not** multiply by `wildlifeFieldFactor`. In the single mode every opening has `zones` + `gridRef` (`scenario.ts:723-733`), `gridTickEnabled` is true, and `gridQualityFactorFor` multiplies harvest `cumulativeQuality` by `qDay` (`crop-completion-harvest.ts:735-744`). Wildlife therefore reaches yield only through the scalar channel while the grid quality channel is blind to it — see DEER-03. Evidence: `source-verified`. |
| Scheduler / Night | No dedicated wildlife Night pass. The agronomy system runs on every tick (`CANONICAL_SYSTEM_ORDER` includes `agronomy`, `tick.ts:32`; `createStandardSystems` builds it, `systems.ts:231-255`), and its field state is carried forward through each tick. Controls' expiry/habituation are computed from the clock at read time, not written by Night. Evidence: `source-verified`. |
| Ledger / NAV | Damage itself posts no money; the control purchase that reduces it posts the ledger as in Stage 5. Evidence: `source-verified`. |

## Source-derived magnitude proof (DEER-01)

Let `p` be constant deer pressure (0..1), no other stresses, no control, and a corn stand whose pest sensitivity is 0.15. One Night's pest quality is `1 − p × 0.045`. Because `seasonQualityIndex` averages the daily pest category over the season and then raises it to the corn sensitivity:

```text
quality_factor(p) = (1 − p × 0.045)^0.15
```

| Deer pressure `p` | Daily pest quality | Corn season quality factor | Yield loss |
|---:|---:|---:|---:|
| 0.25 (realistic season average) | 0.98875 | 0.99831 | 0.17% |
| 0.50 | 0.97750 | 0.99659 | 0.34% |
| 1.00 (absolute maximum, every day) | 0.95500 | 0.99312 | **0.69%** |

The 0.18 share cap therefore never binds in the settled harvest quality: the maximum possible seasonal loss from the live per-day path for **deer alone** on corn is about **0.69%**, not 18%. The payback guard and threshold assume 18% (Stage 3, DEER-01), so the stated economic benefit is overstated by roughly an order of magnitude or more.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — opt-in seam and exact 1.0 fallback. |
| Reachable | Pass — requires only the seam (created by scouting or installing a control) and a planted stand. |
| Executed | Pass by source trace; no live dispatcher probe. |
| Effective | Partial — reaches yield/grade, but the magnitude is mis-calibrated (DEER-01); grid channel omits it (DEER-03). |
| Observable | Partial — noisy pressure is honest; exact hidden factor/public status leak fails the never-publish-truth requirement (DEER-02). |
| Settled / durable | Pass — agronomy carries fields forward; harvest consumes persisted cumulative quality. |
| Repeatable / economical | Economically fails (DEER-01); no runtime 365-day proof. |

## Findings tied to this stage

- **DEER-01** — High, cap and threshold magnitude do not match the live path.
- **DEER-02** — High, exact hidden factor and hidden-pressure fallback expose hidden truth.
- **DEER-03** — Medium, spatial grid `qPest` omits wildlife.
