# Gate 10 — Repeatable and economical

**Verdict: Partially functional (source-verified).** A second season after a
harvested potato enforces the mandatory plow (`PLOW_REQUIRED`);
`PLOW_REQUIRED_AFTER_CROPS` = {potato, sugar_beet}. An unharvested potato sets
neither the plow flag nor the history marker (F1). No fixed-seed second-season
run was executed, so harness-fault termination is not re-probed.

## Trace tuple

| Element | Value |
|---|---|
| Public tool/action + schema | `plant_field` · `harvest_field` · `till` (`start_work_order`) · `terminate_crop` |
| Registration/availability predicate | `plant_field` refuses `PLOW_REQUIRED` without a completed till this crop year; `FIELD_OCCUPIED` for a retained stand |
| Handler | `createPlantingWorkOrder`, `applyHarvestCompletion`, `createTillageWorkOrder`, `createTerminateWorkOrder` |
| Engine mutation | `applyHarvestCompletion` sets `plowRequiredNext` and writes `fieldHistory`; `till` completion clears `plowRequiredNext`; `advanceCropStandTick` retains stand across day 365 |
| Scheduler/Night caller | `scheduler/index.ts`; `crop-completion.ts#advanceFieldCrop`; `tick.ts#runTick` |
| Persisted state | `field.plowRequiredNext`, `field.fieldHistory`, `field.cropStand`, `state.clock.yearIndex` |
| Observation/alert | `crop:plow_obligation`; `get_field_status` |
| Recovery action | `till`; `terminate_crop` |
| Buyer/disposal gate | `settledLotPriceCents`, `potatoOutletGradeDecision` |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`; `scoreFarmRun` |
| Exact source symbol + evidence class | `engine/crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS`, `engine/timing-curves.ts#FINAL_PLANTING_DAYS`, `#FINAL_PLANTING_VOID_FACTOR`, `engine/field-history.ts#rotationPathogenPressure`, `engine/scheduler/carry-over.ts#UNHARVESTED_HISTORY_MARKERS` — **source-verified** |

## Evidence

- **Mandatory plow** — a harvested potato sets `plowRequiredNext`; the next
  season's `plant_field` requires a completed `till` in the current crop year.
  **source-verified.**
- **Second season termination** — `advanceCropStandTick` retains an annual
  potato stand across the year boundary and the planting gate blocks re-plant
  until the field is cleared/terminated; no harness exception path was found in
  source. **not runtime-probed.**
- **Guard paths** — out-of-window plant is priced (day 140 void factor 0.7),
  cold seedbed hard-blocks only at zero seed quality, and a standalone
  disclaimer is not present. Support cost is separate from viability: the
  `plant_field` cold/void advise is advisory, not a charge. **source-verified.**
- **Final planting day** — `FINAL_PLANTING_DAYS.potato = 140`; `finalPlanting
  Coverage` and `FINAL_PLANTING_VOID_FACTOR` (0.7) are wired through
  `calibratedPlantingYieldFactor`. **source-verified.**

## Gaps

- **F1:** an unharvested potato never sets `plowRequiredNext` and never writes
  `fieldHistory`, so the "mandatory next-season plow after an unharvested
  potato" is not enforced (only the retained `cropStand` blocks planting).
- **F8:** the catalog harvest window is not enforced.
