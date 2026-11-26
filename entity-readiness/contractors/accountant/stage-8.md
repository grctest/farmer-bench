# Stage 8 — Cancellation, penalties and failure modes

**Bottom line:** Rejection codes are specific, non-destructive and recoverable, and guard failures leave state/cash/NAV intact. There is **no cancel action and no refund/expiry outcome**, so a booked-but-unused consultation is a sunk 20,000¢ with no recovery path. **Partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | Only `request` and `status`; `default` branch returns `VALIDATION_ERROR` for unknown action | `tools/registry/consultation.ts:30-86` | SV |
| Registration / availability predicate | Rejections are engine-level, not registry-level | `engine/consultation.ts:190-226` | SV |
| Handler | On failure returns `{state: result.state, code, data}` with unchanged state; no mutation | `tools/registry/consultation.ts:58-62` | SV |
| Engine mutation | Failure branches all return the original `state` before any `withConsultations`/ledger work. Codes: `UNKNOWN_PRODUCT`, `VALIDATION_ERROR` (topic outside scope / short brief), `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` | `engine/consultation.ts:190-226,246-274` | SV |
| Scheduler / Night caller | No expiry/failed-reply branch: every unresolved record eventually resolves on arrival; no `expired` state | `engine/consultation.ts:291-324` | SV |
| Persisted state + invariants | Failed calls append nothing; ledger remains balanced; `assertStateInvariants` passes | `engine/consultation.ts:190-226`; `engine/state/invariants.ts:697-701` | SV |
| Observation / alert | Rejection data includes `field:'topic'`, `reason`, `specialistId`, `topic`; dispatcher maps codes to `rejected` status | `engine/consultation.ts:196-207`; `tools/registry-types.ts:334-352` | SV |
| Ledger / NAV settlement | No fee on failed request; no reversal mechanism on success (no cancel/refund) | `engine/consultation.ts:224-226,246-274` | SV |
| Design intent | Prompt expects non-destructive cancellation, defined fee/refund outcome on expiry/failure and no silent fee-without-advice path | `plan-prompt/contractors-13-accountant.md:59` | CA |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Guard failures leave state/cash/NAV intact | SV | all failure returns pass original `state` |
| Rejection codes specific and recoverable | SV | `consultation.ts:190-226`; `tool-codes.ts:68,394,472` |
| No cancel action | SV | `tools/registry/consultation.ts:30-86` |
| No refund / expiry / failed-reply outcome | SV | no reversal branch in `consultation.ts` |
| Fee posted but advice never materialises (run ends before arrival) | SV-arith | fee at request; resolution requires a later Night |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | — |
| Effective | Pass for rejections | — |
| **Observable/recoverable** | **Fail** | No cancel/refund path (F-05) |
| Settled/durable | Pass | No phantom debit on failure |
| Repeatable/economical | Partial | Sunk cost unavoidable |

Related findings: **F-05**, **F-06**, **F-01**.
