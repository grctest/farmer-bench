# Findings and fixes - flower-bouquet-value-added farmer (prompt 61)

Severity: high = value flow wrong/unreachable; medium = reachable but mis-gated; low = polish/consistency. Source-only run; runtime not re-probed. Each finding names a file/symbol pair and live-caller chain; no fixed-seed observed result is claimed.

Counts: **0 high, 1 medium, 2 low, 2 informational.**

## Medium

### F1 - Finished-good outlets bypass the hold/quarantine/unsound-lot gate

- Evidence: `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (`:156-260`) checks `finishedGoodSaleGate` but never `lotConsumptionBlock`/`lotGradeHoldQuarantineBlock` (`engine/food-safety.ts:551-588`); `sell_direct` skips `lotConsumptionBlock` when `finishedPrice !== undefined` (`tools/registry/market-channels.ts:890-912`). `finishedGoodSaleGate` (`engine/value-added-processing.ts:533-570`) covers spoilage, expiry, traceability and withdrawal only.
- Impact: a held, quarantined or unsound-grade finished bouquet can still be sold, unlike raw lots.
- Fix: call `lotConsumptionBlock(lot, clock)` before `finishedGoodSaleGate` in both outlets and surface its code plus `enablingTool`.

## Low

### F2 - Caller price keys are ignored, not rejected

- Evidence: `markets.ts:140-148` (`FINISHED_GOOD_PRICE_ARGS`), echoed at `:928-940`; `market-channels.ts:915-925`.
- Impact: no value leak, but a caller mark returns `OK` instead of a validation error.
- Fix: closed schemas or `VALIDATION_ERROR` for price/grade keys.

### F3 - Florist finished goods record standing against the elevator counterparty

- Evidence: `sellFinishedGoodLot` blocks on `buyerStandingBlock(state, 'elevator')` and calls `recordBuyerSale(state, 'elevator', revenue)` (`markets.ts:175`, `:255-260`).
- Impact: a blacklisted elevator blocks a bouquet sale and a bouquet sale moves elevator standing; the florist counterparty in `markets.json#florist_direct` is never used here.
- Fix: resolve the counterparty from the product/channel (florist buyer) through `buyer-standing.ts#resolveBuyerStandingKey`.

## Informational

- **N1 - The bouquet/wreath lines already exist.** `PROCESSING_LINES` has `bouquet`, `wreath` and `dried_flowers` (`value-added-processing.ts:158-195`), contradicting the prompt's suspected missing wiring. The nearest owner is the same table.
- **N2 - Shelf-life write-down is cash-neutral by design.** `advanceProcessingNight` posts `losses`/`inventory` (60% haircut), not cash (`:1040-1110`); this reconciles NAV with the ledger and is correct accounting. Finishing labour remains a real cash cost via `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25`.
