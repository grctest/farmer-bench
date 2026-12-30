# 5. Operation and capacity

## Verdict: Partially functional

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Weight conserved on fill/draw | PASS | `store_root_crop` assigns `storageStructureId` without changing `quantity`; `rootOccupancyCwt` excludes the in-flight lot to avoid double count; invariant `assertStorageAssignments` checks assignment + capacity. `t`→cwt is fractional (**RC-10**). |
| Overfill refused with specific code | PASS | `CAPACITY_EXCEEDED` (`storage.ts:3290`) with shortfall + `storageOverflowBu`; `move` returns `UNSAFE_STORAGE`. |
| 1–12 %/30 d loss removes real cwt at Night | PASS | `advanceStoredCropQuality` sets `quantity: Math.round(lot.quantity * keep)` and `valueCents * keep * qualityKeep`; removes lots at 0 quantity. |
| Work-order binding for loading labour | FAIL | `store_root_crop` has no work order, no owner hours, no labour charge. **RC-08** |
| Idempotency of a draw | PARTIAL | No dedicated draw tool; a draw is a `sell_spot`/`sell_direct` partial sale. `sellSpotLot` rejects oversell and re-reads the lot; a repeated full sale fails (`RangeError`/insufficient inventory). No explicit idempotency key on a root draw. |
| Rejected operation rolls back | PASS | All validations return the pre-mutation `state`; ledger/cash only posted after gates. `assertStateInvariants` runs post-invoke in `runner/dispatcher.ts:1660`. |
| Multi-lot occupancy capacity read | PASS | Capacity check uses `rootOccupancyCwt(state.inventory, structureId, lot.id)`; `freeCwt` published in observation. |

## Complete trace

- Public tools: `store_root_crop`; `manage_storage action=move`; `sell_spot` / `sell_direct`; `get_storage_status`.
- Handler → engine: `storage.ts#store_root_crop`; `storage.ts#moveStorageLot` → `rootMoveResult` (`:755`); `market-sale-paths.ts#settledLotPriceCents` for draw pricing.
- Night: `crop-quality.ts#advanceStoredCropQuality` (loss on cwt), `tick.ts#runTick`.
- Persisted: `InventoryLotState.quantity`/`valueCents`/`storageStructureId`/`storageQuality`; `StructureState`.
- Invariants: `invariants.ts#assertStorageAssignments` (per-structure occupied ≤ capacity).
- Ledger: only the build posts (via `fundRootStore`); sale posts cash/receivable via `sellSpotLot`.

## Findings

- **RC-08** (Medium) — no loading/draw work order or labour.
- **RC-10** (Low) — fractional cwt occupancy.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: conservation and capacity gates live; loading labour gap
