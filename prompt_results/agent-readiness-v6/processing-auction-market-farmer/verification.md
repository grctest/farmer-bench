# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe, `bun test`, full check chain or live provider was run.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Files referencing in `src/farmbench` |
|---|---|---|---|---|
| `livestock-processing.ts#auctionFeeSchedule` | yes | yes | yes | 4 |
| `livestock-processing.ts#processorDeliverySlots` | yes | yes | yes | 3 |
| `livestock-processing.ts#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` | yes | yes | yes | 1 (used in `processorDailyCapacity`) |
| `livestock-processing.ts#AUCTION_BID_SPREAD_FRACTION` | yes | yes | yes | 1 (used in `auctionBidsFromPrice` / `auctionSpreadFractionForState`) |
| `livestock-processing.ts#auctionSale` | yes | yes | yes | 2 |
| `livestock-processing.ts#cullSettlementCents` | yes | yes | yes | 1 (used by `auctionSale`) |
| `livestock-processing.ts#processorTransportSettlement` | yes | yes | yes | 3 |
| `livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 6 |
| `livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` | yes | yes | yes | 1 (type authority; consumed via `LivestockSaleGateCode`) |
| `livestock-cohorts.ts#saleGateForHerd` | yes | yes | yes | 5 |
| `livestock-health.ts#checkLivestockSaleAllowed` | yes | yes | yes | 10 |
| `livestock-health.ts#withdrawalTicksRemaining` | yes | yes | yes | 17 |
| `livestock-husbandry.ts#arrivalStandstill` | yes | yes | yes | 5 |
| `livestock-movements.ts#certificateForHerd` | yes | yes | yes | 2 |
| `livestock-reportable.ts#orderStandstill` | yes | yes | yes | 2 |
| `tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | 2 |
| `tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | yes | yes | yes | 2 |
| `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | yes | 4 |
| `tools/registry/animal-care.ts#animalCareToolEntries` | yes | yes | yes | 2 |
| `engine/market-system.ts#createMarketSystem` | yes | yes | yes | 5 |
| `engine/market-system.ts#settleDueProcessing` | yes | yes | no (private) | live caller `market-system.ts:571` |
| `engine/market-rhythm.ts#weightClassAdvice` | yes | yes | yes | 2 |
| `engine/market-rhythm.ts#advanceMarketRhythmNight` | yes | yes | yes | 2 |
| `engine/market-sale-paths.ts#qualityAdjustedPriceCents` | yes | yes | yes | 3 |
| `tools/registry/market-rhythm.ts#marketRhythmToolEntries` | yes | yes | yes | 2 |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 10 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 147 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 14 |
| `engine/zone-observability.ts#livestockNavValueCents` | yes | yes | yes | 2 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 15 |
| `engine/market-system.ts#depositFuturesMargin` | yes | yes | yes | 2 |

Zero missing anchors. `settleDueProcessing` not being exported is intentional (module-private with a live Night caller); it is not a defect.

## Key call-chain checks (all source-verified)

- `send_to_processing` hit `livestockSaleGate`, `processorCapacityForState`, `processorDeliverySlots`, `processorDeliveryAcceptance`, `processorTransportSettlement`, `removeHeadAndValue`, `livestockSaleBookValueEntries`.
- `processor_delivery` uses the same capacity helpers and the same sale gate; `deliveredToday` guards the slot-ledger write to same-day only.
- `auction` uses `auctionFeeSchedule`, `auctionSale`, `auctionBidsForState`, `cullSettlementCents`; cash posts through `livestockSaleBookValueEntries`.
- `sell_product` enforces `lotFoodSafetyBlock`, `lotSettlementGuard`, `livestockProductGateBlock`, `livestockLotWithdrawalBlock`, `residueTestAcrossLots`; `sellLivestockProduct` books a `processorPickupFromSale` row without capacity enforcement (PA-02).
- `settleDueProcessing` is called from `createMarketSystem` (Night phase), settles once-keyed cash, writes off `missedPickupCents` once, removes rows.
- `weightClassAdvice` uses `COHORT_MARKET_WEIGHT_KG` for target weight; `manage_markets action=weight` is read-only, uses persisted weight when `herdId` is supplied.
- `get_processor_queue` uses `processorCapacityForState`/`processorCapacityGate`/`processorDeliverySlots` for today only.
- `livestockNavValueCents` and `computeDetailedNav` include livestock, inventory and receivables.

