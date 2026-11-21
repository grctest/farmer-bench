# Stage 5 — Coverage protection

## Intended behavior

The timing specialist must never let insurance coverage be voided by a late planting, and must be able to claim prevented-planting indemnity when a window is missed entirely because of weather. `lat.md/information-programs#Insurance` describes `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting`, state-bound `claim_prevented_planting`, and RMA deadlines; `lat.md/crops#Planting timing and weather losses` names `#finalPlantingCoverage` and `#FINAL_PLANTING_VOID_FACTOR`.

## What works now

- **The coverage void is really priced.** `src/farmbench/engine/crop-completion.ts:442-449` calls `finalPlantingCoverage(crop.id, plantingJanDay, effectData.finalPlantingOverride)` and multiplies the stand's yield potential by `FINAL_PLANTING_VOID_FACTOR = 0.7` (`timing-curves.ts:744`) when the result is `void_uninsured` (`:506-514`). Probe: corn booked on run day 120 (Jan 179) settled at 59.8 yield potential versus 121.8 on the optimum; the combined date slope × void factor drives the gap. This is not a notice.
- **The agent is warned at order time.** `src/farmbench/tools/registry-work-order-planting.ts:639-651` pushes `past_final_planting:<jan>_after_<deadline>:uninsured`. Probe at run day 186: `past_final_planting:245_after_150:uninsured`. `finalPlantingOverride:true` suppresses both the warning and the settlement penalty via `effectData.finalPlantingOverride`.
- **Prevented-planting settlement is fully wired and pays cash.** Probe: `enroll_insurance({crop:'corn', insuredAcres:40, coverageLevel:0.75})` → policy `POL-1` with `finalPlantingDay:151`, `preventedPlantingFactor:0.55`; `file_acreage_report({crop:'corn', filedAcres:40})`; with an active `flood` event, `claim_prevented_planting` returned `OK`, `indemnityCents:1,562,726`, `scheduledId:'PP-POL-1-flood-0-1'`. The claim ignores caller `guaranteeCentsPerAcre`/`factor` overrides (state-derived, post-v2 fix). The next Night consumed the scheduled item, posted `other_income`, and emitted `PREVENTED_PLANTING_PAID` (`insurance-engine.ts:269-325`, called from `src/farmbench/engine/finance/lending-night.ts:79`).
- Claim preconditions are state-bound and useful: a real policy, an active allowed event (`flood`, `drought`, `frost`, `hail`, `cold_snap`, `winter_storm`, `heat_wave` — `insurance-engine.ts:28-36`), a filed acreage report, and `acres ≤ min(filed, insured)` (`registry/insurance.ts:252-308`).

## What is broken or missing now

1. **The deadline is invisible until it is already breached (PW-02, High).** No observation deadline or `get_crop_guide` field announces the approaching final planting day, so the agent cannot plan to beat it; it learns only when a late order is rejected-with-warning. `namedDeadlines` in `src/farmbench/engine/observe.ts:1608-1770` has insurance sales-closing/acreage/premium deadlines but no planting deadline.
2. **Two conflicting final-planting dates (PW-06, Medium).** The void is priced against `FINAL_PLANTING_DAYS.corn = 150` / `soybean = 170` (`timing-curves.ts:687-702`), while the insurance policy reports and settles against `RMA_CROP_PROFILES.corn.finalPlantingDay = 151` / `soybean = 166` (`calibrated-finance.ts:132,145`). The claim result even returns `finalPlantingDay:151` while the planting warning says `after_150`. A specialist can be covered by one table and void by the other.
3. **Prevented planting does not check that the window was missed (PW-09, Medium).** `claim_prevented_planting` (`registry/insurance.ts:252-353`) never calls `isPastFinalPlanting`; it only requires an active event, a policy and an acreage report. `finalPlantingDay` is returned in the response but is informational. The "windows are missed entirely" branch is therefore gated on event presence rather than on the calendar condition the strategy is built around. This is defensible as real-crop-insurance semantics, but it is not the advertised trigger and should be explicit.
4. **Settlement-day drift can cross the deadline after a timely order (PW-04, Medium-High).** Because the penalty uses `completedClock.day`, a booking made on the final day and completed days later is graded as late (stage 3).

## Exact fixes

- Add the planting deadline to `buildObservation.namedDeadlines` and `get_crop_guide` (stage 1 fix) with `enablingTool:'plant_field'`, and derive `RMA_CROP_PROFILES.finalPlantingDay` from `FINAL_PLANTING_DAYS` (or vice versa) to close the two-table split.
- Price coverage from `effectData.intendedPlantingDay` (stage 3 fix) so a scheduler delay cannot void coverage after a timely order.
- Decide and document the prevented-planting trigger: either add an `isPastFinalPlanting(crop, janDay)` precondition to `claim_prevented_planting`, or change the tool description and `lat.md/information-programs#Insurance` to state that the weather event alone is sufficient and the final-planting day is only reported. Do not leave the current silent mismatch.
- Surface the `finalPlantingOverride` consequence in the response data (amount of yield/coverage forfeited) so the override is a visibly priced choice.
