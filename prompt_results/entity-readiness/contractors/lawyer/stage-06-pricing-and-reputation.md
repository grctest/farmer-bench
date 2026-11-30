# Stage 6: Pricing and reputation — Lawyer (paid specialist)

**Stage verdict: Fully functional.** Pricing is honest and non-adjustable; only the forfeiture receipt is missing.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `status` lists fee/accuracy/bias/conflict. |
| Registration and availability predicate | 30,000c from `SPECIALISTS`; no fee argument. |
| Handler and validation/normalization | Fee multiplier 1; no-conflict means no `conflictNoted`. |
| Engine mutation | Draw shapes confidence and verdict (`:537-564`). |
| Scheduler / Night caller | Verdict can hold a sale. |
| Persisted state + invariants | Fee debited once; cancellation forfeits with no receipt (S-04). |
| Observation / alert / deadline | Fee and refundCents=0 visible on cancel. |
| Ledger / NAV settlement | Balanced debit forfeited, not minted. |
| Exact source symbols | consultation.ts:389-400,537-564,1312-1348 |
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
| Repeatable and economical | PASS | See trace above |

## Findings raised at this stage

S-04.

## Scope note

Lawyer specialist and the consultation → contract-review → sale-gate → ledger path; the full contract/legal code and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. LAW-06 residual un-gated outlets and silent forfeiture on cancellation remain open. Post-remediation context: LAW-05 — `consultation.ts#contractReviewBlock` is consumed at `markets.ts` and `market-channels.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/consultation.ts#contractReviewBlock`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
