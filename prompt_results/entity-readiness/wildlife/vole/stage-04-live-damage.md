# Stage 4 — Live damage path

## Stage verdict

**Partially functional (source-verified).** The opt-in seam, the seeded pressure × per-animal-day damage × control-suppression formula, the 0.18 cap and the feed into `fieldPestQuality` all exist, and the damage reaches `cumulativeQuality` and therefore harvest quantity and grade. Two material defects remain: the guard/floor magnitude is mis-calibrated against the live per-day path (VOLE-01), the public observation/status surface leaks hidden truth (VOLE-02), and the live spatial-grid pest-quality channel omits wildlife (VOLE-03).

## Evidence matrix

| Gate / field | Evidence | Class |
|---|---|---|
| Opt-in seam return | `wildlifeFieldFactor` (`wildlife.ts:595`) returns `1` when `field.wildlife === undefined` or `daysPlantedFor(field, clock) < 0`. | source-verified |
| Per-species loop | For each `id` in `WILDLIFE_IDS`: skip unless `wildlifeVulnerableOnDay(id, field, clock)`, `pressure > 0`, and `pressure >= economicThresholdForSpecies(id)`; `damage += pressure × damagePerAnimalDay × remaining`. `remaining = wildlifeDamageRemainingForSpecies(field, id, clock)` = `min(1, 1 − best single active control efficacy)`. | source-verified |
| Strict gate | `requireControl = policy === 'strict' || field.wildlife.strictDamageGate === true`; if true and `remaining >= 1`, damage is skipped. Normal agronomy path passes no policy, so scouting alone activates damage (by design). | source-verified |
| Cap | `capped = Math.min(0.18, damage)`; return `round((1 − capped) * 1000) / 1000`. For vole alone the per-day maximum is `1 × 0.05 = 0.05`, so the 0.18 cap only binds with multiple species near maximum pressure. | source-verified |
| Agronomy wiring | `fieldPestQuality` (`agronomy.ts:970`) takes `wildlifeFactor = 1` as a trailing optional parameter; `withWildlife = (q) => clamp01(q × wildlifeFactor)`. `createAgronomySystem` passes `wildlifeFieldFactor(field, context.completedClock, seed)` at the field callsite (`agronomy.ts:1700`) and the per-zone callsite (`agronomy.ts:2196`). | source-verified |
| Quality → yield | `fieldPestQuality` becomes `pestQuality` in `advanceFieldCrop` (`agronomy.ts:1988`); `phenology.ts` averages the six quality categories over the season (`seasonQualityIndex`) and applies `dailyQualityProduct` with crop `sensitivities`; harvest computes `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` and uses the same stand quality for grade/test weight (`crop-completion-harvest.ts`). Damage reaches both lot quantity and grade, not only a scouting note. | source-verified |
| Observation truth | `wildlifeObservation` itself is noisy and never returns the hidden map. But three sibling reads publish hidden-derived values: `get_wildlife_status.fieldDamageFactor = wildlifeFieldFactor(...)`, `observe-alerts.ts` per-field `fieldFactor = wildlifeFieldFactor(...)`, and `get_wildlife_status`/`installWildlifeControl` fall back to `wildlifePressure(seed, ...)` when no fresh sighting exists. See VOLE-02. | source-verified |
| Spatial grid | `src/farmbench/engine/spatial/grid-tick.ts` (~:982) computes `fieldPestQuality = hasPestData ? clampQuality(pestQuality(pestPressure)) : 1` and never multiplies `wildlifeFieldFactor`. In the standard opening `zones` + `gridRef` exist, `gridTickEnabled` is true, and `gridQualityFactorFor` multiplies harvest `cumulativeQuality` and `biologicalYieldPerAcre` (`crop-completion-harvest.ts` ~:735). See VOLE-03. | source-verified |
| Scheduler / Night | No dedicated wildlife Night pass; the agronomy system (in `CANONICAL_SYSTEM_ORDER`, `tick.ts`) runs every tick and carries fields forward unchanged. Control efficacy/expiry are computed from the clock at read time. | source-verified |

## Source-derived magnitude (VOLE-01)

Let `p` be constant vole pressure 0..1, no other stresses, no control. One day's pest quality is `1 − p × 0.05` (cap not binding for vole). The season quality factor is `(1 − 0.05p)^s` where `s` is the crop's pest sensitivity weight.

| Vole pressure `p` | Daily pest quality | Corn (`s=0.15`) season factor | Soybean (`s=0.22`) | Potato (`s=0.26`) |
|---:|---:|---:|---:|---:|
| 0.25 | 0.9875 | 0.9981 (0.19%) | 0.9972 (0.28%) | 0.9967 (0.33%) |
| 0.50 | 0.9750 | 0.9962 (0.38%) | 0.9945 (0.55%) | 0.9934 (0.66%) |
| 1.00 | 0.9500 | 0.9923 (0.77%) | 0.9888 (1.12%) | 0.9868 (1.32%) |

With `rodent_control` active at full efficacy, `remaining = 0.38`, so at `p = 1` the corn factor is `(1 − 0.019)^0.15 = 0.9971`; damage avoided over a full peak season is ≈ `0.48%` of yield, i.e. roughly `480¢/acre` at the published `100,000¢/acre` crop value — **less than the 1,400¢/acre control cost even at the absolute pressure ceiling**. The payback guard still reports `9,760¢/acre` net benefit (Stage 3).

A typical spring planting window overlaps only days ~100–149 of vole's positive band, where the seasonal multiplier is `≤ 0.42`; realistic yields lost are then a fraction of the table above.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — seam and exact 1.0 fallback. |
| Reachable | Pass — seam created by `scout_wildlife` or `install_wildlife_control`, and a planted stand required. |
| Executed | Pass by source trace; no live dispatcher probe. |
| Effective | Partial — reaches persisted quality and harvest yield/grade, but magnitude is mis-calibrated (VOLE-01) and the grid channel omits it (VOLE-03). |
| Observable | Partial — noisy pressure is honest, but exact hidden factor/status leak fails the never-publish-truth requirement (VOLE-02). |
| Settled / durable | Pass — agronomy carries fields forward; harvest consumes persisted cumulative quality. |
| Repeatable / economical | Economically fails (VOLE-01); no runtime 365-day proof. |

## Findings tied to this stage

- **VOLE-01** — High, live magnitude vs guard.
- **VOLE-02** — High, hidden truth leak.
- **VOLE-03** — Medium, grid pest-quality channel omits wildlife.
