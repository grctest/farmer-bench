# Stage 5 - Coverage protection

Insurance enrollment before the sales-closing deadline, acreage filing, prevented planting and coverage voids. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `enroll_insurance`, `file_acreage_report`, `claim_prevented_planting`, `get_insurance_status` each registered once | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`; `#observeToolEntries` | source-verified | Pass |
| Enrollment window | `enroll_insurance` is `M/A/E` and must precede the RMA sales-closing deadline; a late enrollment is refused with the deadline | `insurance.ts` entry; `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`insurance:rma:sales_closing`); `RMA_INSURANCE_DEADLINES` | source-verified | Pass |
| Acreage filing | `file_acreage_report` records planted acres per crop/year; `filedAcreageFor` reads them back | `src/farmbench/engine/programs.ts#filedAcreageFor`; `src/farmbench/engine/fsa.ts:110` | source-verified | Pass |
| Prevented planting | `claim_prevented_planting` requires a real policy, an active event and filed acreage; a bare claim is refused | `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting`; `insurance.ts` entry | source-verified | Pass |
| Night settlement | Prevented planting is settled by Night from persisted policy/event/acreage state; indemnity posts once | `src/farmbench/engine/finance/lending-night.ts:116`; `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | source-verified | Pass |
| Coverage void | Final-planting coverage voids are derived from filings, not from a caller flag | `insurance-engine.ts#coverageVoidForFilings`; `insurance-night.ts:277` | source-verified | Pass |
| Final-planting factor | The void factor and coverage share enter yield/settlement at completion | `timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`; `crop-completion.ts:836-841` | source-verified | Pass |
| Policy invariants | Claim year not in the future, claim fields paired, settled cents only with a noticed/documented/covered claim | `src/farmbench/engine/state/invariants-insurance.ts#assertInsuranceState` | source-verified | Pass |
| NAV | Indemnities post to cash/receivables and the policy is an asset with premium liability | `insurance-night.ts#insuranceSettlementNight`; `src/farmbench/engine/scoring.ts#computeNav` | source-verified | Pass |
| Rejections | Specific codes with enabling tools (enroll, file acreage, claim) and unchanged state | `insurance.ts` entries | source-verified | Pass |

## Notes

- Coverage voids are a consequence of filing/planting state, not a caller boolean (source-verified).
- One-time indemnity is guarded by persisted claim year/settled year, so a repeated Night cannot pay twice (source-verified).
