# Stage 3: Best time to engage — Insurance adjuster (claim relationship)

**Stage verdict: Fully functional.** The agent can see loss day and RMA deadline in source.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `report_crop_loss` inside 72 hours; enroll/renew before deadlines. |
| Registration and availability predicate | `CROP_CLAIM_NOTICE_DAYS=3`; sales close day 15, acreage day 137, premium day 200, Dec-10 cutoff. |
| Handler and validation/normalization | `claimNoticeMet` checks `reportedDay - lossDay <= 3`. |
| Engine mutation | Loss day and deadline visible in tool result. |
| Scheduler / Night caller | Hold counted by integer days through `runTick`. |
| Persisted state + invariants | Claim stamps persisted. |
| Observation / alert / deadline | Deadlines published by status/alerts. |
| Ledger / NAV settlement | No charge for filing a notice. |
| Exact source symbols | insurance-engine.ts:668-699; insurance.ts:301-434 |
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
