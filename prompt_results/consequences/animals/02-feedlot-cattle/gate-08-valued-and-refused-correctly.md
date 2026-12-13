# Gate 8 - Valued and refused correctly

**Verdict: Pass with two low-severity gaps.** Live, auction, cull and processor outlets read persisted grade/health/withdrawal/quarantine state; processor slots are a finite persisted ledger. The `processing` grade and the donation withdrawal probe are the weak spots.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=sell/auction/processor_queue`; `send_to_processing`; `cull_livestock`; `sell_product`; `donate`; `pledge_collateral` |
| Registration/availability predicate | Live head, mapped product, traceable lot, capacity |
| Handler | `sellLivestock` (`registry-livestock.ts:2720`), `liveHeadSaleGateBlock` (`:2640`), `manageLivestockDepth` auction (`registry-livestock-depth.ts:300-480`), `send_to_processing` (`markets.ts:1505`), `processorDeliveryAcceptance` (`livestock-processing.ts:964`), `withProcessorSlotBooking` (`:227`) |
| Engine mutation | Head/value removal, lot creation, slot booking, reputation |
| Scheduler/Night caller | Processor pickup scheduled and settled on Night (`market-system.ts#settleDueProcessing`) |
| Persisted state | `movements`, `treatments`, `disease`, `clinicalSick`, `quarantineUntilDay`, `procedures`, `avgWeightKg`, `conditionScore`, `feedLot`, `processorSlotLedger`, lot `grade`/`processingQuality` |
| Observation/alert | Withdrawal, standstill, welfare, queue plan |
| Recovery action | Treat, improve welfare, wait out withdrawal, next-day slot |
| Buyer/disposal gate | `livestockSaleGate` -> `processorDeliveryAcceptance` -> slot ledger; `lotFoodSafetyBlock`; `lotGradeHoldQuarantineBlock` |
| Ledger/NAV settlement | Live sale revenue + book value; product sale inventory + livestock_sales; receivable then cash; fines once-keyed |
| Exact source symbol | `beefCarcassGrade`/`beefCarcassGradeForHerd` (`livestock-processing.ts:296-345`), `processorCapacityGate` (`:110`), `processorSlotLedgerKey` (`:180`), `withProcessorSlotBooking` (`:227`), `applyLateSaleDiscountCents` (`:446`), `LIVESTOCK_SALE_GATE_CODES` (`livestock-sale-gate.ts:73`), `UNSOUND_LOT_GRADES` (`food-safety.ts:486`) |
| Evidence class | source-verified |

## Valuation and refusal chain

- **Carcass grade:** `beefCarcassGrade` derives weight share against 650 kg, a complete feedlot ration, health and active disease into prime/choice/select/standard (`livestock-processing.ts:296-330`). A caller grade is not accepted by `send_to_processing` (`markets.ts:1637-1665`).
- **Processor acceptance:** clinical sickness, quarantine, withdrawal, welfare below 50, under/overweight and past slot are refusal reasons (`livestock-processing.ts:964-1024`), and the payout multiplier applies the welfare curve once (`:1012-1016`).
- **Slot capacity:** `processorDailyCapacity` is 60% of total herd head (at least the largest herd, capped at 500); `processorBookedHead` reads the persisted ledger keyed by processor/year/day; the delivery path checks capacity and then books through `withProcessorSlotBooking` (`markets.ts:1556,1928`). A second booking on the same key sees the first booking and is refused by the capacity gate instead of overwriting.
- **Late load:** `applyLateSaleDiscountCents` applies the 5% late-sale haircut from the gate's `lateSaleFeedWaste`.
- **Anti-laundering:** caller price/commission/shrink/bid-spread/reserve args are echoed as ignored (`registry-livestock.ts:2821-2823`, `registry-livestock-depth.ts:392-399`); movement clear flags are ignored (`IGNORED_MOVEMENT_CLEAR_FLAGS`); a pledged lot needs a recorded lien release before it can settle (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:218`).

## Gaps

- **Condemned grade is not unsound:** the meat ladders emit `processing` for disease/quarantine/welfare below floor (`livestock-processing.ts:891-927,357-379,402-424`), but `UNSOUND_LOT_GRADES` contains no `processing` entry (`food-safety.ts:486-495`), so a lot carrying that grade falls through to `DEFAULT_GRADE_DISCOUNT = 0.05` (`grade-discounts.ts:73,98`) instead of being refused. Reaching it requires a cull that passed the sale gate while welfare was low; the processor acceptance path would refuse that load, but a later lot sale would not. Severity Low.
- **Donation skips the withdrawal probe:** `donate` calls `lotConsumptionBlock` without `withdrawalActive` (`community.ts:1461-1465`), unlike the herd sale gate. Severity Low.
