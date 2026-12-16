# Stage 4 - Unit leakage guard

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/tools/registry/market-channels.ts` unit gates (`:594-666`), `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`, `src/farmbench/engine/direct-channels.ts#channelSaleUnit` (37), `src/farmbench/engine/markets.ts#marketPriceForLot` (656).

## What works

- The channel unit is resolved per crop (`unit_by_crop` first), and a named lot whose unit differs from the expected unit returns `UNIT_MISMATCH_CODE` before any price, grade or capacity counter applies.
- A flower bunch cannot enter a non-flower channel, and the reverse is blocked by the same unit check: an oilseed pound lot at `florist_direct` (bunch) is a unit mismatch, and the florist channels' crop ids do not include `sunflower`.
- The bushel-only block is fail-closed and reused by spot, limit, futures, drying and insurance paths.

## What is broken

No leakage path found: pounds and bunches cannot cross-price through these gates.

## Fix

None.
