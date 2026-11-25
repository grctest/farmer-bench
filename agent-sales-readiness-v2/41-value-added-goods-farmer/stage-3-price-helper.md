# Stage 3 — Price helper

`finishedGoodPriceCentsPerKg` must set the price the sale settles from, not merely advertise a number. It has four live production callers, and the sale path passes its return value straight into `sellSpotLot`.

## What works

- Definition: `src/farmbench/engine/value-added-processing.ts:145-153` — returns `PROCESSING_LINES[kind].salePriceCentsPerKg` for a `processed_<line>` id and `undefined` otherwise.
- Live callers: `src/farmbench/tools/registry/markets.ts:91` (authors the `sellFinishedGoodLot` quote), `markets.ts:544` (routes `sell_product` into the finished-good branch), `src/farmbench/tools/registry/market-channels.ts:256` (authors the `sell_direct` base price) and `src/farmbench/tools/registry/value-added-processing.ts:84` (publishes `salePriceCentsPerKg` in `get_value_added_status`).
- The value returned at `markets.ts:91` is passed to `sellSpotLot` at `:153-163`, so the engine quote — not a caller mark — is what posts cash. [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- The helper is keyed only off the `processed_` prefix (`:148-152`); it does not consult the lot's batch, grade or sponsor, which is why the settlement path needs separate provenance/food-safety guards (stage 4).
- Its source value is a provisional constant with no catalog provenance or calibration band (stage 2), so an agent cannot validate the quote against published evidence.
- `sell_direct` runs the provisional price through `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-194`), whose `valueCents`/grade cap can change the realised unit price; the helper's number is a base, not necessarily the final price. The tool description (`market-channels.ts:250-251`) does not disclose this.

## How to fix

- Source the helper from the new processed-product catalog and expose the catalog id in its result data.
- Document in `get_value_added_status` and both tool descriptions that the helper is the base quote, and that `sell_direct` may apply standing/certification/settled-value adjustments before cash.

## Evidence

- `src/farmbench/engine/value-added-processing.ts:145-153`; `src/farmbench/tools/registry/markets.ts:91,153-163,544`; `src/farmbench/tools/registry/market-channels.ts:256,545-585`; `src/farmbench/engine/market-sale-paths.ts:109-194`. [[lat.md/marketing-channels]] [[lat.md/enterprise-economics#Chains and sale paths]]
- Probe availability: `--seed 1` blocked by EIO; no runtime quote was measured in this audit.
