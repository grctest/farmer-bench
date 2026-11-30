# Stage 10: Settlement, ledger and NAV — Lawyer (paid specialist)

**Stage verdict: Fully functional.** Fee settles once and is counted in NAV.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `postLedgerEntry` at request; no second path. |
| Registration and availability predicate | cash re-derived from ledger. |
| Handler and validation/normalization | One 30,000c debit at request. |
| Engine mutation | Night adds no fee. |
| Scheduler / Night caller | Journal survives tick/year boundary. |
| Persisted state + invariants | Statement tools expose posting. |
| Observation / alert / deadline | `scoreFarmRun:968` counts ledger NAV. |
| Ledger / NAV settlement | ledger.ts#postLedgerEntry:141; scoring.ts#scoreFarmRun:968 |
| Exact source symbols | source-verified |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PASS | See trace above |

## Findings raised at this stage

None.

## Scope note

Lawyer specialist and the consultation → contract-review → sale-gate → ledger path; the full contract/legal code and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. LAW-06 residual un-gated outlets and silent forfeiture on cancellation remain open. Post-remediation context: LAW-05 — `consultation.ts#contractReviewBlock` is consumed at `markets.ts` and `market-channels.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/consultation.ts#contractReviewBlock`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
