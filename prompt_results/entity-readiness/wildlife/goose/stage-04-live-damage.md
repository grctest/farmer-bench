# Stage 4 — Live damage path

## Scope

Verify that `wildlifeFieldFactor` is called by the agronomy settlement path, returns exactly 1 when the optional `WildlifeFieldState` seam is absent or the stand is unplanted, applies seeded pressure × per-animal-day damage reduced by active control efficacy and capped at 0.18, feeds `agronomy.ts#fieldPestQuality` as a trailing factor, and that the resulting damage reaches field yield or lot quality rather than only a scouting note. Also verify that observation noise never publishes hidden truth.

## Stage verdict

**Partially functional.** The damage path is genuinely live and reaches harvested biological yield (and lot quality) on both the whole-field and zone paths. The observation-truth gate fails: `get_wildlife_status` and `buildObservation` republish an exact hidden `fieldDamageFactor`, and the status tool falls back to raw hidden pressure for recommendations when the sighting is stale or absent (WLD-GOOSE-02, High).

## Evidence matrix

| Gate | Exact source | Observation | Evidence class | Pass |
|---|---|---|---|---|
| Unseamed field = 1 | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` lines 601–603 | `wildlife === undefined || daysPlanted < 0` → `1` | source-verified | yes |
| Seeded pressure | line 606 | calls `wildlifePressure(seed, clock, field)` | source-verified | yes |
| Per-species vulnerability | lines 608–612 | `wildlifeVulnerableOnDay` + `pressure <= 0` skip | source-verified | yes |
| Economic floor | lines 613–614 | below `economicThresholdForSpecies(id)` skipped | source-verified | yes (miscalibrated, WLD-GOOSE-01) |
| Control suppression | lines 615–617 | `wildlifeDamageRemainingForSpecies`; best single efficacy, never stacked; strict gate optional | source-verified | yes |
| Aggregate cap | lines 619–620 | `min(0.18, damage)`; returns `round((1 − capped) × 1000)/1000` | source-verified | yes |
| Caller 1 (whole field) | `src/farmbench/engine/agronomy.ts` lines 1698–1701 | trailing `wildlifeFactor` argument to `fieldPestQuality` | source-verified | yes |
| Caller 2 (zone) | `agronomy.ts` lines 2196–2199 | same trailing argument in `qualityForZone` | source-verified | yes |
| Factor applied | `agronomy.ts#fieldPestQuality` lines 1000–1012, 1035–1060 | validates 0..1, multiplies quality by `wildlifeFactor` in both sprayed and unsprayed branches | source-verified | yes |
| Reaches yield | `agronomy.ts` lines 1989, 2274 → `phenology.ts#advanceCropStandTick` lines 751–879 | `pestQuality` → `dailyGrowthSufficiency` (min) and `dailyQualityProduct` → `biologicalYieldPerAcre` | source-verified | yes |
| Reaches harvest lot | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (line 666) | `biologicalYieldPerAcre`/`cumulativeQuality` consumed by harvest yield and grade | source-verified | yes |
| Observation noise | `wildlifeObservation` lines 285–314 | ±0.25 additive noise, clamped, separate stream indices | source-verified | yes for scouting values |
| No hidden truth on reads | `observe-alerts.ts` line 4586; `registry/wildlife.ts` lines 204–208, 219 | publishes exact `fieldDamageFactor`; stale/absent sighting falls back to `wildlifePressure` | source-verified | **no (WLD-GOOSE-02)** |

## Complete trace

- **Public tool / action.** `get_wildlife_status` (registry/wildlife.ts, order 91.3, phase `*`, readOnly) returns `observedPressure`, `observationAgeDays`, `staleObservation`, `lastObservation`, `seamActive`, `fieldDamageFactor`, controls and optional recommendations. `scout_wildlife` creates the seam. `install_wildlife_control` changes the efficacy multiplier.
- **Schema.** `get_wildlife_status` has a generated closed fallback schema (fieldId/field_id among the common keys); no required array.
- **Registration / availability.** Non-placeholder, provider-visible, no state prerequisite.
- **Handler.** `get_wildlife_status` calls `observedWildlifePressureStatus` and `wildlifeFieldFactor`; `scout_wildlife` calls `wildlifeObservation` + `recordWildlifeObservation`.
- **Engine mutation.** None on status; scouting/installing mutate `field.wildlife`. Damage itself is a pure read of seed, clock and field state.
- **Scheduler / tick caller.** `createAgronomySystem` (agronomy.ts, line 1205) is installed as canonical tick system `agronomy` and runs under `runTick` (tick.ts, line 83). The per-day quality is committed on the night tick in `advanceCropStandTick`.
- **Persisted state / invariants.** `field.wildlife` (controls + observations) and the stand's `biologicalYieldPerAcre`/`cumulativeQuality`/`qualityHistory` persist. `assertCropAnimalCareState` bounds wildlife records.
- **Observation / alert.** `fieldDecisionProjection` emits the per-field `wildlifeObservation` block with noisy species pressures, threshold, controls and an advisory `fieldFactor` (observe-alerts.ts, lines 4479–4590). `wildlifeAlerts` emits a `wildlife:<field>` alert naming the species, pressure and enabling tool, plus a `crop_damage` complaint at ≥ 0.55.
- **Ledger / NAV.** The damage itself has no direct cash posting; it reduces `biologicalYieldPerAcre` and the harvested lot quantity, which later settles through the normal sale path. Control cost is on the ledger (stage 5).

## How the damage reaches yield

1. `wildlifeFieldFactor` returns a per-day multiplier `1 − min(0.18, Σ species_pressure × 0.03 × remaining)`.
2. `fieldPestQuality` returns `withWildlife(base_quality)` = `base_quality × wildlifeFactor`, in both the sprayed/weeded and untreated branches.
3. `createAgronomySystem` passes that value as `pestQuality` to `advanceCropStandTick`.
4. On each night tick, `dailyGrowthSufficiency` is the minimum of the six quality categories and the crop accumulates `biologicalYieldPerAcre` proportional to that sufficiency; `dailyQualityProduct` also folds the pest quality into the season quality index.
5. `applyHarvestCompletion` reads the stand's `biologicalYieldPerAcre` / `cumulativeQuality` and creates the lot, so the goose damage is reflected in quantity and grade, not only in a note.

## Hidden-truth findings

- `get_wildlife_status` computes `decisionValues = observation?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(seed, state.clock, field))` (registry/wildlife.ts, lines 204–208). With a stale or missing sighting on an otherwise seamed field, recommendations, per-control economic payback and `netBenefitCents` are derived from the exact hidden draw.
- The same tool always returns `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` (line 219) once the seam exists, exposing the exact hidden factor. `fieldDecisionProjection` repeats it as `wildlifeObservation.fieldFactor` (observe-alerts.ts, line 4586).
- The design doc (`lat.md/precision-agronomy.md#Vertebrate pests`) promises noisy sightings that "never publish hidden truth"; these two fields violate that contract. Fix and regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md) (WLD-GOOSE-02).
