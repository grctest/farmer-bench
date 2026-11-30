# Stage 7: Service quality and gates — Insurance adjuster (claim relationship)

**Stage verdict: Partially functional.** Four outcomes and event ids are live; appeal deadline anchor is wrong.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `appeal_insurance_denial`; `claim_prevented_planting`. |
| Registration and availability predicate | Four outcomes: not_denied/late/insufficient_evidence/accepted. |
| Handler and validation/normalization | Evidence from filed claim documents changes outcome. |
| Engine mutation | Prevented-planting event ids flood/drought/frost/hail/cold_snap/winter_storm/heat_wave gated on state. |
| Scheduler / Night caller | Night appeal decision at phase boundary. |
| Persisted state + invariants | Appeal evidence state persisted. |
| Observation / alert / deadline | Outcome observable in result. |
| Ledger / NAV settlement | Accepted appeal posts indemnity once. |
| Exact source symbols | insurance-engine.ts#insuranceAppealDecision:407; insurance.ts#claim_prevented_planting:459 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PARTIAL | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

M-2.

## Scope note

Adjuster relationship and claim systems; the full crop-insurance program, premium subsidies and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No named adjuster, dual late-notice codes, appeal deadline anchored on the denial day. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
