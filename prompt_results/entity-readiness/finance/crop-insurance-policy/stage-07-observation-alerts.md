# Stage 7 - Observation and alerts

Verdict: **Pass** (source-verified). Policy terms, deadlines, claim state and next tools are published.

## Evidence matrix

| Read | Evidence | Class |
| --- | --- | --- |
| Policy terms and status | `get_insurance_status` (`src/farmbench/tools/registry/observe.ts`) decoded policies | source-verified |
| Deadlines | policy deadline fields plus `src/farmbench/engine/observe-alerts.ts` RMA deadline rows | source-verified |
| Claim state | `policy.claimYearIndex`, `claimLossDay`, `claimReportedDay`, `claimNoticeMet`, `claimDocumentsComplete`, `adjusterHoldUntilDay` | source-verified |
| Next enabling tool | alerts and denial notices carry enabling tools (`report_crop_loss`, `file_insurance_documents`, `appeal_insurance_denial`) | source-verified |
| Observation block | `src/farmbench/engine/observe.ts#buildObservation` programs/insurance views | source-verified |
| Collateral status | not applicable to the policy itself; lender view covers pledged assets | source-verified |

## Trace

Persisted `state.insurance.policies` -> status projection and alerts; read-only.

## Gaps

None.
