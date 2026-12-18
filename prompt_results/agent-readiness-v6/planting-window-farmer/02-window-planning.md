# Stage 2 — Window planning

**Stage verdict: Fully functional** (one Low documentation/schema drift, F28-03, carried to findings).

The published calendar is internally consistent: calibrated per-crop optimum
windows and soil-temperature gates are the settlement authority, final-planting
dates are Jan-based extension dates converted to run days with the canonical
inverse, frost-tender planting requires an explicit override, and each timing
tier is directly linked to a yield factor. **Evidence class: source-verified**
throughout; no runtime probe.

## Per-crop window table (source-verified)

`timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` (Jan DOY basis; settlement authority per its header):

| Crop | Optimum (Jan DOY) | `minSoilTempC` | Late tiers (Jan DOY → loss/day) |
|---|---|---|---|
| corn | 110–125 | 10 | 131–140: 0.005; 141+: 0.015 |
| corn_early | 105–125 | 10 | 126–140: 0.005; 141+: 0.015 |
| soybean | 140–156 | 10 | 157–166: 0.004; 167+: 0.012 |
| spring_grain (oats/barley) | 91–115 | 4 | 122+: 0.01 |
| sorghum | 145–171 | 12 | 172+: 0.006 |
| winter_wheat | 244–263 | 4 | 264–275: 0.005; 276+: 0.01 |
| potato | 95–115 | 7.2 | 116–140: 0.008; 141+: 0.008 |
| sugar_beet | 91–110 | 4 | 111+: 0.008 |

Legacy `PLANTING_SLOPES` and `plantingDateYieldFactor` remain live only for
crops without a calibrated group (`crop-completion.ts:852-855`,
`crop-zones.ts:499`). `calibratedPlantingCropForCrop` selects the group.

## Date-unit conversion (the prompt's explicit concern)

- `core/calendar.ts#janDayOfYearFromRunDay` and `#runDayFromJanDayOfYear` are the
  canonical inverse pair; the crop year is March-based and 365 days with no leap day.
- `work-order-planning.ts#plantingWindowsForCrop` converts calibrated optimum days
  with `runDayFromJanDayOfYear(optimalStartDay/EndDay)`, converts `FINAL_PLANTING_DAYS`
  with `runDayFromJanDayOfYear(finalJanDay)`, and maps late tiers with `tierToRunDay`.
- `plantingWindowDeadlines` emits `dueDay` as `finalPlantingRunDay` (run-day basis)
  with `daysUntil = finalPlantingRunDay - state.clock.day`.
- `crop-completion.ts:840` converts the completion clock to Jan basis with
  `janDayOfYearFromRunDay(completedClock.day)` before pricing `plantingFitness`.
- `claim_prevented_planting` compares `eventStart.day` (run day) against
  `policy.finalPlantingDay` (run day, from RMA profile deadlines).

**Result: no run-day/Jan-day mix-up found.** The helper used in each direction is
the correct one (source-verified).

## Warnings vs hard gates vs override consequences

| Mechanism | Kind | Source |
|---|---|---|
| Cold seedbed | Non-blocking warning `cold_seedbed:<temp>C` at booking; only non-finite temp is a validation error | `crop-zones.ts:358-373`; `crop-completion.ts#calibratedPlantingSoilTempGate` used for warning, not refusal; germination falloff via `germinationFactor` |
| Predicted seed quality zero | Hard refusal ("planting rejected only when predicted seed quality is zero") | `registry-work-order-planting.ts` predicted-quality check |
| Residual herbicide carryover | Hard refusal `PLANT_BACK_RESIDUE` with `requiredDays`, `elapsedDays`, `enablingTool: advance_one_day`; mechanical weeding does not restart it | `field-work.ts:320-360`, `application-constraints.ts#carryoverPlantBackMet` |
| Untrafficable ground | Default refusal; `trafficOverride:true` books with priced mud wear/fuel | `field-work.ts` description, `scheduler/carry-over.ts` |
| Frost-tender planting | Hard gate requiring explicit override; `FROST_TENDER_CROPS` seven crops; `frostPlantingGate` computes `failedStandRisk` 0.3/0.65 and warning `frost_override:...` | `water-rights.ts#frostPlantingGate` (1322-1372), `registry-work-order-planting.ts:192` |
| Final-planting coverage void | `finalPlantingCoverage(...) === 'void_uninsured'` → `FINAL_PLANTING_VOID_FACTOR` 0.7 applied to `yieldPotential` fitness | `crop-completion.ts:862-868`, `timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` |

`ADVISORY_LOSS_FACTOR_LABELS` keeps legacy `lodgingLossFactor` / `waterStressFactor`
honest as advisory with no settlement caller (source-verified: `lodgingLossFactor`
has no caller outside validity/metamorphic and the advisory label path).

## Remaining GDD and season feasibility

- `varieties.ts#remainingSeasonGddForDay` is shared by the replant-advice tool
  and rescue economics (`crops.md#Planting timing and weather losses`,
  `registry-work-order-planting.ts#replantAssumptionsFor`).
- `phenology.ts#projectedAnthesisDayPercentiles` and `#frostEscapeProjectionFor`
  publish the maturity-to-frost margin; labelled advisory through
  `buildObservation` (`settlementInput: false`).

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — window helper module `work-order-planning.ts` is a helper (not a tool) but its values reach `get_crop_guide`, `get_upcoming_obligations`, and field observation | Symbols above |
| Reachable | Pass — deadlines emitted for unplanted fields with no pending order | `plantingWindowDeadlines` |
| Executed | Pass — tiers consumed at plant completion; frost/carryover gates at booking | `crop-completion.ts:850-868`, `field-work.ts:320-360` |
| Effective | Pass — each late tier multiplies fitness and therefore biological yield | `crop-completion.ts`, `yield.ts#yieldPotential` |
| Observable/recoverable | Pass — `deadlineObservation` rows carry `lateTiers`, `replantTool`, `enablingTool`; frost/carryover refusals name enabling tools | `work-order-planning.ts:306-352` |
| Settled/durable | Pass — fitness product persisted on the stand (`crop-completion.ts#applyPlantCompletion`) | Stand record |
| Repeatable/economical | Pass — deterministic curves, no fresh randomness in window math | `timing-curves.ts` |

## Finding carried forward

**F28-03 (Low):** `get_crop_guide` publishes `finalPlantingDay` only for sorghum
(`observability.ts:1714-1716`), even though `FINAL_PLANTING_DAYS` has dates for many
crops and `plantingWindowDeadlines` publishes them. A text-only agent requesting a
corn guide cannot see corn's final date in that response. Fix and regression
scenarios in [findings-and-fixes.md](findings-and-fixes.md).
