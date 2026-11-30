# Frost, winterisation and burst pipe — Frost protection, winterisation and burst pipe — current-source re-audit

**Stage bottom line: PASS.** Entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Findings carried into this stage: WF-05, RESOLVED-2, RESOLVED-4.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | engine/water-rights.ts, :645, :656, :659, :662 | source-verified (structure) |
| Reachable | covered by trace fact 2 | #winterisationStatus:677-693, #frostPlantingGate:902, #frostProtectionOutcome:1007, #burstPipeOutcome:709-728, #applyBurstToField:741, #burstActive:753, #clearBurstFromField:769, #applyWinteriseCompletion:841 | source-verified (structure) |
| Executed | covered by trace fact 3 | #pipeBurstIrrigationGate:795-809, enablingTool:'repair_burst_pipe', field-work-irrigation-gates.ts:70-84, water-rights.ts:1094-1109 | source-verified (structure) |
| Effective | covered by trace fact 4 | tools/registry/infrastructure.ts:482, :542, engine/water-operations.ts#armFrostProtection, #advanceWaterOpsNight | source-verified (structure) |
| Observable / recoverable | covered by trace fact 5 | see trace | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | see trace | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below; every material claim is labelled there.

## Complete trace

1. `engine/water-rights.ts` pins `WINTERISATION_DEADLINE_DAY = 280` (`:645`), `WINTERISATION_COST_CENTS = 6,000` (`:656`), `BURST_PIPE_REPAIR_COST_CENTS = 65,000` (`:659`) and `BURST_REPAIR_WINDOW_DAYS = 21` (`:662`).
2. `#winterisationStatus:677-693`, `#frostPlantingGate:902`, `#frostProtectionOutcome:1007`, `#burstPipeOutcome:709-728`, `#applyBurstToField:741`, `#burstActive:753`, `#clearBurstFromField:769` and `#applyWinteriseCompletion:841` are all live, dated helpers; `frostGuardActiveOn:1388` is the shared previous-night guard (RESOLVED-2).
3. `#pipeBurstIrrigationGate:795-809` returns code `PIPE_BURST_ACTIVE` with `enablingTool:'repair_burst_pipe'`; it gates both order (`field-work-irrigation-gates.ts:70-84`) and completion (`water-rights.ts:1094-1109`). `clearBurstFromField` removes stamp and posted-cost marker so a second repair cannot charge twice.
4. Tools `get_winterisation_status` and `repair_burst_pipe` live in `tools/registry/infrastructure.ts:482` and `:542`; `manage_water_ops` books the priced arm through `engine/water-operations.ts#armFrostProtection` and `#advanceWaterOpsNight`.
5. RESOLVED-4: `applyWinteriseCompletion` has live completion callers. WF-05: these states are absent from `get_water_status`.

## Verdict for this stage

PASS. Evidence: source-verified for all mechanics cited above; runtime behavior not re-probed and economic viability not established here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional — WF-08 drift corrected by FROST_CROP_HARDINESS_C / frostPlantingGate**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
