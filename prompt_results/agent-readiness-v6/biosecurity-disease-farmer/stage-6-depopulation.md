# Stage 6: Depopulation

## Verdict

**Partially functional.** Depopulation is strongly state-gated and caller indemnity rate is ignored; cash indemnity posting is sourced from engine constants.

## Public surface and trace

- **Public tool / action:** manage_livestock action=depopulate|depopulation|depopulation_order with head/headCount and reason
- **Exact schema / aliases:** reason non-empty; headCount safe integer <= herd.head; indemnityRate accepted but ignored.
- **Registration & availability predicate:** manageLivestockFollowups (registry-livestock-followups.ts:508-589).
- **Handler:** depopulationPlan (livestock-reportable.ts:329).
- **Engine mutation:** Requires active reportable standstill; removeHeadAndValue; indemnity = 50% of removed value.
- **Scheduler / Night caller:** No Night dependency for the order itself.
- **Persisted state & invariants:** herd.head/valueCents; government-payment ledger markers; notices.
- **Observation / alert:** reason codes for denied orders; notices.
- **Ledger / NAV settlement:** postLedgerEntry government payment (registry-livestock-followups.ts:585).

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Aliases present (source-verified). |
| Reachable | Standstill prerequisite (source-verified). |
| Executed | Handler calls depopulationPlan (source-verified). |
| Effective | Head and value removed; indemnity posted (source-verified). |
| Observable | Denial reason specific (source-verified). |
| Settled | Cash once (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Active reportable standstill required | source-verified | livestock-reportable.ts:333-350 |
| DEPOPULATION_INDEMNITY_RATE = 0.5 | source-verified | livestock-reportable.ts:50, :377 |
| Caller indemnityRate reported as ignoredArgs | source-verified | registry-livestock-followups.ts:587-589 |
| HPAI calibrated response gates poultry depopulation | source-verified | livestock-reportable.ts:338-340 |

## Notes

No additional stage-specific notes.
