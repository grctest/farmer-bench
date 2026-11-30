# Stage 9: Interaction with fields, herds, machines and staff — Insurance adjuster (claim relationship)

**Stage verdict: Fully functional.** No hidden cross-domain dependency.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Claim touches policy/crop-loss/ledger only. |
| Registration and availability predicate | No work-order/machine/labour prerequisite. |
| Handler and validation/normalization | Recording a loss does not mutate field inventory. |
| Engine mutation | Every sale outlet sees same claim/lien-free status. |
| Scheduler / Night caller | Night settlement is finance-only. |
| Persisted state + invariants | Policy/claim/ledger state. |
| Observation / alert / deadline | Claim status observable. |
| Ledger / NAV settlement | Indemnity/premium are ledger effects. |
| Exact source symbols | insurance-night.ts:120-324; insurance-engine.ts:668 |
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
