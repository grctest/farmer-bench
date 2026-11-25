# Stage 6 — Execution

## Stage verdict

Partially functional. Sale, contract, delivery, haul and elevator settlement tools enforce graded-lot quotes, reject caller prices and settle once; no runtime replay of missed windows or collections was executed (source-verified; runtime not re-probed).

## Scope

Verify `sell_spot`, `sign_marketing_contract`, `schedule_delivery`, `haul_load`, `settle_elevator` and direct channels: graded-lot quotes, caller-price rejection, delivery bookings/windows, receivables, collections, missed-window penalties and once-only settlement.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `marketsToolEntries` (`markets.ts`, `markets-tool-sell-spot.ts`), `logisticsToolEntries`, `marketChannelsToolEntries`. | source-verified |
| Provider schema / fallback / aliases | Buyer/lot/delivery-window keys; caller price rejected by engine. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Spot/contract/delivery/elevator invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/markets.ts#spotQuoteForLot`, `#sellSpotLot`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`; `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`, `src/farmbench/engine/market-system.ts#settleDueProcessing`. | source-verified |
| Scheduler / Night caller | Night settlement of due contracts/processing. | source-verified |
| Persisted state / invariants | Receivables, lot ids, schedule ids; `assertStateInvariants`. | source-verified |
| Observation | Market prices and observation view. | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry`, `scoreFarmRun`. | source-verified |

## Positive path

A timed spot sale quotes the graded lot from persisted market state, books delivery, settles once and creates cash/receivables.

## Negative / guard path

Caller-supplied price is rejected; a missed delivery window applies a standing penalty; duplicate settlement is guarded. No new defect confirmed.

## Citations

`src/farmbench/engine/markets.ts#spotQuoteForLot`, `#sellSpotLot`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`, `#settleDueProcessing`; `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`.

## Stage findings

No stage-specific defect confirmed (source-verified).
