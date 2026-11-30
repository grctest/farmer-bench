# Stage 6: Pricing and reputation — Field verification inspector

**Stage verdict: Fully functional.** Pricing is honest and gated.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `verify_ecosystem_credits` / clean credit readout. |
| Registration and availability predicate | `cleanAuditCreditCents` is exactly 5,000c. |
| Handler and validation/normalization | Not caller-adjustable; ISSUE pays 0. |
| Engine mutation | Standing/reputation cannot override a failed check. |
| Scheduler / Night caller | Credit evaluated from persisted outcomes. |
| Persisted state + invariants | Credit state persisted. |
| Observation / alert / deadline | Result shows credit and gates. |
| Ledger / NAV settlement | Credit posts once at its trigger. |
| Exact source symbols | verification.ts#cleanAuditCreditCents:851; #CLEAN_AUDIT_CREDIT_CENTS |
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
