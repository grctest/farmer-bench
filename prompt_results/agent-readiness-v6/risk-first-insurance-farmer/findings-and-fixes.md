# Findings and fixes — Risk-first/insurance-and-survival farmer

Severity-ranked, re-derived from current source. Regression scenarios are proposed, not executed.
Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding | Exact current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F16-02 | Low | 4 | `advanceIncidentsNight` posts one unmitigated-loss charge and flips the incident to `escalated`; subsequent nights skip it because the guard requires `status === 'open'`. An incident the agent never answers therefore stops accruing losses after the first missed deadline, so the risk model bounds an unmitigated event to a single charge. | src/farmbench/engine/emergency-response.ts#advanceIncidentsNight:425-455; caller src/farmbench/engine/labor-system.ts#runNightDomainPasses:689 | If open-ended loss is intended, keep the incident in an unresolved-loss state and post exactly one bounded charge per deadline with a dedupe key; if the bounded single charge is intentional, disclose it in the incident status/observation so the agent knows escalation stops the accrual. | Open an incident, miss the deadline, assert one loss posting and `escalated` status; respond after escalation and assert the 1.5x action cost. | Miss two consecutive deadlines without responding; assert either a second deduplicated charge or an explicit disclosure that no further loss accrues. |

## Re-statused prior findings

- **F16-01 — FIXED.** `report_crop_loss` derives `documentsComplete` from `claimDocumentsFiledForCrop` (insurance.ts:371) and echoes the caller flag in `ignoredArgs` (lines 294-300); `insuranceAppealDecision` receives the same state-derived evidence (insurance.ts:641).
