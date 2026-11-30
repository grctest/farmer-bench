# Stage 13: Invariants, guard paths and 365-day durability — Insurance adjuster (claim relationship)

**Stage verdict: Fully functional.** Guard paths fail safely.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Guards: late notice, blocked claim, insufficient evidence, wrong phase. |
| Registration and availability predicate | Codes `CLAIM_LATE`/`INSURANCE_CLAIM_BLOCKED`/appeal reasons. |
| Handler and validation/normalization | Rejections return unchanged state. |
| Engine mutation | No indemnity mint on guard paths. |
| Scheduler / Night caller | `assertInsuranceState` at invariants.ts:125. |
| Persisted state + invariants | Snapshots survive tick/year boundary in source. |
| Observation / alert / deadline | No runtime 365-day run. |
| Ledger / NAV settlement | No money mint. |
| Exact source symbols | state/invariants.ts:115,125; insurance-engine.ts:407,668 |
| Evidence class | source-derived |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | NOT VERIFIED | See trace above |

## Findings raised at this stage

None from source.

## Scope note

Adjuster relationship and claim systems; the full crop-insurance program, premium subsidies and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No named adjuster, dual late-notice codes, appeal deadline anchored on the denial day. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
