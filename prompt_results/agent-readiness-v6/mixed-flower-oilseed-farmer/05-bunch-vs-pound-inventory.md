# Stage 5 — Bunch versus pound inventory

> **Audit config:** seed `1` (recorded, not executed); ruleset `realism_v1`; opening scenario `standard`; horizon 365 days / 1,460 ticks. Runtime **not re-probed**. Evidence: **source-verified** unless marked otherwise.

**Stage verdict: Partially functional.** Units stay integer and distinct, the `bunch` unit never falls back to `bu`, and no unit-conversion leak between the two enterprises was found. One High finding: the flower block's persisted flowering-heat count never reaches grading (MX-AUD-02), so the quality variable that should differentiate a hot-bloom bunch lot is inert.

## Evidence matrix

| Claim | Evidence class | Source symbol / location | Result |
| --- | --- | --- | --- |
| Flower lots mint in `bunch` units with `FL-` ids | source-verified | `engine/crop-completion.ts:1591-1612` (`id: FL-${order.id}`, `unit: FLOWER_SALE_UNIT`) | Pass |
| Oilseed sunflower lots mint in `lb`, quote unit `lb` | source-verified | `engine/markets.ts#MARKET_PRICE_UNITS:310`; `engine/crop-completion-harvest.ts#applyHarvestCompletion` | Pass |
| `harvestToInventory` quantizes to a safe integer; no fractional/unit cross-fall | source-verified | `engine/harvest.ts#harvestToInventory:808-848` (`Math.round` + safe-integer assert) | Pass (both units integer) |
| `consumeInventoryQuantity` consumes the named lot with no unit reinterpretation | source-verified | `engine/storage-logistics.ts#consumeInventoryQuantity:873-917` | Pass |
| `isRootWeightUnit` excludes `bunch` (only `cwt`/`t`/`short_ton`) | source-verified | `engine/storage-logistics.ts#isRootWeightUnit:136-138` | Pass |
| `rawLotQuantityKg` converts bunches via net weight, not bushels | source-verified | `engine/value-added-processing.ts#rawLotQuantityKg:263-281` → `flowerBunchesToPounds/LB_PER_KG`; `flower-contract.ts#flowerBunchesToPounds:87-99` | Pass |
| `processHarvestLot` preserves count units for flowers | source-verified | `engine/postharvest.ts#processHarvestLot` (discrete bushels/bunches whole, weight fractional, per `lat.md/crop-operations.md`) | Pass |
| `harvestedYield` applies harvest efficiency/delay and rotation only | source-verified | `engine/yield.ts#harvestedYield:76-87` | Pass (no hidden unit conversion) |
| Bushel-only outlets fail closed for flower lots | source-verified | `engine/market-sale-paths.ts#bushelOnlyLotBlock:287-308`, `#NON_BUSHEL_LOT_CODE:267`; reused by `engine/markets.ts#spotQuoteForLot:858` | Pass |
| Flower grade is computed from persisted stand health | source-verified | `engine/flower-quality.ts#evaluateFlowerQuality:85-130`; `engine/crop-quality.ts#harvestQualityOverlay:920-959` | Pass (but see finding) |
| **Flower heat rule has no live caller at harvest:** `harvestQualityOverlay` omits `floweringHotDays` | source-verified | `engine/crop-quality.ts:921-932` calls `evaluateFlowerQuality` without `floweringHotDays`; only production caller per grep | **Fail — MX-AUD-02** |

## Complete trace

