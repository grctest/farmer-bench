# 94 Stage 6 — Premium cutting and grading

| Gate | Evidence |
|---|---|
| Exposed | `harvest_field` (work-order path), `build_postharvest_line` (`crop-animal-expansion.ts:74`), `process_harvest_lot` (`:104`), `build_structure structureKind=flower_cooler` (`structures.ts:330-377`). |
| Reachable | Cut gate `flowerHarvestReady`: flowering stage + inside catalog window + cuts remaining (`flower-contract.ts:130-142`); catalog windows Jun–Sep ×4 cuts (`cut_flowers.json:6-15`), Jul–Sep ×3 (`sunflower_flowers.json:6-14`). |
| Executed | Flower completion branch (`crop-completion.ts:1399-1613`): cooling gate **queues** the harvest with stand intact when no serviceable cooler (`:1400-1431`); mints `FL-${order.id}` bunch lot (`:1492`), posts cut labour once per crop-year-cut (`postFlowerCutLabour`, `labor.ts:228`; caller `:1474`), resets stand between cuts / clears + history at final (`:1514-1544`). |
| Effective | Grade state-derived: `flowerHarvestGrade` thresholds 88/72/50 → florist_a/b/c/cull, minus infection/hail/frost/water/delay/heat (`flower-quality.ts:55-79`); snapshot on lot (`evaluateFlowerQuality:85-130`). AUD-02 heat: `FLOWERING_HEAT_RULES` has cut_flowers 30 °C / sunflower_flowers 32 °C (`timing-curves.ts:682-695`), routed by `floweringHeatGroup` (`crop-zones.ts:1490-1492`), applied in agronomy (`agronomy.ts:1741-1760`) and grading (`flower-quality.ts:59-66`). **Prompt still-open AUD-02 is resolved in current source.** |
| Postharvest | `processHarvestLot`: `flower_grading` line refuses non-ornamental (`postharvest.ts:458-460` `NON_ORNAMENTAL_LOT`), capacity kg/day converted by bunch net weight (0.8/1.2 lb), graded shelf `POSTHARVEST_GRADED_SHELF_LIFE_DAYS=7` (`:177,567`), graded id de-duplicated (`:539-547`), persisted flower grade preserved (`:558-563`). |
| Observable | Cooling queue notice names `hold_flowers` — see HI-A (actual enabling tool is `build_structure`). |

**Stage verdict: Partial** — loop live; HI-A only.
