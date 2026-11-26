# Stage 6 — Planting calendar: right, too early, too late

**Stage verdict: Partially functional.** The Mar 25–Apr 30 window, optimal Apr 1–20,
day-130 final-planting deadline, 0.7 void factor and per-crop early/late slopes are
live at settlement. The calibrated tier path and Replant economics exclude sugar
beets, and the soil-temp gate is 5 °C rather than the advertised 4 °C.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| Window Mar 25–Apr 30 / optimum Apr 1–20 | `sugar_beet.json:11-31`; `src/farmbench/catalog/crops.ts#cropCalendarWindow:178` | source-verified | Exposed |
| Slopes optimum DOY 100, early .002, late .008 | `timing-curves.ts#PLANTING_SLOPES:91-98` | source-verified | Effective |
| `plantingDateYieldFactor` live | `timing-curves.ts#plantingDateYieldFactor:138`; called `crop-completion.ts:502`, `crop-zones.ts:437` | source-verified | Effective |
| Final day 130 + 0.7 void | `timing-curves.ts#FINAL_PLANTING_DAYS:730`, `#finalPlantingCoverage:782`, `#FINAL_PLANTING_VOID_FACTOR:795`; called `crop-completion.ts:507-514` | source-verified | Effective |
| 4 °C soil gate | `PLANTING_SLOPES.sugar_beet.minSoilTempC = 5` (`:97`); `germinationFactor` at `crop-completion.ts:523-530`; `soilTemperatureGate` in `crop-zones.ts:328-330` | source-verified | Effective (drift) |
| Calibrated tiers exclude sugar beet | `timing-curves.ts#calibratedPlantingCropForCrop:304-312`; `#calibratedPlantingYieldFactor:315`, `#calibratedPlantingSoilTempGate:335` | source-verified | Effective (partial) |
| Replant trigger / economics | `timing-curves.ts#REPLANT_TRIGGERS:397-408` (corn/soybean only), `#replantTriggered:425`, `#replantEconomics:652`; called `crop-zones.ts:675,1309` guarded by crop | source-verified | Effective (**fails for sugar beet**) |
| Prevented-planting uses same calendar | `src/farmbench/engine/insurance-engine.ts#preventedPlantingCents`; FSA RMA profiles `calibrated-finance.ts#RMA_CROP_PROFILES` (note: sugar beet is non-RMA final-day in `NON_RMA_FINAL_PLANTING_DAYS`) | source-verified | Partial |

## Full trace

- **Public tool / action + schema**: `plant_field` / planting work-order tool (`field_work`, `M/A`, args `cropId|fieldId|acres|varietyId|seedLotId|finalPlantingOverride|frostOverride`) in `src/farmbench/tools/registry-work-order-planting.ts`; `claim_prevented_planting` in `insurance.ts`.
- **Registration / availability predicate**: single planting registration; `maybeActivateCropWorkOrder` binds machine/operator or queues.
- **Handler**: `createPlantingWorkOrder` converts run-day→Jan-day (`registry-work-order-planting.ts:152`), warns `past_final_planting` (`:153-159`), `rotation_interval_short` (`:134-138`), `plow_required` (`:140-142`), `stone_load` (`:143-148`).
- **Engine mutation**: completion computes `plantingFitness` (`crop-completion.ts:497-503`), `lateInsuranceFactor` (`:507-514`) and seeds `createCropStand` with catalog GDD/base.
- **Scheduler / Night caller**: planting work order bound by `runScheduler`; stand advances per tick in `agronomy.ts`.
- **Persisted state + invariants**: `CropStand.plantingDay`, `gddTarget`, `predictedFloweringDay`; `FieldState.plowRequiredNext`; insurance prevented-planting records.
- **Observation / alert**: warnings surfaced as work-order/notice with enabling tools; `get_field_status` shows `plowRequiredNext`.
- **Ledger / NAV settlement**: seed cost and insurance premium posted; late planting voids coverage (fitness penalty at harvest).
- **Evidence class**: source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass |  |
| Reachable | Pass |  |
| Executed | Pass | Slopes and deadline consumed at settlement (SV). |
| Effective | **Partial** | 5 °C gate vs 4 °C; no calibrated sugar-beet tier; no replant path (SB-06). |
| Observable/recoverable | Pass | `past_final_planting`, `plow_required`, `stone_load` warnings present. |
| Settled/durable | Pass | Stand + insurance state persist. |
| Repeatable/economical | Pass (tech) |  |

Findings: **SB-06** (gate drift + missing replant), **SB-04** (plow warning).