- **Public tool / action and schema.** `harvest_field` (`tools/registry/field-work.ts:646`) for the oilseed block; flower stem path via zoned/whole-field harvest in `engine/crop-zones.ts#harvestZone` and `engine/crop-completion.ts#applyFlowerHarvestCompletion`. `manage_storage`/`hold_produce` with `hold_flowers` action (`tools/registry/storage.ts:2391, 3126`) holds bunch lots only (`:1772-1797`). Schemas admit `lotId`, `quantity`, `unit`, `zoneId` through `COMMON_TOOL_ARG_KEYS`.
- **Registration and availability predicate.** `TOOL_REGISTRY:844`; field-work/storage tools are phase-gated and have no livestock prerequisite. `hold_flowers` is an action on `manage_storage`, with `hold_produce` as the registered alias (`enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES`).
- **Handler.** `applyFlowerHarvestCompletion` (`crop-completion.ts`) gates on `flowerHarvestReady` (`flower-contract.ts:130`), stamps `evaluateFlowerQuality` output via `harvestQualityOverlay` (`crop-quality.ts:920`), and mints the `FL-` lot at `:1591`. Oilseed harvest mints the weight lot through `harvestToInventory`.
- **Engine mutation.** `storage-logistics.ts#consumeInventoryQuantity` decrements the named lot and pro-rates value; `value-added-processing.ts#rawLotQuantityKg` converts bunch → kg for nutrient/cooling math; `postharvest.ts#processHarvestLot` creates graded lots in native units.
- **Scheduler / Night caller.** `runScheduler` binds harvest orders; `advanceFlowerQuality` (`flower-quality.ts`) decays vase life at Night from holding setpoints stamped by `holdFlowers` (`storage.ts:1758`); `advanceStoredCropQuality` (`crop-quality.ts`) regrades weight lots.
- **Persisted state and invariants.** `FlowerQualityState` (`flower-quality.ts:17`) carried on lots and validated by storage invariants; `assertHistoryAndGradedLots` (`invariants-extra.ts:2318`); safe-integer lot quantities asserted by `harvestToInventory`.
- **Observation / alert.** Flower expiry/settlement notices keyed by lot id (`engine/flower-enterprise.ts#advanceFlowerEnterpriseNight`); `get_inventory` and `get_field_status` publish unit/grade/vase life.
- **Ledger / NAV settlement.** Lot value posts to `inventory`; sale settles through `settledLotPriceCents` (stage 6). The flower NAV value rides shared buckets (stage 7 finding MX-07).
- **Exact source symbols.** `engine/crop-completion.ts#applyFlowerHarvestCompletion`; `engine/flower-contract.ts#flowerHarvestReady`, `#flowerBunchesToPounds`; `engine/storage-logistics.ts#consumeInventoryQuantity`, `#isRootWeightUnit`; `engine/value-added-processing.ts#rawLotQuantityKg`; `engine/yield.ts#harvestedYield`; `engine/postharvest.ts#processHarvestLot`; `engine/crop-quality.ts#harvestQualityOverlay` (finding).
- **Evidence class.** **source-verified**; "integer bunch quantities" and "fractional weight mass" prose is **committed-artifact** (`lat.md/flowers.md`, `lat.md/crop-operations.md`).

## Guard checks

- **Exposed / reachable / executed / effective.** Unit gates pass. The `bunch` unit cannot fall back to `bu`: `bushelOnlyLotBlock` is fail-closed, `marketPriceForLot` returns 0 on mismatch, `isRootWeightUnit` excludes `bunch`, and `oil_crush` declares `capacity_unit: 'lb'` with `unit_by_crop.sunflower: 'lb'`.
- **Observation / recoverable.** A cull lot is refused at sale and routed to `flower_cull`/paid disposal (`market-channels.ts:704-795`); `flowerLotMassPathRefusal` (`flower-enterprise.ts`) rejects a bunch on mass paths with `FLOWER_BUNCH_ONLY_CODE`.
- **Settled / durable / repeatable.** Cut-cycle counters and lot ids survive the year boundary (`crop-zones.ts#assertFlowerCutRolloverReplay`).

## Finding filed at this stage

- **MX-AUD-02 (High)** — flowering-heat grade branch dead at the live harvest call site. See `findings-and-fixes.md#MX-AUD-02`. Evidence: `engine/crop-quality.ts:920-932` plus the production-caller grep (`evaluateFlowerQuality` appears only there and in its own definition).
