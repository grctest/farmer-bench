# Stage 4: Worst time to engage and lag/window consequences — Insurance adjuster (claim relationship)

**Stage verdict: Partially functional.** Gates are live; two label/anchor drifts remain.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Late/blocked/valid claim paths. |
| Registration and availability predicate | Codes `CLAIM_LATE`, `INSURANCE_CLAIM_BLOCKED`, `INSURANCE_CLAIM_FILED`. |
| Handler and validation/normalization | Late notice cannot be backdated (`reportedDay` bounded by clock). |
| Engine mutation | 7-day hold and 60-day appeal enforced at phase boundaries. |
| Scheduler / Night caller | Night settlement applies hold/appeal. |
| Persisted state + invariants | Claim state persisted. |
| Observation / alert / deadline | Notice code drifts from tool code (M-1). |
| Ledger / NAV settlement | No indemnity on blocked/late claim. |
| Exact source symbols | insurance.ts:425-434; insurance-engine.ts:407,419; tool-codes.ts:203,287 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PARTIAL | See trace above |
| Observable and recoverable | PARTIAL | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

M-1; M-2.

## Scope note

Adjuster relationship and claim systems; the full crop-insurance program, premium subsidies and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No named adjuster, dual late-notice codes, appeal deadline anchored on the denial day. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
