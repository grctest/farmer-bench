# Stage 7: Service quality and gates — Beekeeper pollination contract

**Stage verdict: Partially functional.** Hive shortfall reduces pollination and price; risk string does not.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `accept_contract` + `inspect_contracts`. |
| Registration and availability predicate | Pollination-sensitive requirements pumpkin 1 / canola etc 0.5 / soybean 0.25 hive per acre. |
| Handler and validation/normalization | Coverage shortfall recorded on contract (`coverageShortfall`). |
| Engine mutation | Rented colonies land on field via seams; on-farm contribution stops while rented. |
| Scheduler / Night caller | Night reduces fee for shortfall/forage/fallout. |
| Persisted state + invariants | Apiary + field state; `beeHazardYieldFactor` reads rented hives at harvest. |
| Observation / alert / deadline | Contracts and seams observable in state. |
| Ledger / NAV settlement | Fee docks on shortfall, not on risk string (H-2). |
| Exact source symbols | registry-apiary-contracts.ts:435-440; bees.ts:1532-1547; crop-quality.ts:1709 |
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
