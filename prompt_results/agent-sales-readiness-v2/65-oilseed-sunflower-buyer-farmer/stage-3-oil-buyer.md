# Stage 3 - Oil-manufacturer buyer

Is there a live oil buyer channel that quotes c/lb and pays cash, or does the lot fall to a
generic elevator bushel quote?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then
  `sell_direct {channel: "oil_crush", crop: "sunflower", quantity, lotId}` and compare the
  payable with the 25c/lb reference plus the 4% channel premium.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/catalog/data/markets/markets.json` - `oil_crush` channel
  (`crop_ids` includes sunflower, `unit_by_crop: {sunflower: "lb"}`, premium 4%, capacity
  500,000 lb, `buyer_contact_id` elevator staff).
- `src/farmbench/tools/registry/market-channels.ts:562-660` (channel unit and lot match),
  :1140-1235 (price and settlement), :441-460 (standing read).
- `src/farmbench/engine/direct-channels.ts#directSalePriceCents` :101-113.

## Verdict: works

- `oil_crush` is a real direct channel for sunflower, with its capacity unit declared as
  pounds via `unit_by_crop`, so `channelSaleUnit` resolves `lb` and a pounds lot matches.
- The price is the engine 25c/lb quote scaled by the channel premium and standing
  (`directSalePriceCents`), then grade-adjusted through `settledLotPriceCents`; cash is
  posted and the lot debited by `sellSpotLot`.
- The channel capacity is enforced (`directCapacityRemaining`), and the channel carries a
  buyer contact for standing.

No defect found in this stage.

Findings: none.
