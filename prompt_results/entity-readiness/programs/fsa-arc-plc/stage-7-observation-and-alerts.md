# Stage 7: Observation and alerts

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `get_programs` is provider-visible in the observe domain at phase `*` | `src/farmbench/tools/registry/observe.ts:1304` |
| Reachable | Read-only; no prerequisites | `observe.ts:1307` |
| Executed | Handler derives eligibility, filed acreage, payment, dated deadlines and enabling tools per elected crop | `observe.ts:1328-1390` |
| Effective | Reads the same `fsaEligibilityForState`/`fsaPaymentReadout` authorities as settlement | `programs.ts:1025`; `src/farmbench/engine/fsa.ts#fsaPaymentReadout` |
| Observable | Deadline rows and `enablingTools: ['apply_grant','file_acreage_report','close_program_documents']`; `buildObservation` carries FSA deadlines too | `observe.ts:1350-1367`; `src/farmbench/engine/observe-alerts.ts:975-976` |
| Settled | Read-only; posts nothing | `observe.ts:1304` |
| Repeatable | Pure projection over state | same |

## Trace and notes

- The observation is advisory but state-derived; it cannot invent eligibility because it calls the same engine gate settlement calls.
- F-04 (Low): the AGI ceiling and payment-limit values are not disclosed as named fields even though they are the stated terms of the program. An agent cannot see how close it is to either limit.
- No alert pushes the agent toward `apply_grant` outside the signup window; the deadline row shows the election deadline.

Findings: F-04.
