# Stage 5 — Operation and capacity (fill, hold, draw)

**Verdict: Fully functional**

## Claim under test

Loading, curing, holding and drawing roots conserve cwt across 365 days; `rootQuantityCwt`/`rootOccupancyCwt` change by integer amounts; overfill is refused with a specific code; 1–12 %/30 d loss removes real cwt at Night; a rejected operation rolls back without partial credit.

## Complete trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `store_root_crop` (fill), `manage_storage` with action `move` (internal move/draw), `sell_spot` (outbound draw) are provider-visible and phase-gated `M/A/E`. | source-verified |
| Reachable | Fill reads the persisted lot, profile and structure; capacity is read from `activeStructure.capacity` and occupancy from `rootOccupancyCwt`. Move path calls `rootMoveResult` for weight-unit lots and `storageCapacityAvailable` for the destination (`storage.ts#moveStorageLot:1868–1903`, `#rootMoveResult:747–800`). | source-verified |
| Executed | `rootQuantityCwt` converts lot weight to cwt; overfill returns `CAPACITY_EXCEEDED` with `occupiedCwt`/`quantityCwt`/`capacityCwt`/`storageOverflowBu` and no mutation (`storage.ts:3031–3048`). | source-verified |
| Executed (Night loss) | `advanceStoredCropQuality` multiplies quantity by `keep = (1 − targetLoss)/(1 − previousLoss)` and rounds to an integer lot quantity; `targetLoss` is bounded to ≤0.95, so cwt genuinely leave inventory rather than the label only (`crop-quality.ts:1518–1545, 1613–1627`). | source-verified |
| Executed (settlement draw) | `consumeInventoryQuantity` caps a sale/draw at the persisted lot quantity, pro-rates `valueCents` and `weanedPremiumCents`, and throws on unknown lots or overdraw; sales funnel through `sellSpotLot` → this helper. | source-verified |
| Effective | `assertStorageAssignments` recomputes occupancy from persisted lots and refuses `occupied > capacity`; a lot's unit must equal its structure's `capacityUnit`. | source-verified |
| Executed (labour) | Build charges 4 owner hours once (`ROOT_STORE_BUILD_OWNER_HOURS`); `store_root_crop` itself is synchronous and does not create a loading work order. `storageCapacityWorkOrderBlock` is used by the estimate/move paths, not the root fill. Loading labour is a build-time input here, consistent with the prompt's scope guardrail. | source-verified |
| Observable/recoverable | `CAPACITY_EXCEEDED` names `enablingTool: build_root_storage`; a rejected fill leaves state unchanged because the handler returns the original `state`. | source-verified |

## Evidence matrix

| Symbol | Role | Class |
|---|---|---|
| `store_root_crop` | cwt fill with capacity gate | source-verified |
| `rootMoveResult`, `moveStorageLot` | weight-unit move/draw | source-verified |
| `consumeInventoryQuantity` | capped settlement draw | source-verified |
| `advanceStoredCropQuality` | Night cwt shrink | source-verified |
| `assertStorageAssignments` | occupancy invariant | source-verified |

## Gaps

None material. Idempotency of a draw is enforced by quantity capping plus the dispatcher's invariant check; a second draw of a consumed lot fails with a specific error rather than crediting twice.

Back to the [pack index](README.md).
