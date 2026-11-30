# Stage 12: Profit and repeatability — Lawyer (paid specialist)

**Stage verdict: Not verifiable.** Code supports repeat; season value unproven.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Second contract consult with new terms/fresh lag. |
| Registration and availability predicate | Per-specialist cap 6 leaves year-2 headroom. |
| Handler and validation/normalization | New id and fresh 6-day arrival. |
| Engine mutation | Verdict re-derived from current state. |
| Scheduler / Night caller | Night caller continues across boundary. |
| Persisted state + invariants | Records retained; invariants hold. |
| Observation / alert / deadline | No runtime season replay. |
| Ledger / NAV settlement | Each engagement posts its own fee. |
| Exact source symbols | consultation.ts:96; #advanceConsultationNight |
| Evidence class | source-derived |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PARTIAL | See trace above |
| Observable and recoverable | PARTIAL | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | NOT VERIFIED | See trace above |

## Findings raised at this stage

Runtime not re-probed.

## Scope note

Lawyer specialist and the consultation → contract-review → sale-gate → ledger path; the full contract/legal code and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. LAW-06 residual un-gated outlets and silent forfeiture on cancellation remain open. Post-remediation context: LAW-05 — `consultation.ts#contractReviewBlock` is consumed at `markets.ts` and `market-channels.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/consultation.ts#contractReviewBlock`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
