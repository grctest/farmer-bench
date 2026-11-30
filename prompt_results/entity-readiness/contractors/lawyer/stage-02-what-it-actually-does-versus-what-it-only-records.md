# Stage 2: What it actually does versus what it only records — Lawyer (paid specialist)

**Stage verdict: Partially functional.** The verdict is a real gate input, not a display string.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `manage_consultation action=request specialistId=lawyer topic=contract`. |
| Registration and availability predicate | Contract topic gated by `SPECIALIST_TOPICS`. |
| Handler and validation/normalization | No caller-supplied verdict or fee; handler binds state clock. |
| Engine mutation | Night reply writes `contractReview` verdict from persisted draw (`:597-599`). |
| Scheduler / Night caller | `finance-system.ts:145`. |
| Persisted state + invariants | Verdict persisted on record; invariants hold. |
| Observation / alert / deadline | Verdict shown in status; no dedicated resolved alert (S-03). |
| Ledger / NAV settlement | Fee posts once; verdict has no second charge. |
| Exact source symbols | consultation.ts#contractReviewFor:1135; #contractReviewBlock:1169 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PARTIAL | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

S-03; LAW-06 (residual outlet coverage).

## Scope note

Lawyer specialist and the consultation → contract-review → sale-gate → ledger path; the full contract/legal code and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. LAW-06 residual un-gated outlets and silent forfeiture on cancellation remain open. Post-remediation context: LAW-05 — `consultation.ts#contractReviewBlock` is consumed at `markets.ts` and `market-channels.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/consultation.ts#contractReviewBlock`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
