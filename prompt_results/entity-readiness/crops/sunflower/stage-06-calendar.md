# Stage 6 — Planting calendar: right / too early / too late (`sunflower`)

Verdict: **partially functional** (one Low clarification: catalog window end vs insurance
deadline; no runtime reachability proof). Persona seed 42 / realism_v1 / standard opening /
365-day horizon. All claims source-verified.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Full window May 1–Jun 15; optimum May 10–30 | `sunflower.json:11-31` | source-verified |
| Final planting day 165 (Jan-based) | `timing-curves.ts#FINAL_PLANTING_DAYS.sunflower = 165` (`:965`) | source-verified |
| `PLANTING_SLOPES` late-spring optimum day 140, 0.002 early / 0.005 late per day, 8 °C soil gate | `timing-curves.ts:80-85` | source-verified |
| `plantingDateYieldFactor`, `calibratedPlantingYieldFactor`, `soilTemperatureGate` live | `timing-curves.ts:175,402,214`; consumed `crop-completion.ts:850-857` | source-verified |
| `finalPlantingCoverage` / `FINAL_PLANTING_VOID_FACTOR = 0.7` live | `timing-curves.ts:1020,1033`; `crop-completion.ts:861-866` lateInsuranceFactor | source-verified |
| Too early → crusting, stand kill, replant cost | `timing-curves.ts#crustingEmergenceLossFraction:450`, `#replantTriggered:559`; `crop-completion.ts:855` (failedStand) | source-verified |
| Too late compresses 1,200 GDD, pushes flowering into heat, delays harvest toward frost | `FLOWERING_HEAT_RULES.sunflower:625`; `frostEscapeProjectionFor`; `predictedFloweringDayFor` (`phenology.ts:22`) | source-verified |
| Replant work order rebinds seed/labour/machine, produces new stand | `registry-work-order-planting.ts:841-881` (replant assumptions/cost), `replantEconomics`; `field-work.ts` terminate failed stand | source-verified |
| Prevented-planting uses day-165 calendar | `insurance.ts#claim_prevented_planting:689`; `work-order-planning.ts:212` `FINAL_PLANTING_DAYS`; `preventedPlantingCents` | source-verified |
| Jun 15 can mature before frost (source arithmetic) | 1,200 GDD ÷ `CALIBRATED_DAILY_GDD=12` = ~100 days; from day 166 → ~day 266 (< Oct 1 day 274) | source-verified estimate |

## Complete trace

- **Public tool / action + schema:** `plant_field` (window, `replant`, `machine_id`,
  `operator_id`, `zoneId`/`zones[]`), `get_replant_advice`, `get_planting_thermal_advice`,
  `claim_prevented_planting` (policy/event), `get_crop_guide` (window).
- **Registration / availability:** field-work/planting work orders in `TOOL_REGISTRY`;
  phase windows and inventory/cash gates; a failed stand requires `replant: true` or is refused
  (`registry-work-order-planting.ts:855-857`), with `get_replant_advice` as enabling tool.
- **Handler / engine mutation:** `applyPlantCompletion` computes `plantingFitness` from
  `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, herbicide carryover, unharvested
  carryover and `lateInsuranceFactor`; `finalPlantingCoverage` returns `void_uninsured` past day
  165 unless overridden; a failed stand can be terminated and re-planted with rebound seed,
  labour, machine and a fresh stand.
- **Scheduler / Night caller:** planting orders bind resources at booking and settle at
  completion; prevented-planting claims settle at Night via `preventedPlantingCents`.
- **Persisted state / invariants:** stand with `gddTarget`, `plantingDay`, fitness product;
  work-order once-keys; insurance claims (one per crop-year); invariants on order/stand state.
- **Observation / alert:** `get_planting_thermal_advice`, late-tier warning with
  `enablingTool:get_replant_advice` (`work-order-planning.ts:258-263`), insurance deadline notices.
- **Ledger / NAV:** seed/planting/hive debits post once; prevented-planting indemnity posts as
  `other_income`; a failed stand that is not replanted produces no phantom lot.
- **Exact source symbols:** as in matrix.

## Notes

- **Clarification (not a new severity finding):** the catalog window ends Jun 15 (Jan day 166)
  while the insurance final-planting day is 165 (Jun 14), so a Jun 15 planting is inside the
  catalog window but one day past the insurance deadline and is deliberately `void_uninsured`
  with a 0.7 fitness factor. The agent must read both; this is consistent with the prompt's
  stated values.
- The "Jun 15 reaches maturity before frost" statement is a **source-verified arithmetic
  estimate** using the advisory 12 GDD/day calibration; it is not a runtime-proofed outcome and
  depends on the persona's actual weather draw (late planting can push flowering into the
  flowering-heat band).
- Runtime dispatcher reachability not probed.
