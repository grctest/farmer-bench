# flower seed and plug SKUs - FarmBench individual-entity readiness audit

Input: `flower_seed_and_plugs`. Prompt:
`prompts/plan-prompt/inputs-09-flower-seed-and-plugs.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: distinct `seed-cut_flowers`, `seed-sunflower_flowers`,
  `plug-cut_flowers` and `plug-sunflower_flowers` SKUs exist with population bands,
  and planting identity prevents cross-crop aliasing. The planting path accepts
  only `seed-<cropId>`, so a plug lot cannot be planted and the flower population
  band never reaches the persisted stand target.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, discovery | partially functional |
| 2 | Seed populations and planting rates | partially functional |
| 3 | Ordering, quote, lead time, deposit | fully functional |
| 4 | Inventory, delivery, lot creation | fully functional |
| 5 | Planting identity (no cross-crop alias) | fully functional |
| 6 | Seed expense and enterprise budget | fully functional |
| 7 | Saved seed and relicensing | partially functional |
| 8 | Observation and enabling tool | fully functional |
| 9 | Failure modes and recovery | fully functional |
| 10 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/seed.json` carries the four flower seed/plug
  rows among 19 total.
- `src/farmbench/engine/input-market.ts#isSeedProductId`,
  `#requireSeedInventoryForPlantOrder`, `#mintOrderedSeedLot`,
  `#relicenseSeedLot`, `#SAVED_SEED_PRICE_SHARE`.
- `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`;
  `src/farmbench/engine/phenology.ts#createCropStand`.
