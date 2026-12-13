# Stage 7 - Catalog and tools

Does `src/farmbench/catalog/data/markets/markets.json` load channel definitions
that `marketChannelsToolEntries` exposes?

## What works

- `loadMarketCatalog` reads `data/markets/markets.json` and validates it
  (`src/farmbench/catalog/markets.ts:5-17`), and the bundle carries
  `markets: bundle.markets` into the tool context
  (`src/farmbench/catalog/loader.ts:377`, `429`). `parseMarketCatalog` rejects
  duplicate channel ids and unknown crop ids (`markets.ts:29-48`).
- The catalog contains the direct/CSA/food-hub records with premiums, caps,
  labour, units, accepted grades and the certification gate
  (`markets.json:64-177`): `direct_local`, `direct_csa`, `florist_direct`,
  `flower_cull`, `oil_crush`, `food_hub`.
- `marketChannelsToolEntries` (`src/farmbench/tools/registry/market-channels.ts:264`)
  is spread into the registry (`src/farmbench/tools/registry.ts:172`) and
  exposes `sell_direct` (`market-channels.ts:465`), `get_market_standing`
  (`market-channels.ts:441`) and `appeal_contract_default`
  (`market-channels.ts:268`); `get_market_channels` is exposed by
  `quotesToolEntries` (`src/farmbench/tools/registry/quotes.ts:1199-1203`).
- `sell_direct` reads channels from `context.catalog.markets.channels`
  (`market-channels.ts:515-517`), so the catalog is authoritative.

## What is broken or missing

- **Channel `delivery_slots` are not enforced.** `sell_direct` only has the
  coarse tool phase `M/A/E` (`market-channels.ts:468`); it never compares
  `state.clock.phase` with `channel.delivery_slots` (`markets.json:68,90,105,122,138,167`).
  By contrast `schedule_delivery` enforces slots through
  `deliveryWithinHours` (`src/farmbench/tools/registry/logistics.ts:1319-1329`,
  `270`). An agent can sell to an afternoon-only CSA buyer at 6am with no
  rejection, so the catalog delivery terms are decorative.
- **`buyer_contact_id` is ignored by `sell_direct`.** `florist_direct`,
  `flower_cull` and `oil_crush` declare `buyer_contact_id: "elevator-staff"`
  (`markets.json:111,127,144`) but standing is keyed by the channel id
  (`buyer-standing.ts:33-37` maps only the literal `elevator-staff`). The
  contact is therefore not the standing authority the catalog implies.
- **`channel_type: "contract"` is accepted by `sell_direct`.**
  `cover_mix_service` is a `contract` channel with no sale outlet
  (`markets.json:178-188`), yet `sell_direct` admits any `contract` channel
  (`market-channels.ts:525-537`); the cover-mix crop has a null price and is
  refused later by `settledLotPriceCents`
  (`src/farmbench/engine/market-sale-paths.ts:600-614`), so the agent gets a
  generic unsellable refusal instead of a clear "no sale outlet".
- **No tool lists channels from `marketChannelsToolEntries` itself.** The
  channel read lives in a different registry file (`quotes.ts`), so the
  file-local contract ("market channels tools") does not contain its own read.

## How to fix

1. In `sell_direct` compare `phaseDeliverySlot(state.clock.phase)` against
   `channel.delivery_slots` (reuse `deliveryWithinHours`,
   `logistics.ts:270`) and return `OUT_OF_HOURS` with the next slot.
2. Either use `channel.buyer_contact_id` as the standing key in
   `sell_direct` (pass it to `getBuyerStanding`/`recordBuyerSale`) or remove the
   field from direct channels so one identity is authoritative.
3. Restrict `sell_direct` to `channel_type: 'direct'` and give `cover_mix`
   its own service path, or add an explicit `NO_SALE_OUTLET` refusal for
   contract channels without a settlement path.
