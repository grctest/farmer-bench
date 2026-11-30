# Stage 3: Best time to engage — Field verification inspector

**Stage verdict: Fully functional.** Gates are visible and enforced in source.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `verify_field` after the work it inspects. |
| Registration and availability predicate | VERIFY_MIN_CONDITION=50, DIG_MIN_SKILL=0.5, BIN_PROBE_MOISTURE_LIMIT_PCT=15 published. |
| Handler and validation/normalization | Checks below minimum report ISSUE, not silent pass. |
| Engine mutation | Agent can see gates in tool description and docs. |
| Scheduler / Night caller | No Night dependence for a check. |
| Persisted state + invariants | Effect/outcome persisted. |
| Observation / alert / deadline | Rejection reasons specific (bad condition/low skill/high moisture). |
| Ledger / NAV settlement | No credit on a failed check. |
| Exact source symbols | verification.ts:89,91,109,278,322,432 |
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

Inspector and check systems; full machinery calibration, precision-agronomy math and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. `verify_field` bypasses capacity with a `STANDALONE-AUDIT` work order; docs undercount check kinds. Post-remediation context: H-1 — `verification.ts#verificationFieldsFor` computes `openIssue` over the crop year and clears on later `reworkComplete`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/verification.ts#verificationFieldsFor`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
