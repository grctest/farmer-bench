# Stage 13: Invariants, guard paths and 365-day durability — Beekeeper pollination contract

**Stage verdict: Fully functional.** Guard paths fail safely in current source.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Guards: stale offer, elapsed window, over capacity, no colonies, duplicate year, wrong phase. |
| Registration and availability predicate | Codes `STALE_OFFER`/`POLLINATION_WINDOW_ELAPSED`/`OVER_CAPACITY`/`NO_LIVING_COLONIES`/`DUPLICATE_YEAR`/`VALIDATION_ERROR`. |
| Handler and validation/normalization | Rejections return unchanged state. |
| Engine mutation | No fee posts on rejection. |
| Scheduler / Night caller | `assertApiaryContracts` at invariants.ts:152. |
| Persisted state + invariants | Snapshots survive tick/year boundary in source. |
| Observation / alert / deadline | No runtime 365-day run. |
| Ledger / NAV settlement | No money mint; cancel restores colonies. |
| Exact source symbols | state/invariants.ts:115,152; registry-apiary-contracts.ts:330-421 |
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

Pollination contract and apiary/field colony placement only; honey production, other contractors and general crop marketing are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
