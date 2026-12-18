# Spray-hand stage 12 — Failure modes

**Result: Pass.** Evidence: source-verified guard paths; no runtime probe.

## Evidence matrix

| Named failure | Guard / consequence | Source | Class |
|---|---|---|---|
| Label violation | `createSprayWorkOrder` returns `LABEL_VIOLATION` with blocks before inventory reservation; `applySprayLabelChecks` records priced violation; `application-constraints.ts#checkApplicationLabel` | source-verified | |
| Uncalibrated over-application | `sprayerCoverageFactor` → efficacy haircut; `agronomy-spray-efficacy.ts#sprayEfficacyForField` caps haircut at 0.5; `machinery-system.ts:1286–1289` posts `crop_protection`/`cash` waste; `subLabelRateOutcome` resistance | source-verified | |
| Drift complaint | `applySprayDriftComplaints` → standing debit + terms + notice; `sprayGuardCoverFactor` halves odds when a guard is assigned | source-verified | |
| Missed REI | `application-constraints.ts#REI_OVERRIDE_MODES` admits only `blocked`/`supervisor_override` with logged id; `reiEntryOutcome` logs illness + violation on entry anyway | source-verified | |
| Guard fails safely (no quality minted, no cost erased) | all booking guards return before `createOperationWorkOrder`; `ledger.ts#postLedgerEntry` once-keys; `postCappedLiabilityOnce` | source-verified | |
| Recovery through public tools | `activate_work_order`, `manage_sprayer clean`, `buy_ppe`, `manage_workforce certify`, `manage_bees`, `file_log_entry`, `pay_off_lien` etc. named as enabling tools | source-verified | |
| Standing not silently unchanged on complaint | `recordDriftComplaintAtMagnitude` returns persisted standing + terms multiplier | source-verified | |

## Trace

A failed application is either refused pre-mutation (no chemistry consumed, no crop quality minted) or booked with a priced consequence (violation, over-application waste, standing debit, efficacy haircut). SPRAY-01 weakens one guard (buffer) and SPRAY-02 weakens one differentiator (skill), but neither makes the four named failures silent no-ops.
