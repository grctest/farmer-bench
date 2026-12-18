# Stage 2 — Purchase and inventory (`seed-*` / variety ids)

Persona: seed `1`, `realism_v1`, canonical opening `standard`, 365-day horizon.
Evidence class: **source-verified**; runtime not re-probed.

**Stage result: Fully functional.** `order_input` debits cash once at order time,
enforces supplier lead and integer quantity, mints a named seed lot and delivers
integer units on the next-morning tick; every rejection returns the input state
unchanged. (Source-only: no dispatcher probe.)

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Single `order_input` entry (`inputs`, `M/A/E`); schema admits `product`, `quantity`/`qty`, `variety`, `supplier`, `deliveryDay`, `savedSeed`, `germinationPct`, `refugeAcres`, `seedLotId` aliases. |
| Reachable | Pass | No prerequisite domain; requires cash ≥ catalog-derived cost; supplier must offer the category. |
| Executed | Pass | Handler → `placeInputOrder` → `postLedgerEntry`; idempotency at delivery via unique `inventoryLotId` and a duplicate-lot throw. |
| Effective | Pass | Inventory lot is minted on delivery with catalog-derived price, units and seed identity. |
| Observable/recoverable | Pass | `dueDay`/`etaTick` in result; `get_input_market` publishes in-transit prepaid cash and shortage alerts; `cancel_input_order` refunds less the seed deposit. |
| Settled/durable | Pass | One balanced posting at order, one at receipt; cash reconciled to ledger by `assertLedger`. |
| Repeatable/economical | Pass (support) | Second order gets a new `PO-…` id and `L-PO-…` lot; economics not proven (Stage 8). |

## Complete trace

| Lane | Source-verified detail | Evidence class |
|---|---|---|
| Public tool/action + schema | `inputs.ts#inputsToolEntries` `order_input`: `inputActionSchema('order_input')` from `registry/schema-extras.ts#schemaWithExtraArgs` over `fallbackArgKeysFor` (closed, `additionalProperties: false`); recorded key set includes `product`, `item`, `quantity`, `qty`, `variety`, `variety_id`, `savedSeed`, `seed_lot_id`, `supplier`, `deliveryDay`, `refugeAcres`, `totalAcres`, `germinationPct`, `vigor`, `purity`, `storageCondition`, `traitLicensed`, `germTested`, `harvestYear`. | source-verified |
| Registration + availability | `registry.ts#TOOL_REGISTRY` spreads `inputsToolEntries` once; `registry.ts#availableToolsForState` applies phase/domain gates; `isAgentAdmitted` hides placeholders. | source-verified |
| Handler | `inputs.ts` lines 165–495: resolves product/supplier from `context.catalog`; validates variety crop identity (`seedCropId` vs `catalogVariety.crop_id`/`engineVariety.cropId`, with `corn_early`→`corn` exception); `varietyOrderAvailability` for early/late orders; encodes `productId::varietyId` and applies `varietySeedCostCentsPerAcre` premium via `applyPremiumMultiplier`; no caller price key is read. | source-verified |
| Engine mutation | `input-market.ts#placeInputOrder`: positive safe-integer quantity, supplier category check, refuge gate, stock cap/supplier standing/shocks/rationing, catalog unit price, bulk discount, saved-seed 0.3 share, `SEED_ORDER_DEPOSIT_PCT` = 0.1 for cancellation, lead day from `supplier.delivery` (`next_morning` = 1), forward `deliveryDay` validation; `mintOrderedSeedLot` writes germination/vigor/purity/storage/certification/trait licence. | source-verified |
| Scheduler/Night caller | `engine/market-system.ts#createMarketSystem` calls `deliverDueInputOrders(next)` on the morning tick (`input-market.ts` line 987); `input-market.ts#deliverDueInputOrders` filters `kind === 'input_delivery'` due on or before today, posts inventory/prepaid and removes the scheduled row. | source-verified |
| Persisted state + invariants | Scheduled row `PO-…` with `productId`, `quantity`, `unit`, `inventoryLotId`, `seedLot`, `specialtyIdentity`; delivered `InventoryLotState`; `assertStateInvariants#assertUniqueIds` rejects duplicate lot ids; `deliverDueInputOrders` throws if a lot id already exists, so delivery cannot double-mint. | source-verified |
| Observation/alert | `input-market.ts#inputMarketObservation` → `tools/registry/market-input-read.ts#inputMarketExtras` → `markets.ts#get_input_market`; `observe.ts#buildObservation` publishes `pendingInputs` for prepaid-but-undelivered orders. | source-verified |
| Ledger/NAV settlement | Order: debit `prepaid_expenses`, credit `cash`; receipt: debit `inventory`, credit `prepaid_expenses`; later input use debits `seed` and credits `inventory`; `scoring.ts#computeNav` counts `inventory`, `prepaidExpenses`. | source-verified |

## Evidence matrix

| Claim | Exact source symbol / file | Evidence class | Verdict |
|---|---|---|---|
| Purchase posts cash exactly once | `input-market.ts#placeInputOrder` (single `postLedgerEntry` at lines 921–933) | source-verified | Pass |
| Integer units enforced at order | `placeInputOrder` `Number.isSafeInteger(quantity) && quantity > 0`; `inputs.ts#numberArg` | source-verified | Pass |
| Supplier lead time applied | `placeInputOrder` `leadDays` (1/7/3) and forward-day path | source-verified | Pass |
| Named seed lot minted, certified/saved identity | `input-market.ts#mintOrderedSeedLot`, `#placeInputOrder` (`specialtyIdentity`) | source-verified | Pass |
| Delivery creates inventory on the morning tick | `market-system.ts` line 987; `input-market.ts#deliverDueInputOrders` | source-verified | Pass |
| Rejected purchase posts nothing | `placeInputOrder` returns `state` unchanged on every pre-ledger failure branch; `inputs.ts` returns `state` on `UNKNOWN_ID`/validation | source-verified | Pass |
| Variety order crop identity enforced | `inputs.ts` lines 215–231 | source-verified | Pass |

No findings against this stage.
