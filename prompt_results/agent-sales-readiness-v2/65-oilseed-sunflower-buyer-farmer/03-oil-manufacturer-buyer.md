# Stage 3 — Oil-manufacturer buyer

Question: is there a live oil buyer channel that quotes ¢/lb and pays cash, or does the
lot fall to a generic elevator bushel quote?

## What works

- `oil_crush` is a real catalog channel: `channel_type: direct`, `crop_ids: ["sunflower"]`,
  `capacity_unit: "lb"`, `unit_by_crop: { sunflower: "lb" }`, 500,000 lb/day capacity,
  4% premium, two delivery slots (`src/farmbench/catalog/data/markets/markets.json`,
  sunflower oil-manufacturer entry).
- `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:466-468`) resolves the
  channel and enforces crop scope at `:541-542` (`!channel.crop_ids.includes(crop)`),
  so the oil buyer is reachable for sunflower and unreachable for other crops.
- Pricing is unit-aware: `channelSaleUnit` resolves the per-crop unit before the bushel
  default (`lat.md/marketing-channels.md#Direct channels`), and `directSalePriceCents`
  hands the channel price to `settledLotPriceCents`, so standing is applied once.
- The alternative elevator outlet is bu-based: `haul_load` refuses a non-`bu` lot
  (`src/farmbench/tools/registry/logistics.ts:970`), so the oil buyer is not competing
  with a mispriced bushel quote for the same pound lot.

## Gaps

- The oil buyer shares the generic `elevator-staff` buyer contact
  (`markets.json`, four occurrences), so there is no distinct oil-manufacturer standing
  or reputation: the same counterparty authority prices the elevator and the oil crush.
- The 4% premium is a flat channel constant with no oil-price index behind it.

## Fix

- Give `oil_crush` its own `buyer_contact_id` (and reputation key) so standing is a real
  per-buyer signal.
- If the premium is meant to follow an oil price, bind it to a catalog price index rather
  than a literal.

Symbols inspected: `markets.json`; `market-channels.ts`; `direct-channels.ts`;
`logistics.ts`; `market-sale-paths.ts#settledLotPriceCents`.
