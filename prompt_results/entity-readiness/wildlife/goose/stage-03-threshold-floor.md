# Stage 3 — Economic threshold floor

## Scope

Verify that `economicThresholdPressure` (cost / (crop value × max loss × efficacy)) sets the vertebrate pressure floor, that `economicThresholdForSpecies` is the single authority, and that a below-threshold goose observation does not silently command a control purchase.

## Stage verdict

**Partially functional.** The floor exists, is the single authority, and gates both the damage path and the public purchase path. Its numeric calibration, however, is wrong: it prices `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` as if one day's pressure produced a 0.18 season-long loss, whereas the live damage path applies `pressure × 0.03` per day and reaches at most 0.03 season loss per species. This is WLD-GOOSE-01 (High).

## Evidence matrix

| Gate | Exact source | Observation | Evidence class | Pass |
|---|---|---|---|---|
| Core formula | `src/farmbench/engine/pests.ts#economicThresholdPressure` (lines 1146–1182) | `cost / (cropValue × maxYieldLossPct × efficacy)`, clamped 0..1; returns 1 when preventable ≤ 0 | source-verified | yes |
| Species authority | `wildlife.ts#economicThresholdForSpecies` (lines 411–428) | `maxYieldLossPct = min(0.18, damagePerAnimalDay × wildlifeExposureDaysForSpecies(id))`; default control = cheapest targeting the species | source-verified | structurally yes |
| Cheapest goose control | `wildlife.ts#cheapestControlForSpecies` (lines 555–571) | `repellent` (900¢/acre, efficacy 0.38) | source-verified | yes |
| Exposure days | `wildlifeExposureDaysForSpecies` (lines 400–407) | `min(120, 150) = 120` for goose | source-verified | value questionable |
| Live floor in damage | `wildlifeFieldFactor` (lines 613–614) | `if (speciesPressure < economicThresholdForSpecies(id)) continue;` | source-verified | yes (but see discontinuity) |
| Purchase gate | `wildlifeTreatmentDecision` (lines 434–493) | `treat = effectivePressure >= economicThreshold && netBenefit > 0`; target-only via `targetObservedPressure` | source-verified | yes |
| Default enforcement | `install_wildlife_control` (wildlife registry, line 160) | `requireEconomicPayback: input['advisoryOnly'] !== true`; refused with `BELOW_ECONOMIC_THRESHOLD` before ledger | source-verified | yes (resolved WLD-*-09/05) |
| Acre-scaled totals | `wildlifeTreatmentDecision` lines 478–491 | `preventableLossCents`/`netBenefitCents` returned when acres finite and > 0 | source-verified | yes (resolved WLD-*-03/04) |

## Complete trace

- **Public exposure / schema.** `install_wildlife_control` (registry/wildlife.ts, order 91.2) exposes `advisoryOnly: boolean` in its hand-written schema via `schemaWithExtraArgs`; `get_wildlife_status` returns `recommendations[].economicThreshold`, `treat`, `netBenefitCentsPerAcre`, `preventableLossCents` and `netBenefitCents`. `scout_wildlife` returns the noisy observed pressure that the decision is compared against.
- **Registration / visibility.** All three wildlife entries are non-placeholder and provider-visible. `availableToolsForState` imposes no wildlife-specific prerequisite.
- **Handler.** `install_wildlife_control` checks the control id, then delegates to `installWildlifeControl` with `requireEconomicPayback = advisoryOnly !== true`. `get_wildlife_status` calls `wildlifeTreatmentDecision` per control.
- **Engine mutation.** On `treat === true`, `installWildlifeControl` posts the cost to `crop_protection`/`cash` and appends the bounded control record. On `treat === false`, it returns `BELOW_ECONOMIC_THRESHOLD` with no state change.
- **Scheduler / tick caller.** The same floor is applied each `agronomy` tick inside `wildlifeFieldFactor`; no separate Night caller.
- **Persisted state / invariants.** No threshold state is persisted; it is derived from constants and the control profile. The damage path reads hidden pressure, not a caller label.
- **Observation / alert.** `fieldDecisionProjection` publishes each species' `threshold.pressure`, the named threshold control, its cost/efficacy and whether the control targets only that species (observe-alerts.ts, lines 4512–4563).
- **Ledger / NAV.** Only on an accepted install (see stage 5).

## Source arithmetic for goose

- `wildlifeExposureDaysForSpecies('goose') = min(120, 150) = 120`.
- `maxYieldLossPct = min(0.18, 0.03 × 120) = min(0.18, 3.6) = 0.18`.
- `preventable = 100_000 × 0.18 × 0.38 = 6_840¢/acre`.
- `economicThresholdForSpecies('goose') = round(900 / 6_840, 3) = 0.132`.
- At any observed pressure ≥ 0.132, `wildlifeTreatmentDecision.repellent` reports `netBenefitCentsPerAcre = 5_940` and `treat = true`. The same calculation caps `maxLossPct` at 0.18 for pressures ≥ 0.05, so almost the whole pressure range is judged profitable.

The live damage path does not produce that loss: `wildlifeFieldFactor` adds `pressure × 0.03 × remaining` once per day (capped per day at 0.18). Over the 150-day window at pressure 1.0 a single species produces a 3% yield reduction at most (≈ 3,000¢/acre at 100,000¢/acre) — not the 18,000¢/acre assumed by the threshold. A 30-day, 38%-efficacy repellent installed at peak can save at most ≈ 3,000 × (30/150) × 0.38 = 228¢/acre against a 900¢/acre cost. The guard therefore authorizes an economically losing purchase (WLD-GOOSE-01).

## Notes

- The floor is also applied as a hard step in `wildlifeFieldFactor`: pressure 0.131 produces zero damage, while pressure 0.132 jumps to 0.004/day. This is a second-order consequence of the miscalibrated floor (WLD-GOOSE-03, Medium).
- The prior caveat that `economicThresholdForSpecies` is the single authority and that totals are acre-scaled is confirmed resolved; no open finding is reported for those specific points.
