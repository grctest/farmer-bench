# Stage 6: Pricing and reputation — Insurance adjuster (claim relationship)

**Stage verdict: Fully functional.** Pricing is state-derived and honest.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `enroll_insurance` / claim tools. |
| Registration and availability predicate | Premium/indemnity computed from policy terms and observed loss. |
| Handler and validation/normalization | No caller-supplied money; integer cents; no indemnity > covered loss. |
| Engine mutation | Standing band cannot override indemnity. |
| Scheduler / Night caller | Night settlement computes indemnity. |
| Persisted state + invariants | Policy/ledger state persisted. |
| Observation / alert / deadline | Status publishes amounts/stades. |
| Ledger / NAV settlement | Premium/indemnity post once. |
| Exact source symbols | insurance-night.ts:233-324; insurance-engine.ts#indemnityCents |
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

Adjuster relationship and claim systems; the full crop-insurance program, premium subsidies and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No named adjuster, dual late-notice codes, appeal deadline anchored on the denial day. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
