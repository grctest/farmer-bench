# Stage 13 — Invariants, guard paths and 365-day durability

**Bottom line:** Source-level guards are coherent: `runTick` asserts invariants every tick, the fee posting keeps ledger cash equal to finance cash, consultation records satisfy shape/cap invariants, and year rollover arithmetic stays in range. **No 365-day run was executed**, so no runtime "reaches terminal state" claim is made. Duplicate requests fail safe only within dispatcher idempotency scope.

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_consultation action=request/status`; no destructive action | `tools/registry/consultation.ts:30-86` | SV |
| Registration / availability predicate | No hidden prerequisites; cash/topic/cap guards are engine-level | `engine/consultation.ts:190-226` | SV |
| Handler | Failure paths return original state; dispatcher maps codes to `rejected` | `tools/registry/consultation.ts:58-62`; `tools/registry-types.ts:334-352` | SV |
| Engine mutation | Balanced ledger posting + consultation seam + notices only | `engine/consultation.ts:246-274,331-344` | SV |
| Scheduler / Night caller | `runTick` advances clock, runs all systems (including finance Night pass), then asserts invariants | `engine/tick.ts:80-105`; `engine/finance-system.ts:139` | SV |
| Persisted state + invariants | `assertStateInvariants` calls `assertConsultationState`; `assertLedger` requires `accountBalanceCents(cash) === finance.cashCents`; year rollover via `addInfoDays` keeps `arrivalDay` 1..365 | `engine/state/invariants.ts:42,133,697-701`; `engine/state/invariants-extra.ts:~1010-1044`; `engine/info-state.ts:196-205` | SV |
| Observation / alert | Pending/ready alerts and `CONSULT_REPLY_READY` notice; no harness-level alert | `engine/consultation.ts:333-369`; `engine/observe-views.ts:2147` | SV |
| Ledger / NAV settlement | Money is debited once; no mint path found (all postings balanced, no refund branch) | `engine/consultation.ts:246-262`; `engine/ledger.ts:132-190` | SV |
| Guard-path outcomes | Unknown id → `UNKNOWN_PRODUCT`; wrong topic/short brief → `VALIDATION_ERROR`; cap → `RECORD_CAP_EXCEEDED`; low cash → `INSUFFICIENT_FUNDS`. All non-destructive | `engine/consultation.ts:190-226` | SV |
| Duplicate path | Exact replay in same round is deduped by dispatcher; repeats in other rounds/callIds create new records and new charges (bounded at 6/specialist) | `runner/dispatcher.ts:774-793`; `engine/consultation.ts:217-222` | SV |
| 365-day terminal claim | Not probed; no `bun test`/dispatcher run performed | — | Not probed |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `assertStateInvariants` runs after every tick | SV | `tick.ts:102-104` |
| Invariant covers consultation state and ledger cash parity | SV | `invariants.ts:133,699`; `invariants-extra.ts:~1010-1044` |
| Fee post cannot break cash invariant | SV | `consultation.ts:268-271` |
| Year-boundary arrival remains valid | SV-arith | `info-state.ts:200-204` |
| Guard paths non-destructive | SV | `consultation.ts:190-226` |
| No money minting path found in source | SV | balanced postings, no reversals |
| 365-day run reaches terminal state without harness faults | **Not probed** | dispatcher probes unauthorized |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | — |
| Effective | Fail | Service outcome absent |
| Observable/recoverable | Partial | — |
| Settled/durable | Pass | Invariants and cash parity hold |
| Repeatable/economical | Partial | Duplicate/cap caveats; runtime unverified |

Related findings: **F-05**, **F-06**, **F-01**.
