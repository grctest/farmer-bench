# Stage 7 — Catalog and tool wiring

## Scope

Is there a flower-cull product and a compost feedstock record in the catalog, and are the
disposal tools exposed and routed — or is the cull branch dead data with the nearest
owner being the existing manure/compost path?

## Status

**Dead/missing.** The `flower_cull` sale channel exists in the catalog but is
gateSatisfied=false and self-blocked. There is no flower-cull product, no compost
feedstock record, and no dedicated disposal tool. The nearest owner is the herd-manure
compost path.

## Probe

- Seed: `--seed 1`.
- Commands:
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe2.ts`
    (scenario `market_channels_readout`)
  - `bun /tmp/flower_audit_probe.ts` (scenarios `compost_feedstock_seed1`,
    `cull_channel_after_cooler_seed1`)
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe3.ts`
    (scenario `collect_waste_flower_duty`)
- Observed (seed 1):
  - `get_market_channels` lists `flower_cull` (`crop_ids: ["cut_flowers",
    "sunflower_flowers"]`, `capacity_unit: "bunch"`, `accepted_grades: ["cull"]`,
    `effectivePremiumPct: -30`, `remainingCapacity: 900`) with
    `gateSatisfied: false` and
    `gateRefusal: { authority: "food-safety", reason: "channel accepts only unsound lot grades", enablingTool: "get_quality_schedule" }`.
  - The only flower crops in the catalog are `cut_flowers` and `sunflower_flowers`; no
    `flower_cull` product id exists. The only "compost" product is the soil amendment
    (`catalog/data/products/soil_amendment.json`), not a cull feedstock.
  - `manage_manure` `case 'pile'` has no `lotId` / `feedstockSpeciesId` input
    (`VALIDATION_ERROR` for extra args).
  - `collect_waste` rejects `duty: "flower_cull"` with the eleven allowed generic duties.
- `markets.json` lines 118–133 hold the `flower_cull` channel definition.

## Source symbols inspected

- `src/farmbench/catalog/data/markets/markets.json` (`flower_cull` lines 118–133;
  `florist_direct` lines 100–116)
- `src/farmbench/catalog/data/products/soil_amendment.json` (only `compost`)
- `src/farmbench/engine/direct-channels.ts#CULL_GRADE` (54), `#channelAcceptsGrade`
  (63), `#isCullChannel` (76)
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` (499)
- `src/farmbench/tools/registry/quotes.ts#get_market_channels` (~330–405)
- `src/farmbench/tools/registry/manure-storage.ts#manage_manure` (308)
- `src/farmbench/tools/registry/operations.ts#collect_waste` (231)
- `src/farmbench/tools/registry/community.ts#donate` (1415)
- `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` (695)
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` lines 1696–1702 (prompt-60
  reference lens = corn priced proxy) and 730–747 (`marketLens` builds `corn` `CF-LOT`)
- `lat.md/flowers.md#Ornamental flower enterprise#Markets and settlement`
- `lat.md/environmental-systems.md#Environmental systems#Manure storage and valorization`

## What works

- The `florist_direct` and `flower_cull` channel definitions load and are routed to
  `sell_direct`; capacity, unit and accepted-grade helpers are live.
- `manage_storage action=hold_flowers` and `build_structure flower_cooler` are exposed
  and route the cooler gate.
- The manure/compost tool (`manage_manure`) is live for herd feedstock.

## What is broken / missing

- `flower_cull` is dead data: advertised, then refused by `lotConsumptionBlock` (F1).
- No flower-cull product, no compost feedstock record, no flower-cull waste duty, no
  dedicated disposal tool (F2, F3, F8).
- The only other cull-flower surface is a read-only dashboard helper
  (`src/_astro/src/game/flower-cull-tray.ts#flowerCullActions`), which merely filters
  existing actions containing `cull|dispose|sell|direct`; it does not add an agent tool or
  a disposal route.
- The prompt-60 reference lens is a `corn` market proxy, not a flower cull lens (F9).

## Fix

Decide the cull product model (a `flower_cull` product or a disposal action on
`cut_flowers`), add the catalog records and a `flower_cull` waste duty, and wire
`buildCompostPile` / disposal. Replace the proxy lens with a real cut-flower cull lens.
