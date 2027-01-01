# 05 Efficacy

## Scope

Does an installed control decay, suppress only existing loss (never create damage), and flow through crop quality into harvest and yield — with the wildlife factor exactly 1 on a field without the seam?

## Stage verdict

**Functional with a disclosure defect (source-verified)** — decay, non-stacking suppression, the 0.18 damage cap and the `wildlifeFieldFactor = 1` neutral path are all wired into `fieldPestQuality` and settled harvest quality; a control can only reduce damage. Open defect: hidden pressure drives the residual damage once the seam exists (M-62-1). No crop-stage weighting exists (run-day windows only).

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `wildlifeFieldFactor` is a trailing factor of `fieldPestQuality`; per-field observation and status publish `fieldFactor`, per-control `efficacy`/`daysRemaining`. |
| Reachable | Pass | Sunflower bird-exposure path and general quality path are both live; every field with a seam reaches `fieldPestQuality`. |
| Executed | Pass | `createAgronomySystem` calls `fieldPestQuality` for whole-field and zoned stands each tick. |
| Effective | Pass | Wildlife factor multiplies pest quality; harvest settlement consumes the persisted `qualityHistory`, and sunflower `birdDamagePct` settles yield and grade. |
| Observable and recoverable | Partial | `fieldDamageFactor` is published; the species-level hidden pressure behind it is not (M-62-1). |
| Settled and durable | Pass | Quality is persisted in `cropStand.qualityHistory` and settled at harvest; seed is context-derived (`context.seed`), not caller-supplied. |
| Repeatable and economical | Source-only | Decay is deterministic from persisted dates; no fixed-seed run executed. |

## Evidence matrix

| Element | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Control decay | `get_wildlife_status`; per-field observation | order 91.3, phase `*`; observe | `wildlifeControlStatus` / `controlEfficacy` | none | none | reads `installedYearIndex`/`installedDay` | `elapsedDays`, `daysRemaining`, `expired`, decayed `efficacy` | none | `src/farmbench/engine/wildlife.ts#controlEfficacy`, `#wildlifeControlStatus` | source-verified |
| Suppression (non-stacking) | — (internal) | — | `wildlifeDamageRemainingForSpecies` | none | none | reads active controls | `damageRemaining` per species | none | `src/farmbench/engine/wildlife.ts#wildlifeDamageRemainingForSpecies` | source-verified |
| Damage factor | `get_wildlife_status` (`fieldDamageFactor`); per-field observation (`fieldFactor`) | as above | `wildlifeFieldFactor` | none | none | reads `field.wildlife`, `cropStand` | `1` when seam absent or no stand; `round((1 − min(0.18, damage)) × 1000)/1000` otherwise | none | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor`, `#wildlifePressure`, `#wildlifeVulnerableOnDay` | source-verified |
| Quality propagation | `get_observation` (quality/pest slices); harvest settlement | agronomy tick | `fieldPestQuality(..., wildlifeFactor, ...)` whole-field and zoned | `cropStand.qualityHistory` receives `pestQuality: pestQ` | `createAgronomySystem` — daily tick, no wildlife-specific pass | `cropStand.qualityHistory`, `cropStand.pestQuality` | `qualityHistory` reconciled | none | `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `#createAgronomySystem` (call sites ~1729, ~2236, writes ~2066, ~2351) | source-verified |
| Harvest settlement | `harvest_field` / `createHarvestWorkOrder` | field_work | `applyHarvestCompletion` / zoned commit | harvest draft persists `birdDamagePct` and graded quality | harvest completion run by scheduler | `HarvestSummaryRecord` / crop lot quality; no damage column on summary | lot `birdDamagePct`; observation mirrors the same `birdDamagePctForExposure` | yield × quality drives sale basis; NAV via inventory | `src/farmbench/engine/crop-completion-harvest.ts` (bird damage ~1309–1358), `src/farmbench/engine/crop-zone-commit.ts` (~544–571), `src/farmbench/engine/wildlife.ts#birdDamagePctForExposure` | source-verified |
| Sunflower netting | `get_observation` `birdExposure`; bird alert | observe | `birdDamagePctForExposure` with `nettingRemaining = 1 − wildlifeDamageRemainingForSpecies('crow')` | none | none | reads crow netting control | `birdExposure { damagePct, maxPct: 30, ratePctPerDay: 0.8, ... }`; alert at ≥5%, high ≥15% | yield/grade loss avoided | `src/farmbench/engine/observe-alerts.ts` (~1712–1735, ~4460–4500) | source-verified |
| Absent seam is exactly 1 | — | — | `wildlifeFieldFactor` early return | none | — | `field.wildlife === undefined` | factor 1 | — | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` | source-verified |

## Trace

1. `controlEfficacy`: `elapsed = (clock.yearIndex − installedYearIndex) × 365 + clock.day − installedDay`; returns 0 once `elapsed > persistenceDays`, else `max(0, round((efficacy − elapsed × habituationPerDay) × 1000) / 1000)`.
2. `wildlifeDamageRemainingForSpecies` starts at 1, keeps the minimum `1 − efficacy` across active controls that target the species (best single control; two controls never stack below the best), and returns 1 for an unprotected, expired or non-target species.
3. `wildlifeFieldFactor` returns 1 immediately when the field has no seam or no planted stand. Otherwise it draws hidden `wildlifePressure` per species, skips species outside `wildlifeVulnerableOnDay` (planted + run-day window) or below `economicThresholdForSpecies`, adds `pressure × damagePerAnimalDay × remaining`, caps at `MAX_WILDLIFE_DAMAGE_SHARE` (0.18) and returns 1 − capped.
4. Damage can only decrease when a control is installed: `remaining` is ≤ 1 and multiplies the species loss. Installing a control never adds a species, window or pressure term.
5. `fieldPestQuality` applies the wildlife factor inside `withWildlife` after pest pressure, beneficials and disease are resolved (whole-field ~1777, zoned ~2275), and the result is stored as `pestQuality` on the crop stand's quality history.
6. Harvest settlement consumes persisted quality; for sunflower the overdue bird exposure is additionally folded into quantity and grade using the same netting reduction and persisted as `birdDamagePct` on the lot.
7. Note: damage is gated by the planted stand and the run-day window, not by crop growth stage. There is no stage-weighted multiplier in the wildlife model; "stage" enters only through the generic `fieldPestQuality` profile path; the wildlife term is a flat multiplier.

## Findings linked

- M-62-1 (Medium): hidden per-species pressure after scouting with no control; only the aggregate factor is published.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: efficacy and decay are live and monotone; disclosure of the hidden driver remains incomplete.

## Implementation update (2026-12-31)

M-62-1 is implemented and verified. `wildlifeDamageBreakdown` is now the single authority for the damage factor and per-species `damageShare` (`remaining` after controls), and is published by `get_wildlife_status` and the field observation. The raw hidden pressure draw remains unpublished; only the settlement damage share is exposed, so the loss is attributable across stale sightings. Regression: `bun test tests/unit/agent-readiness-v6-vertebrate-pest-farmer.test.ts -t "M-62-1"` passes; `tests/unit/engine/p1-wildlife-pressure.test.ts` and `tests/unit/strict-policy-gates.test.ts` also pass.
