# Stage 7: Service quality and gates — Field verification inspector

**Stage verdict: Fully functional.** Every check kind turns on real records.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | All eight check kinds. |
| Registration and availability predicate | COMBINE_BOUNDS/SPRAYER_BOUNDS, planter depth and skill in bounds. |
| Handler and validation/normalization | Each kind has a live comparison path (`verification.ts:253-560`). |
| Engine mutation | `verify_ecosystem_credits` requires agent-filed operations-log evidence (`:737-748`). |
| Scheduler / Night caller | No Night dependence. |
| Persisted state + invariants | Effect/evidence persisted. |
| Observation / alert / deadline | Status discloses evidence requirement. |
| Ledger / NAV settlement | No premium/credit without evidence. |
| Exact source symbols | verification.ts:253-560,737-748; precision-agronomy bounds |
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

L-2 (docs).

## Scope note

Inspector and check systems; full machinery calibration, precision-agronomy math and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. `verify_field` bypasses capacity with a `STANDALONE-AUDIT` work order; docs undercount check kinds. Post-remediation context: H-1 — `verification.ts#verificationFieldsFor` computes `openIssue` over the crop year and clears on later `reworkComplete`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/verification.ts#verificationFieldsFor`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
