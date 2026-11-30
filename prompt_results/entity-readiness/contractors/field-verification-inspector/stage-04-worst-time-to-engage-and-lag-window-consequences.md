# Stage 4: Worst time to engage and lag/window consequences — Field verification inspector

**Stage verdict: Fully functional.** Gate consequences are real; capacity bypass is separate.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `verify_field` before work / on untrafficable ground / stale data. |
| Registration and availability predicate | Check kinds cannot be backdated to a passing state. |
| Handler and validation/normalization | `evaluateVerificationCheck` reads persisted effect data. |
| Engine mutation | Poor skill or wet grain yields ISSUE + rework hours. |
| Scheduler / Night caller | Work-order path is inline (M-1 affects capacity, not outcome). |
| Persisted state + invariants | Outcome persisted with rework requirement. |
| Observation / alert / deadline | ISSUE reasons actionable. |
| Ledger / NAV settlement | No clean credit on ISSUE. |
| Exact source symbols | verification.ts:253-560; scheduler.ts:773-798 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PARTIAL | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

M-1.

## Scope note

Inspector and check systems; full machinery calibration, precision-agronomy math and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. `verify_field` bypasses capacity with a `STANDALONE-AUDIT` work order; docs undercount check kinds. Post-remediation context: H-1 — `verification.ts#verificationFieldsFor` computes `openIssue` over the crop year and clears on later `reworkComplete`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/verification.ts#verificationFieldsFor`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
