# Findings and fixes — Risk-first/insurance-and-survival farmer

**Re-run metadata:** Re-derived from current source at commit `b22a8a34` (2026-11-28). The prior v6 table (commit `265dcc16`) was re-verified symbol-by-symbol; `emergency-response.ts` and `insurance.ts` are unchanged since, so F16-02 remains open and F16-01 remains fixed. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F16-02 | Low | 4 | `advanceIncidentsNight` posts one unmitigated-loss charge and flips the incident to `escalated` (emergency-response.ts:452); subsequent nights skip it because the guard requires `status === 'open'` (426). An incident the agent never answers therefore stops accruing losses after the first missed deadline, so the risk model bounds an unmitigated event to a single charge. | src/farmbench/engine/emergency-response.ts#advanceIncidentsNight:412-463; caller src/farmbench/engine/labor-system.ts#runNightDomainPasses:689 | source-verified | If open-ended loss is intended, keep the incident in an unresolved-loss state and post exactly one bounded charge per deadline with a dedupe key; if the single charge is intentional, disclose it in incident status/observation so the agent knows escalation stops accrual. | Open an incident, miss the deadline, assert one loss posting and `escalated`; respond after escalation and assert the 1.5x action cost. | Miss two consecutive deadlines without responding; assert either a second deduplicated charge or an explicit disclosure that no further loss accrues. |

## Re-statused prior findings

- **F16-01 — FIXED (re-verified).** `report_crop_loss` derives `documentsComplete` from `claimDocumentsFiledForCrop` (insurance.ts:371) and echoes the caller flag in `ignoredArgs` (294-300); `insuranceAppealDecision` uses the same state-derived evidence (641). No regression.
- **F16-02 — STILL OPEN (source-verified).** `advanceIncidentsNight:426,452` still gates on `status === 'open'` and flips to `escalated` after one charge; file unchanged since prior audit.

## Now-fixed items (resolved since earlier audits, re-verified current)

- F16-01 (state-derived claim documents) — fixed and re-verified. **source-verified.**
- No previously-open risk finding was resolved by commits `d65e9624` or `b22a8a34`; F16-02 remains open. **source-verified.**
