# Findings and fixes — Risk-first / insurance-and-survival farmer (re-run)

**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28). The prior table (`265dcc16`, re-run `b22a8a34`) was re-verified symbol-by-symbol; **the open gap still reproduces**. Regression scenarios are **proposed, not executed**. Evidence **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F16-02 | Low | 4 | `advanceIncidentsNight` posts one unmitigated-loss charge and flips the incident to `escalated` (`emergency-response.ts:464-495`); later nights skip it because the guard requires `status === 'open'` (464). An incident the agent never answers stops accruing loss after the first missed deadline, so the risk model bounds an unmitigated event to a single charge. | `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight:451-506`; live caller `src/farmbench/engine/labor-system.ts#runNightDomainPasses:689` | source-verified | If open-ended loss is intended, keep the incident in an unresolved-loss state and post one bounded charge per deadline with a dedupe key; if a single charge is intentional, disclose it in incident status/observation so the agent knows escalation stops accrual. | Open an incident, miss the deadline, assert one loss posting and `escalated`; respond after escalation and assert 1.5x action cost. | Miss two consecutive deadlines without responding; assert either a second deduplicated charge or an explicit disclosure that no further loss accrues. |

## Re-statused prior findings

- **F16-01 — FIXED (re-verified).** `report_crop_loss` derives `documentsComplete` from `claimDocumentsFiledForCrop` (`insurance.ts:371`) and echoes the caller flag in `ignoredArgs` (295-297); `insuranceAppealDecision` uses the same state-derived evidence (641). No regression.
- **F16-02 — STILL OPEN (source-verified).** `advanceIncidentsNight:464,491` still gates on `status === 'open'` and flips to `escalated` after one charge. The intervening change added `eventId`/`severity`/`deadlineTick`/`respondedByTick` fields and severity grading but not repeat accrual.

## Now-fixed items (resolved since earlier audits, re-verified current)

- F16-01 (state-derived claim documents) — fixed and re-verified. **source-verified.**
- No previously-open risk finding was resolved by commits after the prior audit. **source-verified.**
