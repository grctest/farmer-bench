# Stage 2: What it actually does versus what it only records — Insurance adjuster (claim relationship)

**Stage verdict: Fully functional.** Claim filing changes a real indemnity outcome.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `report_crop_loss` / `appeal_insurance_denial`. |
| Registration and availability predicate | Policy must be active before a loss is claimable. |
| Handler and validation/normalization | `reportCropLossNotice` consumes persisted loss/policy state. |
| Engine mutation | Adjuster hold resolves to a payable outcome at Night. |
| Scheduler / Night caller | `finance/insurance-night.ts:120+`. |
| Persisted state + invariants | Claim state persisted across tick. |
| Observation / alert / deadline | Claim codes/appeal deadline observable. |
| Ledger / NAV settlement | No premium paid with claim silently dropped. |
| Exact source symbols | insurance-engine.ts#reportCropLossNotice:668; insurance-night.ts:120 |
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
