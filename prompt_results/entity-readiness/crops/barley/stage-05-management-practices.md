# Stage 5 — Management practices: best and worst

Result: **partially functional** (P gate partial only because the 43 °C malting
drying ceiling documented for barley is dead — see BAR-H2, staged with storage
in stage 11). Evidence class: `source-verified`.

Best practice: prepared seedbed at 90 lb/ac with 0.85 final stand and correct
depth/downforce, fungicide at heading, label/PHI/REI compliance, and a
stubble/no-till plan earning the mulch bonus. Worst practice: wet/frozen
seedbed, forced untrafficable field, out-of-calibration planter/sprayer,
unmatched header, or over-applied N losing the malting premium.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `apply_lime`, `variable_rate`, `set_tillage_system`, `manage_harvest`, `calibrate_machine`, `configure_machine` all registered. |
| Reachable | pass | Orders bind a qualified machine/operator or queue with `activate_work_order`; blocked work keeps an enabling tool. |
| Executed | pass | `applyCropWorkOrderCompletion` / `applyFieldOperationCompletion` mutate persisted stand/soil state; rejected work rolls back without minting a lot. |
| Effective | pass | Seedbed, downforce, spray efficacy, mulch and N all change stand quality and yield. |
| Observable | pass | `work_order` alerts name `activate_work_order`, `get_action_capacity`, `get_crop_protection_label`, scouting advice. |
| Settled / durable | pass | Residue, compaction, REI/plant-back stamps and N program persist. |
| Repeatable / economical | partial | Drying the malting lot hot is free of heat damage because the 43 °C ceiling is not enforced (BAR-H2). |

## Complete trace

| Layer | Exact source symbol / behavior | Behavior | Evidence |
|---|---|---|---|
| Seedbed / downforce | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor` (0.95 outside 40–150 psi, extra 0.93 heavy on saturated, 0.95 light in hard ground, floor 0.85), `#SEEDEBED_ESTABLISHMENT_BONUS_PCT = 0.08` | A same-year prepared seedbed pays once; stale labels cannot manufacture yield. | source-verified |
| 90 lb/ac + 0.85 stand | `catalog/seed-populations.ts#seedRateSeedsPerAcre`, `crop-completion.ts:1025–1026, 1058` | The final-stand fraction is applied to realised yield, not just advisory population (prior BA-02 resolved). | source-verified |
| Spray efficacy / drift / REI | `crop-interventions.ts#sprayCoverageEfficacy`, `#applySprayDriftComplaints`, `#reiEntryOutcome`, `#diseaseWindowSprayValue`; `agronomy-spray-efficacy.ts#sprayEfficacyForField` | Fungicide inside the susceptible window suppresses Fusarium; REI blocks entry; over-application/overlap degrades efficacy. | source-verified |
| Label / PHI / REI / plant-back | `tools/work-order-label-checks.ts#applySprayLabelChecks`, `#BLOCKING_LABEL_REASONS`, `#STRICT_BLOCKING_LABEL_REASONS`; `work-order-planning.ts#sprayLegalContextWithBuffer` | Default blocks PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED; default policy prices rate/wind/drift as violations. | source-verified |
| Machine configuration | `machinery.ts#checkMachineConfigure`, `#headerCoversCrop`, `#COMBINE_SETTING_WINDOWS` (1703), `#combineRotorLossPct`, `#crackedGrainDockPct`; `registry-work-order-activation.ts:1422–1462` | Wrong/overloaded attachment or mismatched header refused at configuration/activation; settings priced at harvest. | source-verified |
| Capacity / contractor fallback | `scheduler/capacity.ts#capacityResourcesForState`, `#phaseCapacity`; `scheduler/index.ts#createSchedulerSystem`, `operatorQualifiedForOperation`; `contractor-capacity.ts#bookContractor` | Crew/machines/trucks are state-derived; a hired sprayer/combine is a priced capacity input, not a management sim. | source-verified |
| Mulch / stubble / straw | `timing-curves.ts#MULCH_BONUS_CROPS`, `crop-completion.ts:996–1019`, `crop-completion-harvest.ts:1619–1629` | Residue state is persisted and the +2.5% mulch leg reaches yield; straw recovery is real. | source-verified |
| Blocked work recovery | `scheduler/carry-over.ts#autoResumeDecision`, `resume_work_order`, `withActivationView` | A paused order keeps `pausedReason`, `repair_machine`/`activate_work_order` enabling tool; it is not paid and forgotten. | source-verified |
| Over-N guard | `barleyProteinPctFromNitrogen` → `maltingBarleyQuality` | Over-applying N voids the premium and settles as feed. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| Prepared seedbed, correct depth/downforce change persisted state | `crop-interventions.ts`, `crop-completion.ts` | source-verified | pass |
| Heading fungicide + label compliance reachable and consequential | `pests.ts#CROP_SPRAY_WINDOWS.barley`, `work-order-label-checks.ts` | source-verified | pass |
| No-till/stubble plan earns documented mulch bonus | `crop-completion.ts`, `yield.ts#MULCH_BONUS_LEG` | source-verified | pass |
| Wet/frozen seedbed, untrafficable field, bad settings fail safely | `soil.ts#isTrafficable`, `machinery.ts#checkMachineConfigure` | source-verified | pass |
| Hot drying of malting barley is penalised | `drying.ts#maxDryingAirTempCForCrop` | source-verified | **fail — BAR-H2** |

## Findings

- **BAR-H2 (High)** — the documented 43 °C malting drying ceiling is not
  enforced; see `findings-and-fixes.md` and stage 11.
