# Stage 6 — Hard band

`negotiatedSalePriceWithinBand` must reject an out-of-band or caller-supplied price before any cash is posted. The guard is live and fails closed.

## What works

- Definition: `src/farmbench/engine/negotiation.ts:58-69` — rejects non-finite/non-positive marks (`:62`), non-safe-integer/non-positive prices (`:63`), and anything outside `[max(1,floor(0.5×mark)), ceil(2×mark)]` (`:64-68`).
- It is called at `src/farmbench/tools/registry/advanced-systems.ts:507-518` before `sellSpotLot` at `:520`, returning `VALIDATION_ERROR` with the agreed price and market mark when the band fails. No ledger entry or lot consumption occurs on rejection.
- Caller `priceCents` is read only for reporting (`:519`, `:557-559`) and never passed to settlement; the band uses the session's agreed price (`:468,525`). [[lat.md/validity#Publication gates]]

## What is broken or missing for an AI agent

- The band multiples are module-private (`negotiation.ts:53-55`); they are disclosed only in the rejection result (`advanced-systems.ts:512-516`), not in `open_negotiation` or `get_negotiation_status` (stage 1).
- The band is checked against `marketPrice(market, marketCrop(lot.productId))` or lot book value per unit (`:503-506`), not against the session's `fairPriceCents`; a stale market mark can make an otherwise valid negotiated price fail, or let a high mark admit a price far above the session's fair value.
- Only `'cash'` settlement is supported (`:530`); there is no receivables or grade-adjusted channel for this tool.

## How to fix

- Publish the band from `open_negotiation` and `get_negotiation_status`; document that the mark is the current market price or lot book value.
- Optionally derive the band from the persisted session fair price and support an explicit `settlementAccount`/grade-adjusted path.

## Evidence

- `src/farmbench/engine/negotiation.ts:52-69`; `src/farmbench/tools/registry/advanced-systems.ts:503-531,557-559`; `tests/unit/tools/wave-c-coop.test.ts:91-103`. [[lat.md/events-markets#Markets and prices]]
- Probe availability: `--seed 1` blocked by EIO; band enforcement is source-verified.
