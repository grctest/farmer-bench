# Stage 4: Worst time to engage and lag/window consequences — Beekeeper pollination contract

**Stage verdict: Partially functional.** Risk strings distinguish basis but do not change price.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `accept_contract` late/early paths. |
| Registration and availability predicate | endDay closes the opportunity; phase boundary enforced. |
| Handler and validation/normalization | Late accept returns `POLLINATION_WINDOW_ELAPSED`; stale offer returns `STALE_OFFER`. |
| Engine mutation | No backdating; accept must precede startDay. |
| Scheduler / Night caller | Delivery basis distinguishes flowering overlap from calendar fallback. |
| Persisted state + invariants | State-guarded rejection leaves contracts intact. |
| Observation / alert / deadline | Rejection codes explicit; risk strings published on offers. |
| Ledger / NAV settlement | No fee on rejected acceptance. |
| Exact source symbols | registry-apiary-contracts.ts:330-383; bees.ts:1559-1599 |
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

H-2.

## Scope note

Pollination contract and apiary/field colony placement only; honey production, other contractors and general crop marketing are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
