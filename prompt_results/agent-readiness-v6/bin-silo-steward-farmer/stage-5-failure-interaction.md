# Stage 5 — Failure interaction (bin-and-silo steward farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`inspect_infrastructure_asset`, `repair_infrastructure_asset`: failed bin/silo flags, Night spoilage multiplier, shrink postings, sale-side effects, restoration without duplicate repair charges.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `inspect_infrastructure_asset:190`, `repair_infrastructure_asset:230` registered once. | source-verified |
| Reachable | Failure alerts name the repair tool (`infrastructure-assets.ts:1725,1742`). | source-verified |
| Executed | Inspect reads condition; repair restores it and posts once (`:715`). | source-verified |
| Effective | `failedStorageSpoilageFactor:948` feeds Night shrink (`market-system.ts:411-435`, `drying.ts:374`) — M-42-2 fixed. | source-verified |
| Observable/recoverable | `get_bin_safety_status` and alerts disclose failed structures. | source-verified |
| Settled/durable | Repair markers persist; `assertInfrastructureState:1543`, `assertBinEntryState:361`. | source-verified |
| Repeatable/economical | Repeated repair does not double-charge; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`.
- **Registration/availability:** `registry/infrastructure.ts:190,230`; `TOOL_REGISTRY:579`.
- **Handler:** infrastructure inspect/repair handlers.
- **Engine mutation:** `infrastructure-assets.ts#failedStorageSpoilageFactor:948`, `#failedInfrastructureKinds:972`, repair at `:715`.
- **Scheduler/Night caller:** `market-system.ts:411-435` prices heating/shrink; `drying.ts#grainNightShrinkLoss:374`.
- **Persisted state/invariants:** asset condition/failures; `assertInfrastructureState:1543`.
- **Observation/alert:** `infrastructure-assets.ts:1725,1742`; `observe.ts:2702`.
- **Ledger/NAV:** repair cost posts once; shrink posts via `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/tools/registry/infrastructure.ts:190,230`; `src/farmbench/engine/infrastructure-assets.ts:715,948,972,1543`; `src/farmbench/engine/market-system.ts:411`.

## Positive path
Fail a bin, inspect, repair; assert Night shrink multiplier applies then is restored with one repair charge.

## Negative / guard path
Repair twice; assert no duplicate charge. M-42-2 re-verified fixed (heating now priced into shrink).

## Findings raised in this stage
None (M-42-2 fixed).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
