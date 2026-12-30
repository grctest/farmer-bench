# Stage 12 — Unsellable and failed output

## Scope

Downgraded/failed bunches: lower-grade sale, cull outlet, refused lot disposal, no cash mint, no double sale, stand failure, cut cycle exhaustion.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `sell_direct` (flower_cull), `settle_florist_demand` refusal, `manage_storage hold_flowers`, `terminate_crop` |
| Reachable | pass | cull channel accepts only `cull`; florist channel refuses cull and disposes via costed loss |
| Executed | pass | `disposeFlowerLot`, `disposeRefusedLotForForcedSale`, `refusedSaleDisposal` |
| Effective | pass | disposal costs 25c/bunch (`FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH`) and mints no revenue; a cull lot cannot be relabelled a; exhausted cut cycle rejected by `flowerHarvestReady` |
| Observable | pass | `UNACCEPTED_GRADE`, `QUALITY_REFUSED`, `COOLER_FULL`, `COOLING_REQUIRED` codes with enabling tools; expiry notices |
| Settled/durable | pass | lot removed on disposal, `losses`/`cash` posted once; `assertStateInvariants` validates remaining state |
| Repeatable | pass | second cut cycle remains possible after a failed/refused lot; failed stand can be terminated and replanted |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `sell_direct` (flower_cull, florist_direct), `settle_florist_demand`, `manage_storage hold_flowers`, `terminate_crop` | source-verified |
| Schema | `sell_direct {channel:'flower_cull', crop, quantity}`; `settle_florist_demand` returns `QUALITY_REFUSED` | source-verified |
| Registration | `market-channels.ts`, `diversification.ts`, `storage.ts` | source-verified |
| Availability predicate | `channelAcceptsGrade`; `isCullChannel`; `flowerLotCoolingGate` on sellable paths | source-verified |
| Handler | `sell_direct` (refused-lot branch), `settleFloristDemand` (`QUALITY_REFUSED`), `disposeFlowerLot` | source-verified |
| Engine mutation | inventory removal, `losses` debit / `cash` credit, `flowerDemand` refusal (no settlement row) | source-verified |
| Scheduler/Night caller | `advanceStoredCropQuality` downgrade to cull; `advanceFlowerEnterpriseNight` expiry notices | source-verified |
| Persisted state/invariants | `flowerDemand.settlements` uniqueness; lot quantities non-negative; `assertMarketAndFlowerSeams` | source-verified |
| Observation/alert | `FLOWER_EXPIRED`/`FLOWER_EXPIRY_DEADLINE`; `flowerCoolerAlerts`; `UNACCEPTED_GRADE` | source-verified |
| Ledger/NAV | disposal posts `losses`/`cash` (25c/bunch); NAV drops the destroyed lot | source-verified |
| Exact symbols | `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot`, `#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH`, `#settleFloristDemand`, `#FLOWER_BUNCH_ONLY_CODE`, `#flowerLotMassPathRefusal`; `src/farmbench/tools/registry/market-channels.ts#disposeRefusedLotForForcedSale`; `src/farmbench/engine/flower-contract.ts#flowerHarvestReady`; `src/farmbench/engine/state/invariants-extra.ts#assertMarketAndFlowerSeams` | source-verified |

## Detail

- A cull/florist-refused lot: `flower_cull` accepts it at −60% (`sell_direct`); `florist_direct` refuses it and routes through the costed forced-sale disposal (25c/bunch, no revenue). `settle_florist_demand` returns `QUALITY_REFUSED` with enabling tool `sell_direct`.
- Cannot be sold twice: the ledgers/disposal consume the lot; the `flowerDemand` once-key `yearIndex:cropId:day` blocks a duplicate settlement; a lot's sale is guarded by the same `sellSpotLot` single writer.
- Stand failure: `CROP_FAILED` requires `terminate_crop` before replant; cut cycle exhaustion returns `CROP_NOT_MATURE` from `flowerHarvestReady` (`cutsThisYear >= expectedCutsPerYear`).
- No cash mint: a refused lot never reaches `crop_sales`; only the cull channel or disposal handles it.

## Status

**Pass** — fallback/output-failure paths are costed and non-minting. Evidence: `source-verified`; runtime not probed.
