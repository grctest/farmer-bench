# Stage 7 - Catalog and tools

**Question:** does `src/farmbench/catalog/data/markets/markets.json` load channel definitions
that `marketChannelsToolEntries` exposes?

**Verdict: yes, with gaps in what the tools can say about those channels.**

## What works

- `loadMarketCatalog` reads `data/markets/markets.json` and `parseMarketCatalog` validates it
  through the shared Ajv instance, checks duplicate channel ids, resolves every `crop_ids` entry
  against `CROP_IDS`, requires a sale channel for every crop, and enforces at least one delivery
  slot per channel (`src/farmbench/catalog/markets.ts`, lines 13-72).
- Nine channels ship: `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`,
  `florist_direct`, `flower_cull`, `oil_crush`, `food_hub`, `cover_mix_service`
  (`markets.json`, lines 15-189). **play-probe (seed 1):** all nine appear in
  `get_market_channels`.
- `marketChannelsToolEntries` is spread into `TOOL_REGISTRY`
  (`src/farmbench/tools/registry.ts`, import line 81, spread line 172), and contains
  `appeal_contract_default` (79), `get_market_standing` (80) and `sell_direct` (78)
  (`src/farmbench/tools/registry/market-channels.ts`, lines 265-1429). `get_market_channels` is
  registered through `quotesToolEntries` (`src/farmbench/tools/registry/quotes.ts`, lines
  1199+; `registry.ts` line 170).
- `sell_direct` resolves channels by id from the live catalog (`market-channels.ts:516-518`)
  and `get_market_channels` reads the same array (`quotes.ts:290`).

## What is broken or missing

1. **`direct_local` has no premium, no capacity and no labour** (`markets.json`, lines 63-74):
   `price_premium_pct`, `daily_capacity_units` and `labour_minutes_per_unit` are all absent. It
   is a direct channel that behaves like an unlimited, unpriced spot outlet, so "direct premium"
   is zero there by catalog omission rather than by engine decision.
2. **Channel crop scope is bypassed for animal products and finished goods.**
   `market-channels.ts`, lines 539-545: any livestock product or `processed_*` finished good is
   accepted by any `direct` channel, including `florist_direct` for eggs. The read tool still
   filters rows by `channel.crop_ids` (`quotes.ts:304-307`), so the agent cannot discover those
   channels for those products either.
3. **No direct quote tool.** The registry has `sell_direct` and `get_market_channels` only;
   `get_spot_quote` exists for spot (`quotes.ts:105-144`). Nothing pre-prices the standing-scaled
   premium.
4. **The readout cannot answer "what will I be paid".** As in stage 1, `effectivePremiumPct` is
   the headline (`quotes.ts:346`); standing is not on the row; `gateSatisfied` rows point at
   `sell_direct`.
5. **A phantom enabling tool sits in adjacent market reads.** `get_crop_guide` and
   `get_field_status` publish `enablingTool: 'sign_forward_contract'`
   (`src/farmbench/tools/registry/observability.ts`, lines 852 and 1977), and the shared
   `noContractRefusal` does too (`src/farmbench/engine/market-sale-paths.ts`, lines 108-116) -
   but the registered tool is `sign_marketing_contract`
   (`src/farmbench/tools/registry/markets.ts:437`). **play-probe (seed 1):** `get_crop_guide
   {cropId: "winter_wheat"}` and `{cropId: "oats"}` both returned
   `"enablingTool":"sign_forward_contract"`. `noticeEnablingTool` normalizes notices, not tool
   result data, so this reaches the agent unchanged. This matters directly to a direct-channel
   agent because `potato` and `pumpkin` are contract-strict: a direct sale without a forward
   contract is refused `NO_CONTRACT`, and `sell_direct` drops even the phantom hint (see stage 2 /
   findings F7).

## How to fix

- Give `direct_local` explicit terms (a premium and a capacity) or remove it from the direct
  channel set so `sell_direct` cannot treat it as an unlimited outlet.
- Enforce `channel.crop_ids` for livestock products and finished goods, or declare separate
  product-scope fields on the channel schema and expose them in `get_market_channels`.
- Register `get_direct_quote` (stage 1) and publish standing/effective premium.
- Rename every `sign_forward_contract` hint to `sign_marketing_contract`, including
  `market-sale-paths.ts#noContractRefusal`, `observability.ts:852` and `observability.ts:1977`;
  add an enabling-tool integrity check for tool-result hints (not only notices) so this cannot
  recur.
