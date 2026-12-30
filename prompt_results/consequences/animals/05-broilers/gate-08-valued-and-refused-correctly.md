# Gate 8 — Valued and refused correctly

**Verdict: PARTIAL (with F-02, F-03).** Valuation and refusals read persisted weight,
health, welfare, disease/quarantine, withdrawal and age; caller label args are ignored.
Two defects remain: the structurally dead FCR limb of the grade (F-02), and
`rehome_livestock` removing head without consulting `livestockSaleGate` (F-03).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action + schema | `send_to_processing` (headCount, pickupDay, pickupYearIndex, species/herdId, transportCondition — **`grade`/`avgWeightKg` accepted but in `ignoredArgs`**); `sell_product` (`productId`, `qty`, `unit`); `process_livestock` (`productId` e.g. `meat-chicken`); `cull_livestock`; `rehome_livestock`; `manage_livestock action=sell`; `action=auction`; `action=processor_delivery`; `manage_processor_queue` |
| Registration / availability predicate | `livestockSaleGate` (`allowImmatureLiveSale` true only for live `sell`/`auction`/`cull_livestock`; false only for `send_to_processing` and `process_livestock`); `lotConsumptionBlock`; `processorDeliveryAcceptance`; `processorDeliverySlots` |
| Handler | `send_to_processing` (`markets.ts`), `sellLivestockProduct`, `animal-care.ts` meat-chicken path (`process_livestock`), `manageLivestockDepth` auction / processor delivery, `manageLivestock` action=sell, `rehome_livestock` |
| Engine mutation | no state change on a refusal; on success: `removeHeadAndValue` (batches apportioned), `scheduled` receivable, `processorSlotLedger`, `processorDeliveryUsage`, `movements`, `inventory` lot with `processingQuality` |
| Scheduler / Night caller | `settleDueProcessing` / `advanceProcessingNight` settle the receivable on pickup; missed-pickup write-off is once-keyed `PROCESSING-MISSED-PICKUP:<item.id>` |
| Persisted state | lot `grade`, `processingQuality`, `sourceHerdId`/`headAlreadyRemoved`, `refusalReason`, `quarantined`; herd `disease`, `treatments`, `clinicalSick`, `movements` |
| Observation / alert | `IMMATURE_BATCH`, `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `CLINICAL_SICK`, `DEADSTOCK_NOT_SALEABLE`, `DELIVERY_REJECTED` (reasons), `NO_DELIVERY_SLOT`, `PROCESSOR_CAPACITY_OVERFLOW` |
| Recovery action | wait for maturity; clear quarantine; wait out withdrawal; clear clinical sickness (treatment); `clean_incident`; treat; dispose |
| Buyer / disposal gate | `meatChickenGrade`; `GRADE_DISCOUNTS` (A 0, B 0.1, C 0.28, processing 0.6); `applyLateSaleDiscountCents` (5%); `gradeMultiplier` clamp `[0.25, 1.5]`; `lotConsumptionBlock` (`UNSOUND_LOT_GRADES`); `processorDeliveryAcceptance` |
| Ledger / NAV settlement | `livestockSaleBookValueEntries` (book value removed vs receivable); `postLedgerEntry`; `computeNav` includes remaining herds + inventory; `forcedLiquidationNav` values live heads at cull value |
| Exact source symbol | `meatChickenGrade` (`livestock-processing.ts`), `applyLateSaleDiscountCents` (`livestock-processing.ts`), `withProcessorSlotBooking`/`processorSlotLedgerKey`/`processorDeliveryAcceptance`/`processorCapacityGate`/`processorDailyCapacity` (`livestock-processing.ts`), `BROILER_MIN_MARKET_DAYS`/`BROILER_LATE_SALE_AFTER_DAYS`/`livestockSaleGate`/`livestockSaleEnablingTool`/`LIVESTOCK_SALE_GATE_CODES` (`livestock-sale-gate.ts`), `gradeMultiplier` (`market-sale-paths.ts`), `lotConsumptionBlock`/`UNSOUND_LOT_GRADES` (`food-safety.ts`), `livestockProductLotAmounts` (`animal-enterprises.ts`), `removeHeadAndValue` (`livestock-value.ts`) |
| Evidence class | source-verified |

## Gate conditions proved

- **Maturity:** `daysRemaining = max(0, 49 − ageDays)` and
  `weightKgRemaining = 0.9 × COHORT_MARKET_WEIGHT_KG − weightKg`; both must be zero.
  `ageDays = herd.daysSinceBirth`; unweighed weight comes from `weightAtAgeKg`, never
  a flat constant.
- **Late sale:** `late = ageDays > daysToMarket (63) + 14`; the flag is carried to both
  `send_to_processing` and `process_livestock`, discounted once at 5%. A caller
  `daysSinceBirth`/`ageDays` is not an input on any sale tool.
- **Capacity:** `processorDailyCapacity` = `max(largestHerd, min(500, ceil(0.6 ×
  totalHerdHead)))`; `processorDeliverySlots` refuses a load that does not fit in the
  7-day horizon (`NO_DELIVERY_SLOT`); `processorDeliveryAcceptance` refuses when
  `bookedHead + requestedHead > dailyCapacityHead` (`processor capacity booked`).
- **Double booking:** `withProcessorSlotBooking` itself only accumulates booked head
  per `processorSlotLedgerKey` (`${processorId}:${yearIndex}-${day}`); the refusal is
  in the two gate functions above, both reached before `removeHeadAndValue` (F-09).
- **Lot refusal:** `meatChickenGrade(...) === 'processing'` is **not** in
  `UNSOUND_LOT_GRADES`; it prices at 0.6 rather than being refused, while a lot graded
  `condemned`/`contaminated`/`cull` is refused `UNSOUND_LOT`. A quarantined or
  diseased herd at delivery grades `processing` and is refused by
  `processorDeliveryAcceptance` (`quarantine`).
- **Withdrawal:** any active treatment blocks both live and product outlets until
  `withdrawalTicksRemaining === 0`.

## Bypass attempts (same gate?)

| Attempt | Outcome |
|---|---|
| Caller `grade`/`avgWeightKg` label | Ignored (`ignoredArgs`); grade re-derived from `processingQuality` on product sale (`meatChickenGrade(lot.processingQuality)`) |
| Another buyer | `sell_product` reads the same `lotConsumptionBlock` and grade; `manage_livestock action=sell`/`auction` read `liveHeadSaleGateBlock` |
| Direct sale (`sell_direct`) | Finished goods only; `meat-chicken` is not a `processed_*` lot |
| Donation / feed diversion | No public livestock-product donation or feed-diversion outlet exists; `manage_feed_safety` disposes hazardous feed, not meat |
| Custom slaughter | `process_livestock` / `send_to_processing` are behind `livestockSaleGate` (immature refused) |
| Insurance | Non-crop insurance covers equipment/structure only; no livestock policy |
| Salvage | No salvage outlet; a condemned lot goes to `lotDisposalCostCents` disposal (`UNSOUND_LOT`) |
| Forced sale / economic cull | `cull_livestock` uses `liveHeadSaleGateBlock`, which passes `allowImmatureLiveSale: true` by design; the immature broiler *can* leave live at cull value, but it still cannot bypass disease, quarantine, withdrawal, standstill, certificate or deadstock gates. (The prior report's claim that `cull_livestock` refuses immature broilers was wrong.) |
| Ownership transfer (`rehome_livestock`) | **No sale gate.** `rehome_livestock` calls `removeHead`, writes off book value, charges a fee and raises neighbour standing, without `livestockSaleGate` — a quarantined/withdrawn/clinical-sick broiler can leave this way (F-03) |
| Unreported HPAI move | `issueMovementCertificate` T7 allows `unreported` only for `high_path_ai` on layer/broiler and leaves `evasionMarker`; the sale gate posts `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` (`25 000`) before releasing |
| Restock / replacement id | `buy_livestock` restock runs `migrateRetiredHerdStamps`, carrying quarantine/withdrawal/clinical stamps to the replacement id |
