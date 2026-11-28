# Stage — Identity, catalog and discovery (flower_seed_and_plugs)

Flower **seed** SKUs and target crops now resolve with validated price/units; there is still **no plug/tray SKU**. `isSeedProductId` narrows seed SKUs, not plugs.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Flower seed SKUs | seed.json: seed-cut_flowers, seed-sunflower_flowers | source-verified | present |
| Plug SKU | none in catalog/data/products/* | source-verified | absent |
| Target crops | schemas.ts#CROP_IDS; #FLOWER_CROP_IDS (68) | source-verified | present |
| Catalog schema | products.ts#ProductCatalogSchema (177) | source-verified | present |

## End-to-end trace

- **Public tool/action:** `order_input` for flower seed SKUs.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Catalog load validates price/units; `isSeedProductId` (input-market.ts).
- **Engine mutation:** None at identity stage.
- **Scheduler/Night:** n/a
- **Persisted state/invariants:** Catalog reference data.
- **Observation:** n/a
- **Ledger/NAV:** None.

## Related findings

- F-01 (no plug SKU); F-05 (prompt premise stale).

## Resolved / now-fixed since prior audit

**Resolved / now-fixed (source-verified):** (1) flower **seed** SKUs exist — `seed-cut_flowers` and `seed-sunflower_flowers` (seed.json, counted this re-run) — so the prompt's premise 'no flower seed SKUs' is stale; (2) flower **population rows now exist** — `SEED_POPULATION_BANDS.cut_flowers` (30k–80k) and `.sunflower_flowers` (12k–35k) at seed-populations.ts:168-177, and both crop JSONs publish `seeds/ac` rates with final-stand fractions, so `seedPopulationForCrop` resolves for both. The 'no population rows' portion of stale F-03 is closed; the stand-consumer portion remains open. (3) Flower crops are admitted by `CROP_IDS`/`FLOWER_CROP_IDS` (schemas.ts:68). Plug SKUs and flower varieties are still absent.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
