# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Sugar beets clamp for 10-30 days with frost protection, not in a grain bin. `sugarBeetStorability`/
`rootHoldingDays` must define a real clamp clock, `advanceStoredCropQuality` must degrade sugar and raise
tare over the window, and warm/wet or frozen clamps must rot faster than the protected path. Grain-bin
mixing/heating helpers apply only where genuine, and spoilage must flow into the sale price so a badly
clamped lot earns visibly less through the value factor.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Clamp storage tool | `src/farmbench/tools/registry/storage.ts#store_root_crop` (root unit + quality required; clamp condition/hold; ventilation) | source-verified |
| Clamp structure build | `src/farmbench/tools/registry/operations.ts#build_root_storage` | source-verified |
| Storability record | `src/farmbench/engine/crop-quality.ts#sugarBeetStorability` (0.55-0.95) | source-verified |
| Clamp holding window | `crop-quality.ts#rootHoldingDays('sugar_beet')` = 20 d (SGB-05/SGB-07) | source-verified |
| Nightly sugar/tare decay | `advanceStoredCropQuality` (sucrose decay, tare rise, `storageLossPct`, regrade in place) | source-verified |
| Condition multipliers | `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (`protected 1`, `warm 1.8`, `wet 2.4`, `frozen 3`) consumed by `advanceStoredCropQuality` | source-verified |
| Frost exposure | `applyRootFrostExposure`, `rootFrostExposureLossPct` (0.5%/degree, cap 5%) called from `src/farmbench/engine/agronomy.ts` at Night | source-verified |
| Paid protection | `storage.ts#protectClampPaid` (1,200 cents, idempotent); default clamp condition is `protected` | source-verified (SGB-04) |
| Grain paths excluded | `src/farmbench/engine/market-system.ts` skips root weight units from grain shrink/heat | source-verified |
| Spoilage to price | `market-sale-paths.ts#settledLotPriceCents`; stored sugar/tare/grade on the lot | source-verified |

## End-to-end trace

- **Public tool/action:** `store_root_crop`, `manage_storage` (`protect_clamp`, `aerate`, ...), `get_storage_status`, `build_root_storage`.
- **Schema/registration/availability:** `storageToolEntries`, `operationsToolEntries`.
- **Handler:** `store_root_crop` stamps structure, clamp regime and readings; `protectClampPaid` posts 1,200 cents.
- **Engine mutation:** lot `storageQuality` (storability, sugar, tare, loss, clamp condition), value.
- **Scheduler/Night caller:** agronomy Night -> `advanceStoredCropQuality`, `applyRootFrostExposure`.
- **Persisted state/invariants:** lot storage quality; invariants for clamp fields.
- **Observation/alert:** holding window, frost exposure notice with re-clamp/sell advice.
- **Ledger/NAV settlement:** Night storage debits; sale reads the aged lot.

## Discrepancies

- **SGB-04 (Low):** clamp defaults to protected at no cost, weakening the paid protection and frost gate.
- **SGB-02 (High):** a zoned lot cannot enter clamp storage at all.
- **SGB-01 (High):** improved sugar content raises book value but is capped at sale.
- Grain-bin mixing/heating correctly do not apply to root lots.
