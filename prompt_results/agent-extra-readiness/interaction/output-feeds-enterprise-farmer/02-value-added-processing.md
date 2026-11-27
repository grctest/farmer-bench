# Stage 2 — Value-added processing

## Question

Does `processValueAddedBatch` turn one input lot into one consumed source and one settled output, with no value mint?

## Intended contract (docs)

`lat.md/crop-operations.md#Value-added processing` states that `processValueAddedBatch` consumes a raw kg lot through `consumeInventoryQuantity`, charges labour and energy, and mints a graded finished lot priced from the finished-good sale register; `sell_direct` and `sell_product` accept `processed_*` lots at that engine price and caller prices are ignored. The source comment in `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES:19-25` claims the provisional register is calibrated to recover raw input plus labour/energy with a modest margin.

## What works

- Live caller chain: `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` (tools `build_processing_line` order 144, `process_value_added_batch` order 145, `get_value_added_status` order 146) → `src/farmbench/engine/value-added-processing.ts#buildProcessingLine:267` / `#processValueAddedBatch:338`. No dead helper: `advanceProcessingNight:502` is called from `src/farmbench/engine/labor-system.ts:548`.
- `--seed 1` probe: `build_processing_line {kind:'cheese'}` → `OK`, line `VAL-cheese-0-1-1`; `process_value_added_batch {lineId, lotId:'LOT-MILK-1'}` → `OK VAL-BATCH-1`, `processedKg 100`, `costCents 42750`, one output `VAL-LOT-…-1` with `productId processed_cheese`, `quantity 11`, `grade artisan`, `processedFromLotId LOT-MILK-1`. Cash fell by the line capital plus 42,750c; exactly one finished lot exists.
- `finishedGoodPriceCentsPerKg` (value-added-processing.ts:133) is the live engine price path: `get_value_added_status` reported `salePriceCentsPerKg 8500` and `expectedRevenueCents 93500`; `sell_direct` settled 93,500c through `src/farmbench/tools/registry/market-channels.ts#sell_direct:214` → `src/farmbench/engine/markets.ts#sellSpotLot:376`.
- Capacity is enforced once per line per day (`processedTodayKgByLine`); a second batch on a capped line would return `CAPACITY_EXCEEDED`, and a wrong product returns `UNKNOWN_PRODUCT`.

## What is broken or missing for an AI agent

- **Value is minted or destroyed, not conserved.** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:406-411` sets `outputValueCents = Math.round(profile.salePriceCentsPerKg * outputKg)`, never reading `source.valueCents`, while `consumeInventoryQuantity` removes the entire source value. `--seed 1` valuation probe: a 42,000c raw milk lot (420c/kg, the exact figure named in the code comment at lines 406-410) produced a 93,500c finished lot → **+51,500c** of inventory value from nothing; a 500,000c raw lot produced the same 93,500c lot → **-406,500c** destroyed. Ledger postings stayed balanced in every case because inventory value is off-ledger, but `src/farmbench/engine/scoring.ts#computeDetailedNav:1067` and `src/farmbench/engine/zone-observability.ts#lotNavLines:261` feed lot value into NAV. This is a free-win/mint seam that `lat.md/design-decisions.md#Gameability resistance` says should be removed.
- The 8,500c/kg (US$85/kg) cheese register is not tied to any catalog product (`PROCESSING_LINES` comment admits "the product catalog has no `processed_*` rows yet"), so the price that decides settlement is a hard-coded provisional constant, not a market or catalog fact.
- The minted lot is not posted as an inventory debit; `postLedgerEntry` at lines 431-452 only debits `labor`/`utilities` and credits `cash`, so the ledger cannot detect the value jump.

## Fix

1. In `processValueAddedBatch`, conserve value: set `outputValueCents` from the consumed source's pro-rated `valueCents` plus only the documented, posted transformation margin, e.g. `Math.round(consumedValueCents * yieldValueFactor) + postedCostCents`.
2. Post a balanced inventory transfer (`debit inventory`, `credit inventory-in-transit` or the chart's finished-goods account) for the realised output value so NAV and the ledger agree; add an invariant tying `processedFromLotId` source value to output value.
3. Recalibrate `PROCESSING_LINES[*].salePriceCentsPerKg` against catalog milk/produce/meat prices and add a regression test that processing a 42,000c raw lot cannot mint 93,500c of NAV.

## Evidence citations

`src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:338`, `#PROCESSING_LINES:26`, `#finishedGoodPriceCentsPerKg:133`, `#advanceProcessingNight:502`; `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries:16`; `src/farmbench/tools/registry/market-channels.ts#sell_direct:214`; `src/farmbench/engine/markets.ts#sellSpotLot:376`; `src/farmbench/engine/labor-system.ts:548`; `src/farmbench/engine/scoring.ts#computeDetailedNav:1067`; `--seed 1` probe fields `valueAdded.process`, `valueAdded.status`, `valueAdded.sale`, `valueAdded.cashAfterProcess`, `probe-valuation.results[*].valueMintedCents`.
