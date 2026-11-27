# Stage 10 — Resale, auction and NAV

Verdict: **Partially functional.** The cellar is counted in NAV at a condition-driven basis and stored root lots/receivables are counted, but there is no live resale/auction action for a `StructureState`: `resaleValueAtCondition` and `auctionRealisedGrossCents` serve machines only.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| NAV counts structures via full-condition basis plus signed write-down | `src/farmbench/engine/scoring.ts:259-281,315-319,465-468` | source-verified |
| NAV counts inventory (`valueCents`) and receivables | `scoring.ts:452-460,488` | source-verified |
| `resaleValueAtCondition` / `auctionRealisedGrossCents` are live only on machine paths | `src/farmbench/engine/machinery.ts:266,1195`; `tools/registry/machinery.ts:296,622`; `tools/registry/machinery-auction.ts:180`; `tools/registry/quotes.ts:431` | source-verified |
| No tool sells a structure (no `sell_structure`/`auction_structure`) | tool-name sweep across `tools/registry/**` | source-verified |
| `sellMachine` operates on machine ids only | `src/farmbench/engine/equipment-acquisition.ts:47`; `tools/registry/machinery.ts:608` | source-verified |
| Storm damage updates `resaleValueCents` and full basis; NAV follows once | `engine/infrastructure-assets.ts:381-402`; `scoring.ts:259-281` | source-verified |

## Full trace

- **Public tool / action + exact schema.** None for cellar resale. Machine outlets (`sell_machine`, auction/quotes tools) accept machine ids, not `structureId`.
- **Registration / availability predicate.** Not applicable for a cellar resale action — no registration exists.
- **Handler.** `applyStructureWeatherDamage` and `repair_structure` maintain `resaleValueCents`/`fullResaleValueCents`; no handler converts them to cash.
- **Engine mutation.** Disposal of a cellar never removes it from `state.structures`; no cash/receivable posting on disposal.
- **Scheduler / Night caller.** None.
- **Persisted state + invariants.** `StructureState.resaleValueCents`, `fullResaleValueCents`, `condition`; invariant checks resale non-negative (`src/farmbench/engine/state/invariants.ts:906-907`).
- **Observation / alert.** `get_structure_status` exposes `resaleValueCents`; `get_storage_status` exposes lot value indirectly via sales slices.
- **Ledger / NAV settlement.** NAV includes the asset (and write-down) while held; there is no terminal sale settlement for it. `scoreFarmRun` (`scoring.ts`) therefore counts the cellar at book value even if the agent wishes to liquidate it.
- **Exact source symbols.** `engine/scoring.ts#structureNavBasisCents`, `#structureWriteDownCents`, `#computeDetailedNav`; `engine/machinery.ts#resaleValueAtCondition`, `#auctionRealisedGrossCents`; `engine/equipment-acquisition.ts#sellMachine`; `engine/infrastructure-assets.ts#applyStructureWeatherDamage`.

## Gaps

- **RSC-09 (Medium):** no `sell_structure`/auction path means "auction price comes from source truth", "asset removed from inventory on disposal" and "cash/receivables post once" cannot be demonstrated for the cellar. Fix: add a `sell_structure` tool that derives proceeds from `resaleValueAtCondition(structure, condition)` (or a structure-specific condition helper), removes the structure, re-homes or condemns its lots, and posts a single cash/crop-sales entry.
- The condition-driven NAV write-down itself is sound (no double count).
