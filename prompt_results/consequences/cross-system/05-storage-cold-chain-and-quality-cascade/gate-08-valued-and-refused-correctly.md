# Gate 8 — Valued and refused correctly

**Gate result: Partially functional (source-verified).** The primary cash outlets
consume one persisted lot truth, but the anti-laundering parity breaks for
`effectiveGradeForLot` (F-01) and for the contaminated-egg stamp (F-02).

## Complete trace tuple

| Component | Source |
|---|---|
| Public tool/action | `sell_spot`, `sell_direct`, `settle_elevator`, `sell_product`, `sell_forage`, `settle_specialty_contract`, `donate_product`, `trade_with_neighbour`; insurance/salvage/collateral outlet paths |
| Registration / availability | `marketsToolEntries`, `marketChannelsToolEntries`, `logisticsToolEntries`, `marketsSpecialtyToolEntries`, `communityToolEntries`, `insuranceToolEntries` |
| Handler | `markets-tool-sell-spot.ts`, `market-channels.ts`, `logistics.ts#settle_elevator`, `markets.ts#sellProduct`, `markets-specialty.ts`, `community.ts`, `insurance.ts`, `lender.ts` |
| Engine mutation | `elevator.ts#assertLotSaleable`; `drying.ts#effectiveGradeForLot`; `market-sale-paths.ts#bushelOnlyLotBlock`/`#wetLotSettlementAdjustment`/`#settledLotPriceCents`; `milkOutletBlock`; `food-safety.ts#lotGradeHoldQuarantineBlock`/`#lotConsumptionBlock`/`#sharedOutletLotBlock`; `specialty-contracts.ts#contaminationDowngrade`/`#failedLotPriceCents` |
| Scheduler / Night caller | `settleLimitOrdersNight` (uses the same grade gate) |
| Persisted state (gate inputs) | `grade`, `quarantined`, `lotHoldUntilTick`, `residueTestResult`, `refusalReason`, `moisturePct`, `wetHoldingHours`, `grainTemperatureC`, `donRiskPct`, `coStoredMateRiskIndexes`, `storageQuality.chillingPct`, `bruisePct`, `eggContaminationPct`, `HerdState.scc`/`tankTempC`, `honeyWithdrawalUntilTick`, `sourcePondId`, `origin.herdId` |
| Observation / alert | `saleGate` projection, `grainStorageRiskReadout`, `fishOutletRefusalAlerts`, `forageFeedSafetyAlerts`, `flowerCoolerAlerts` |
| Recovery action | `dry_batch`, `aerate`, `sample_lot`, `get_food_safety_status`, `process_harvest_lot`, `dispose_*` |
| Buyer / disposal gate | see engine mutation; refused-lot disposal is the only lawful exit |
| Ledger / NAV | `postLedgerEntry`; `settle_elevator` uses `elevatorSettlementTicketId`; `computeNav` (`refusedLotNavHaircutCents`) |
| Evidence class | `source-verified` |

## One-truth checks that pass

- **Grade from state:** `effectiveGradeForLot` reads `productId`, `grade`,
  `moisturePct`, `wetHoldingHours`, `grainTemperatureC`, `donRiskPct`,
  `coStoredMateRiskIndexes`, `bruisePct`, `chillingPct` and `refusalReason`; it never
  reads a caller label. Spot (`settlementGradeCapForLot`), elevator
  (`effectiveGradeForLot` + `binGradeAfterMixing` + `inspectionDefectReveal`) and direct
  (`marketChannels` via `effectiveGradeForLot`) all use it.
- **Wet gate across outlets:** `assertLotSaleable` (`elevator.ts:408`) is called by
  elevator, direct and specialty; spot performs the same
  `elevatorMoistureDisposition` check. A severe-moisture lot is refused at every cash
  outlet with `ELEVATOR_REJECTED` and `enablingTool: 'manage_storage'`.
- **Unit gate:** `bushelOnlyLotBlock` returns `NON_BUSHEL_LOT` for a flower bunch lot at
  every bushel-settling outlet (`insurance`, `salvage`, `collateral` via
  `BUSHEL_SETTLING_OUTLETS`) and at `assertLotSaleable`; the flower channel sells on
  `sell_product`/`sell_direct`/`sell_spot`.
- **Hold / unsound / residue:** `lotGradeHoldQuarantineBlock` blocks `quarantined`,
  unsound grades (`UNSOUND_LOT_GRADES`), active holds (`lotHoldActive`), egg
  contamination and any `refusalReason`; `sharedOutletLotBlock` forwards it to donation,
  neighbour sale, feed diversion, custom slaughter, salvage, insurance and collateral.
  `milkOutletBlock` and `apiarySaleBlocked` add the dairy and honey clocks.
- **Milk:** settled SCC/grade on the lot (`settledMilkPricingFromLots`) overrides a
  later herd change; a warm tank is reflected by the persisted bulk tank observation;
  `milkOutletBlock` returns `DUMPED` (≥9 C), `SCC_REJECTED`, or `LOT_BLOCKED`.
- **Honey:** `apiarySaleBlocked` returns true for `honey_extracted` when a colony is
  inside withdrawal or carries a `chemicalResidueViolation`; `lotHoldUntilTick` carries
  the clock on the extracted lot; bottling cannot clear it.
- **Fish:** `fishLienSaleGuard` checks every `fish` lot, ignoring any caller lot id;
  `DEAD_FISH_NOT_SALEABLE` blocks dead lots; `fishLotConsumptionBlock` runs the shared
  gate.
- **Caller-attestation:** `tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` and
  `callerAttestationIgnoredArgs` echo `grade`/`moisturePct`/`healthPct`/`priceCents*` and
  the handlers discard them; `LOT_OUTLET_OVERRIDE_KEYS`/`ignoredLotOutletArgs` do the same
  for lot outlets. `effectiveGradeForLot` never reads these keys.
- **Settlement inputs:** `elevatorSettlementTicketId` is derived from lot/year/day/work
  order, not a caller string; `settle_elevator` ignores `priceCentsPerBu`,
  `basisCentsPerBu`, `premiumCentsPerBu` into `ignoredArgs`.

## Parity breaks (verified)

- **F-01 (High):** `sharedOutletLotBlock`/`lotConsumptionBlock` and
  `refusedLotNavHaircutCents` do not consult `effectiveGradeForLot`. A grain lot with a
  high `mycotoxinRiskIndex`/`coStoredMateRiskIndexes`/high DON that spot/elevator grade
  `sample` still passes the donation, neighbour-sale, feed-diversion, salvage, insurance
  and collateral gates (only `lotGradeHoldQuarantineBlock` is consulted), and its book
  value is not haircut by `computeNav`. This is a weaker-channel laundering path for the
  live grade ceiling.
- **F-02 (High):** the contaminated-egg parity is broken because the manual-collect lot
  lacks `eggContaminationPct`; `lotGradeHoldQuarantineBlock` still refuses the lot (via
  `quarantined`), but with `enablingTool: 'sample_lot'`, and
  `eggLotContaminationShare` premising the egg price floor is 0.
- **F-03 (Medium):** no reads of `storageQuality.storedDay` exist for eggs, so an old
  egg lot is priced as fresh — a stale-lot premium launder path if not blocked by
  contamination.
