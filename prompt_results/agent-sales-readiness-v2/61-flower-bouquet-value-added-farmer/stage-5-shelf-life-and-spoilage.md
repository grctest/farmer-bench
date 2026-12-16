# Stage 5 - Shelf life and spoilage

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` (294), `#advanceProcessingNight` (1196-1305), `#gradedLotSaleGate` (481), `#finishedGoodSaleGate` (625), `#disposeExpiredFinishedGood` (1308), caller `src/farmbench/engine/labor-system.ts:533`.

## What works

- The Night pass runs from the shared labor-system night passes (`labor-system.ts:533`). An expired batch is marked `spoiled`, its output lot is haircut by `SHELF_LIFE_SPOILAGE_SHARE = 0.6`, and a matching cash-neutral `losses`/`inventory` write-down is posted so NAV reconciles.
- `finishedGoodSaleGate` returns `EXPIRED_PRODUCT` for a spoiled or past-expiry batch before any cash posts; `gradedLotSaleGate` does the same for graded lots (post-harvest).
- `dispose_expired_finished_good` is the lawful cure: it writes off the remaining value and posts the disposal cost once (`value-added-expired-disposal:<lotId>`).
- A 7-day warning notice is emitted with the deadline and the enabling tool.

## What is broken

No gate defect. A batch is only marked spoiled on the Night after expiry, so a same-day sale after the expiry ordinal is blocked by the `now >= expires` check in `finishedGoodSaleGate` anyway - the gate is the authority even before the write-down.

## Fix

None.
