# Stage 3 — Economic threshold floor

## Stage verdict

**Partially functional (source-verified).** The threshold formula is implemented and the public install tool refuses a below-threshold purchase by default. However, the threshold's loss assumption does not match the live damage math (DEER-01), and the public status/install paths can fall back to hidden pressure when the sighting is stale (DEER-02).

## Evidence matrix

| Gate / field | Evidence |
|---|---|
| Exposed — threshold authority | `economicThresholdPressure({ cropValueCentsPerAcre, maxYieldLossPct, treatmentCostCentsPerAcre, treatmentEfficacy })` in [`pests.ts`](/workspace/farmer-bench/src/farmbench/engine/pests.ts:1146) returns `clamp(treatmentCost / (cropValue × maxLossPct × efficacy), 0, 1)`; non-finite/negative inputs throw `RangeError`. Evidence: `source-verified`. |
| Exposed — species wrapper | `economicThresholdForSpecies` (`wildlife.ts:411`) is the single per-species authority: it chooses the cheapest control targeting the species when none is supplied, sets `maxYieldLossPct = min(0.18, damagePerAnimalDay × exposureDays)`, and calls `economicThresholdPressure`. Evidence: `source-verified`. |
| Exposed — decision object | `wildlifeTreatmentDecision` (`wildlife.ts:434`) returns `treat = effectivePressure >= economicThreshold && netBenefitCentsPerAcre > 0`, plus threshold, preventable loss and net benefit; when `acres` is supplied it adds whole-field totals. It uses `targetObservedPressure` so only the control's target species count. Evidence: `source-verified`. |
| Reachable — public install | `install_wildlife_control` calls `installWildlifeControl(..., { requireEconomicPayback: input['advisoryOnly'] !== true, seed })` (`registry/wildlife.ts:154`), so payback enforcement is the default public path. A fresh below-threshold observation returns `BELOW_ECONOMIC_THRESHOLD` before any ledger entry. Evidence: `source-verified`. |
| Executed — damage floor | `wildlifeFieldFactor` calls `economicThresholdForSpecies(id)` for each species and skips damage entirely when `speciesPressure < pressureFloor` (`wildlife.ts:612-616`). The floor is therefore live in the damage path, not advisory-only. Evidence: `source-verified`. |
| Engine mutation / ledger | Threshold evaluation itself does not mutate state; a successful install later posts the cost (Stage 5). A refusal returns the original state unchanged and `{ fieldId, controlId }`. Evidence: `source-verified`. |
| Scheduler / Night | No scheduler/Night step; threshold is deterministic and evaluated synchronously at install and on each agronomy tick. Evidence: `source-verified`. |
| Observation / alert | Per-field observation exposes each species' `threshold` with the priced control id/name/cost/efficacy and `controlTargetsOnlySpecies` (`observe-alerts.ts:4521-4550`). `get_wildlife_status` exposes recommendations and thresholds per candidate control (`registry/wildlife.ts:220-266`), but see DEER-02 for hidden fallback. Evidence: `source-verified`. |
| Persisted state / invariants | Threshold state is not persisted; it is derived. The install gate is in `installWildlifeControl` and is not independently persisted. Evidence: `source-verified`. |

## Source-derived deer arithmetic

Published constants: `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000`, `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`, deer `damagePerAnimalDay = 0.045`, `wildlifeExposureDaysForSpecies('deer') = min(120, 365 - 0) = 120`.

| Control | Cost ¢/ac | Efficacy | `maxYieldLossPct` | Threshold = cost / (100000 × loss × efficacy) |
|---|---:|---:|---:|---:|
| `repellent` (cheapest deer-targeting) | 900 | 0.38 | `min(0.18, 0.045×120=5.4) = 0.18` | `900 / 6840 = 0.1316` → **0.132** |
| `deer_fence` | 5,200 | 0.78 | 0.18 | `5200 / 14040 = 0.3704` → **0.370** |

`wildlifeFieldFactor` uses the **cheapest** control's threshold (0.132 for deer). The below-threshold path is real: if a fresh observation is e.g. `deer = 0.10`, the install tool computes `treat = false` for both deer controls and returns `BELOW_ECONOMIC_THRESHOLD` without charging cash.

The flaw is the `maxYieldLossPct` input: it assumes `pressure × 0.045 × 120` of loss capped at 0.18, while the live path applies `pressure × 0.045 × remaining` as **one day's** multiplicative quality factor (see Stage 4). That is **DEER-01**: the threshold is mathematically expressed in one loss model and enforced against a different one.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — one threshold authority, one decision object. |
| Reachable | Pass — enforced by default in the public tool. |
| Executed | Pass by source trace; runtime not probed. |
| Effective | Partial — the floor changes damage, but the threshold magnitude is economically wrong (DEER-01). |
| Observable | Partial — exposed thresholds/recommendations, but stale/no-observation fallback leaks hidden pressure (DEER-02). |
| Settled / durable | Pass — refusal is non-destructive, success posts once. |
| Repeatable / economical | Fails economically (DEER-01). |

## Findings tied to this stage

- **DEER-01** — High, threshold/payback uses a loss model inconsistent with the live damage path.
- **DEER-02** — High, stale/no-observation status/install fallback to hidden pressure.
- **DEER-07** — Low, partial multi-target observation maps overstate preventable loss.
