# Stage 12: Profit and repeatability — Insurance adjuster (claim relationship)

**Stage verdict: Not verifiable.** Code supports repeat; premium-vs-indemnity value unproven.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Second-year renewal before coverage; denied-and-appealed claim. |
| Registration and availability predicate | Renewal required each year. |
| Handler and validation/normalization | Appeal re-derived from filed evidence. |
| Engine mutation | Indemnity re-derived from current loss/policy. |
| Scheduler / Night caller | Night continues across boundary. |
| Persisted state + invariants | Claim/policy state retained; invariants hold. |
| Observation / alert / deadline | No runtime season replay. |
| Ledger / NAV settlement | Premium/indemnity post each year. |
| Exact source symbols | insurance.ts:853,930; insurance-night.ts:120 |
| Evidence class | source-derived |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PARTIAL | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | NOT VERIFIED | See trace above |

## Findings raised at this stage

Runtime not re-probed.

## Scope note

Adjuster relationship and claim systems; the full crop-insurance program, premium subsidies and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No named adjuster, dual late-notice codes, appeal deadline anchored on the denial day. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
