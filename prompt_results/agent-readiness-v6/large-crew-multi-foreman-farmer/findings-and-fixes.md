# Findings and fixes — large-crew multi-foreman farmer (v6)

Source-only audit; every finding re-derived from current `src/`. No runtime result is claimed. Regression scenarios are proposed, not executed. A concurrent A1–A16 remediation stream was active; mapped actions are pending unless visible in the current tree.

## Severity-ranked table

| ID | Sev | Stage | Grounded finding (source-verified) | Exact current source | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | A-map |
|---|---|---|---|---|---|---|---|---|
| CRE-01 | Critical | 4 | `delegateWorkOrder` appends a notice with id `NOTICE-DELEGATED-WO-${order.id}`; re-delegating the same order produces duplicate ids and the next persisted read fails the duplicate-notice invariant (harness crash). | `src/farmbench/engine/delegation.ts:483-499`; `src/farmbench/core/ids.ts#uniqueNoticeId` | Wrap the notice id in `uniqueNoticeId(...)` (as other notice paths do) or use a canonical sequence id. | Re-delegate one order twice: two distinct notice ids, next tick valid. | Single delegation: one notice with the stable code. | A11 |
| CRE-02 | High | 6 | `file_labour_compliance` returns OK with zero penalty when the filing is not already late, and no Night pass charges a never-filed obligation, so a crew can avoid modeled compliance cost by never filing. | `src/farmbench/tools/registry/compliance.ts:528-569`; `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` | Charge the initial filing fee on first filing and add a Night overdue charge for obligations never filed, with an actionable enabling notice. | File on time: initial fee posts once. | Never file: Night overdue charge appears by the deadline. | A12 |
| CRE-03 | High | 7 | No crew-pure profitable reference exists; committed whole-farm artifacts show a seed-1 loss and CRE-01/02 distort payroll/compliance totals. | `README.md`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Add a sanctioned multi-foreman driver/reference with wages, withheld pay and filings reported; re-measure after CRE-01/02; keep flags tied to recomputed profit. | Ten-hand two-foreman driver reaches terminal state with a disclosed margin. | Duplicate-notice crash or missing penalties fails the reference check. | — |

## Concurrent plan caveat

A-map IDs are optional; re-check live source before closing any finding.