## `lat.md` references consulted

`lat.md/livestock-systems.md` (Movement, processing, reportables; Disease and health; Welfare and husbandry; Routine procedures), `lat.md/livestock.md` (Herds; Detail levels; Dairy and processing), `lat.md/compliance-trade.md` (Food safety; Chain audit and verification), `lat.md/events-markets.md` (Market report rhythm; Markets and prices; Supply shocks and competitors), `lat.md/enterprise-economics.md` (Chains and sale paths; Upkeep, insurance, and lending), `lat.md/finance.md` (Ledger; Night settlement), `lat.md/finance-night.md` (Transfers and compliance; Lending and covenants), `lat.md/scoring.md` (NAV and outcomes; Single-authority valuation adjustments), `lat.md/tool-catalog.md` (Field and animals; Money and risk; Markets and logistics), `lat.md/tool-plumbing.md` (Livestock tools; Livestock sales and processing), `lat.md/validity-evidence.md#Coverage and methodology` (Agent-readiness v4 remediation sweep), `lat.md/lat.md`, `lat.md/provenance-integrity.md`, root `README.md` and `CHANGELOG.md`. All files resolve.

## Summary

- Anchors checked: 31; missing: 0.
- All anchors have at least their own-file usage; three private/internal helpers are fully covered by live in-file callers.
- Runtime: not re-probed (no seed-bound success claimed).

## Remediation verification (2026-12-31)

All commands run from `/workspace/farmer-bench` with `timeout 180`.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts` | 11 pass, 0 fail (new PA-01/PA-02 slot regressions) |
| `bun test tests/unit/engine/agent-sales-readiness-v2-processing-custom-slaughter.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/engine/pickup-risk-weather.test.ts` | 7 pass, 0 fail (after restoring `manage_pickup` schema keys) |
| `bun test tests/unit/partial-delivery-blacklist.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/entity-readiness/animals-broiler-meat-basis.test.ts` | 4 pass, 0 fail |
| `bun test tests/unit/engine/processing-pickup-writeoff.test.ts` | 2 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v2-crossfile.test.ts -t "processor slots"` | 1 pass, 0 fail (full file has 2 pre-existing unrelated failures in sheep grazing rotation: `WATER_FROZEN`) |
| `bunx biome check <7 touched source files + new test>` | no errors; 7 pre-existing `noShadow`/unused warnings |

### Files changed in this remediation

- `src/farmbench/engine/livestock-processing.ts` — added
  `releaseProcessorSlotBooking`, `moveProcessorSlotBookingForDay`.
- `src/farmbench/engine/livestock.ts` — Night missed-pickup slot move.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` — PA-02 capacity
  gate + slot-ledger persistence in `sellLivestockProduct`.
- `src/farmbench/tools/livestock/registry-livestock-pickup.ts` — reschedule
  moves / cancel releases the slot booking; accepts invocation context.
- `src/farmbench/tools/registry/markets.ts` — passes context to `managePickup`.
- `src/farmbench/tools/input-schema-fallbacks.ts` — `manage_pickup` arg keys.
- `tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts` — new.

`lat.md` was not modified; the documented processor-slot claim in
`lat.md/livestock-systems.md` remains accurate.

### Not run

No 365-day fixed-seed dispatcher probe was executed, so persona profitability
and terminal-state completion remain **not re-probed**. No full test suite,
whole-repo type check or golden regeneration was run.
