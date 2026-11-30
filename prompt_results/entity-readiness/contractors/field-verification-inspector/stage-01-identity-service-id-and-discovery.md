# Stage 1: Identity, service ID and discovery — Field verification inspector

**Stage verdict: Partially functional.** All eight kinds are discoverable in the schema; docs undercount them.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `verify_field`, `verify_ecosystem_credits`; check kind enum admits eight strings. |
| Registration and availability predicate | Both provider-visible once; phase M/A/E. |
| Handler and validation/normalization | Handlers validate check kind against closed enum. |
| Engine mutation | `evaluateVerificationCheck` computes PASS/ISSUE from effect data. |
| Scheduler / Night caller | `verify_field` drives work orders inline at `scheduler.ts:773-798`. |
| Persisted state + invariants | Verification records; `assertVerificationState:147`. |
| Observation / alert / deadline | Status/alerts show outcomes, rework hours and evidence. |
| Ledger / NAV settlement | 5,000c credit posts only when all gates clean. |
| Exact source symbols | scheduler.ts:558-798; foundation-seams.ts#VERIFY_CHECK_KINDS:60 |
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

M-1; L-2.

## Scope note

Inspector and check systems; full machinery calibration, precision-agronomy math and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. `verify_field` bypasses capacity with a `STANDALONE-AUDIT` work order; docs undercount check kinds. Post-remediation context: H-1 — `verification.ts#verificationFieldsFor` computes `openIssue` over the crop year and clears on later `reworkComplete`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/verification.ts#verificationFieldsFor`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
