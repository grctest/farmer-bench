# Stage 6 — Sale

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `settledLotPriceCents` and `gradeDiscountFromPriceCents` apply grade/storage-adjusted price; freight and quantity shrink engine-derived; caller prices ignored. | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents / #gradeDiscountFromPriceCents; src/farmbench/engine/markets.ts#sellSpotLot | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `sell_spot` (and `sell_product` redirect with unit-aware hints).
- **Registration and availability predicate** — Evening phase, delivery requirement, lien and withdrawal gates apply.
- **Handler** — `sellSpotLot` consumes lot once and posts cash.
- **Engine mutation / Night caller** — Sale settles synchronously.
- **Persisted state and invariants** — Balanced posting; lot consumed once at commit.
- **Observation/alert** — Lien/withdrawal refusals specific with enabling tools.
- **Ledger/NAV settlement** — Cash/crop-sales posting once.
- **Exact source symbol / evidence class** — tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries, engine/markets.ts#sellSpotLot, engine/lender.ts#lienSaleGuard — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Historical stage analysis above is retained; no runtime probe was run.
