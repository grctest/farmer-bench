# Gate 1 — Triggerable and reachable

A public sale, delivery, processing, auction, custom-work or Night path can create each degraded or encumbered condition. Prose-only refusal helpers do not count.

Evidence class for every row: **source-verified** (current source). Runtime not re-probed.

## Scenario register

| Id | Scenario | Public tool/action and schema | Registration / availability predicate | Handler | Engine mutation | Evidence |
|---|---|---|---|---|---|---|
| S-BASE | Conforming corn lot sold at elevator | `settle_elevator` (`lotId`, `quantityBu`, `dest`, `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` accepted and echoed) | `logisticsToolEntries`, order 54, phase `M/A/E`, always registered | `src/farmbench/tools/registry/logistics.ts` `settle_elevator.invoke` | lot consumed by `sellSpotLot`; ticket persisted by `persistElevatorSettlement` | source-verified |
| S-WET | Wet/heat-damaged lot at every outlet | `sell_spot`, `settle_elevator`, `settle_specialty_contract`, `haul_load` | markets/field_work family; elevator path needs `storageStructureId === 'elevator'` | spot handler, elevator handler, specialty handler | severe-moisture reject before any posting (`assertLotSaleable`, inline `elevatorMoistureDisposition`) | source-verified |
| S-HOLD | Quarantined or held lot offered at spot/elevator/specialty | `manage_livestock` `feedSafetyAction: hold`, then sale tools | livestock tool needs a herd; after hold, lot field `quarantined: true` | `registry-livestock-followups.ts` hold; sale handlers | lot stamp `quarantined: true` | source-verified |
| S-BOGUS | Unknown `lotId` on `sell_spot` while a matching lot exists | `sell_spot` (`crop`, `lotId`, `quantity`) | markets domain, evening phase | `sellSpotToolEntries` | retargets the sale to the first matching lot via `sellSpot` | source-verified |
| S-WITHDRAW | Treated herd inside withdrawal | `manage_livestock` `treat`, then `sell_product`/`send_to_processing`/auction | livestock tool needs a herd | `saleGateForHerd` inside `livestockSaleGate` | withdrawal stamp; gate refusal | source-verified |
| S-SICK | Diseased/quarantined cow | `report_disease`, then processing/auction/live sale | herd present | `livestockSaleGate`, `processorDeliveryAcceptance` | quarantine stamp on infection (`advanceHerdDisease` stamps `quarantined: true`) | source-verified |
| S-SUSP | Blacklisted/suspended buyer | any priced outlet with a buyer id | counterparty persisted in `marketSalePaths.blacklistedBuyers` or score band | `buyerStandingBlock` | no mutation; structural refusal before quote | source-verified |
| S-UNIT | Flower bunch lot to bushel outlet | `settle_elevator`, `sell_spot`, `place_limit_order`, `dry_batch`, insurance | flower id from `flower-contract.ts` | `bushelOnlyLotBlock`/`bushelOnlyCropBlock` | no mutation; `NON_BUSHEL_LOT` | source-verified |
| S-CALLER | Caller price/grade/moisture args | `sell_spot`, `settle_elevator`, `send_to_processing` | as above | handlers ignore or echo in `ignoredArgs` (elevator 1589-1592/2089-2094) or reject (`sell_spot` `CALLER_PRICING_IGNORED`, markets-tool-sell-spot.ts:249-261) | none | source-verified |
| S-MISS | Missed delivery window | `schedule_delivery`, then late arrival / `applyDeliveryWindowMisses` Night | logistics; market Night system | `applyDeliveryWindowMisses`, spot/elevator standing writers | `delivery_miss:<buyer>` funds entry; counterparty standing drop | source-verified |
| S-LIEN | Pledged collateral sold | `pledge_collateral`, then sale tools; `pay_off_lien`, `release_lien` | finance tool; lot needs warehouse receipt | `lienSaleGuard`/`lienSaleStatusForLot` in each outlet | application marker `collateral_pledge:<id>` persists | source-verified |
| S-DUP | Replayed elevator ticket / auction / custom work | repeat identical tool call | as above | elevator replay guard; listing status; custom-work once key | none on replay | source-verified |
| S-DISTRESS | Bankruptcy / final-window liquidation | `get_insolvency_status`; terminal settlement in season attempt | read-only; settlement in `executeAttempt` | `terminalSettlementPayout` | forced haircuts; payout once | source-verified |
| S-YEAR | Day-365 rollover with open stamps | `sleep`/`end_day` across the boundary | clock | `advancePhase` rolls `yearIndex`; hold/standing readers unchanged | none clears stamps | source-verified |
| S-RECOV | Paid recovery (dry, sample/regrade, wait-out, lien release) | `manage_storage dry_batch`, `sample_lot`, `wait`, `pay_off_lien`, `release_lien` | respective domains | engine helpers | bounded value gain, one charge | source-verified |
| S-BYPASS | Refused output routed elsewhere | donation `donate`, neighbour sale, feed/processing/forced-sale tools | as above | `sharedOutletLotBlock`, livestock gate, processor gate | no cash mint | source-verified |

Every condition above has a public action or Night path that creates it; no scenario relies on a helper-only trigger. The two documented outlets with no public tool of their own (`feed_diversion`, `custom_slaughter`) are engine-internal targets of the shared outlet vocabulary, reached only through advisory reads (`water-rights.ts#resolveDroughtOutlets`) or herd paths; they are not counted as independently reachable public outlets.
