# Stage 7 — Catalog and tool wiring

Question: are the `sunflower` crop record, oilseed handling profile and ornamental
`sunflower_flowers` product actually loaded and routed, or is the bunch channel only a
hypothetical label?

## What works

- Both crop ids are in the closed `CROP_IDS` union (`src/farmbench/catalog/schemas.ts`),
  and each has a catalog file and a handling profile
  (`src/farmbench/catalog/data/crops/sunflower.json`,
  `src/farmbench/catalog/data/grain-handling.json:226-234` for oilseed,
  `:316-337` for ornamental).
- `markets.json` loads through `loadMarketCatalog`
  (`src/farmbench/catalog/markets.ts`) and the bundle assembly resolves channel crop ids
  against the crop catalog (`lat.md/catalog-domains.md#Products, markets, and finance`),
  so a typo in `crop_ids` fails load rather than silently disconnecting a channel.
- The tools are registered: `sell_direct` (`market-channels.ts:466`), `sell_spot`
  (`markets-tool-sell-spot.ts`), `sell_forage` (`markets.ts:697`), and the oil channel is
  reachable through `sell_direct`.

## What is broken for an AI agent

- **The elevator channels advertise a crop they cannot haul.** `spot_elevator` and
  `coop_contract` list `sunflower` (`markets.json`), but `haul_load` refuses any lot whose
  unit is not `bu` (`src/farmbench/tools/registry/logistics.ts:970`), and sunflower is a
  pounds lot. An agent that reads the channel list and books a load hits a unit refusal;
  worse, `settle_elevator` reads per-bushel line items and would misprice a pound lot if it
  ever got through (`lat.md/marketing-channels.md#Unit-aware crop sale routing` warns
  exactly this for weight-unit lots).
- There is no loader cross-check that a channel's `unit_by_crop` agrees with the crop's
  authoritative quote unit (`markets.ts#MARKET_PRICE_UNITS`), so the catalog can express a
  contradictory pair without failing bundle assembly.

## Fix

- Remove `sunflower` from bushel-only elevator/coop channel rows, or add a per-crop unit
  and make the haul path honour it.
- Add a bundle-assembly check: for each `unit_by_crop` entry, the declared unit must equal
  `marketPriceUnit(crop)`; and for bushel-only destinations the crop must be a `bu` crop.

Symbols inspected: `schemas.ts#CROP_IDS`; `catalog/markets.ts`; `markets.json`;
`market-channels.ts`; `markets.ts#MARKET_PRICE_UNITS`, `#marketPriceUnit`; `logistics.ts`.
