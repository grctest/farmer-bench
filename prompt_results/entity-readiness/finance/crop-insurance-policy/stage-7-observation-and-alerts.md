# Stage 7 — Observation and alerts (crop insurance)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Status tool | `get_insurance_status` decodes policies, deadlines and the seven-day claim hold | Pass |
| Deadline wall | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` includes state-backed insurance dates on a 60-day horizon | Pass |
| Claim outcomes visible | `INSURANCE_CLAIM_BLOCKED`, `INSURANCE_COVERAGE_VOID`, `INSURANCE_FRAUD`, `PREVENTED_PLANTING_DUPLICATE`, `PREVENTED_PLANTING_CLAIM_MISSING` notices | Pass |
| Denial/appeal path | `claimDenialNotice` plus `appeal_insurance_denial`; appeal restores the recorded denied indemnity within 60 days of the loss with complete documents | Pass |
| Next enabling tool | Denial notices name the enabling tool where one exists | Pass |

Trace: `src/farmbench/engine/insurance-engine.ts#INSURANCE_APPEAL_POLICY`; `src/farmbench/tools/registry/insurance.ts#appeal_insurance_denial`.
No finding.
