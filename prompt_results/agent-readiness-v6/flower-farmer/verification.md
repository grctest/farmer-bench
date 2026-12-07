# Verification — cut-flower farmer

Setup: seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed** (no dispatcher probe authorized; no `bun test`, no check chain, no model provider).

## What was verified (source-first)
- Flower identity and units: `FLOWER_CROP_IDS`, `FLOWER_SALE_UNIT`, `FLOWER_YIELD_UNIT`, `FLOWER_GRADES`, `FLOWER_STEMS_PER_BUNCH`, `FLOWER_NET_WEIGHT_LB_PER_BUNCH` in `src/farmbench/engine/flower-contract.ts:16-62` and `src/farmbench/catalog/schemas.ts:59-71`.
- Repeat-cut lifecycle and readiness gate: `flower-contract.ts#flowerHarvestReady`, `#createFlowerCuttingState`, `FlowerCuttingState`.
- Harvest settlement: `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion:1368-1660` (cooler gate, `FL-` lot, reset/clear, labour).
- Quality and Night decay: `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#advanceFlowerQuality`, `#persistedFlowerSaleGrade`; `src/farmbench/engine/crop-quality.ts:1232-1320`.
- Heat rule: `FLOWERING_HEAT_RULES` rows for both flower ids (`timing-curves.ts:682-695`) and `floweringHeatGroup` (`crop-zones.ts:1507-1509`).
- Cooler asset and gates: `infrastructure-assets.ts:344-362`, `#flowerCoolingGate`, `#flowerCoolerCapacityGate`, `storage.ts#holdFlowers`.
- Markets: `markets.json:100-149` (`florist_direct`, `flower_cull`, `oil_crush`), `direct-channels.ts`, `market-sale-paths.ts#settledLotPriceCents`, `#bushelOnlyLotBlock`.
- Specialty florist programme: `specialty-contracts.ts:1010-1038`.
- Cross-checks: `transplants.ts#TRANSPLANT_CROPS:51-60`, `bees.ts:641-646`, `varieties.json` flower rows, `seed-populations.ts:168-176`, `value-added-processing.ts:166-193`.

## What was not verified
- Runtime dispatcher success for any tool (no probe authorized).
- Economic profitability of any fixed seed.
- Actual 365-day terminal state, NAV movement, or year-boundary behavior.
- Calibration of flower prices/capacities (catalog is `estimate`/`low`).

## Search queries (scoped)
- `grep FLOWER_CROP_IDS|FLOWERING_HEAT_RULES|FLOWER_COOLER_CAPITAL_CENTS in src/farmbench`
- `grep cut_flowers|sunflower_flowers in src/farmbench/**/*.ts`
- `grep holdFlowers|holdingMode|hold_flowers in src/farmbench`
- `grep applyFlowerHarvestCompletion|flowerHarvestReady|postFlowerCutLabour|flowerEnterpriseBudget in src/farmbench`
- `grep flower|bunch|ornamental in src/farmbench/engine/state/nav.ts` → no matches (basis for FF-01).
- `grep florist_direct|flower_cull in catalog/data/markets/markets.json`

## Evidence summary
| Class | Count | Examples |
|---|---|---|
| source-verified | 11 findings-level claims | FF-01..FF-07, resolved items |
| committed-artifact | 0 | none consulted |
| runtime-probed | 0 | not authorized |
| historical | prompt notes | "still open" notes treated as leads only |

## Stale-reference check
Prompt notes claiming "no flower crop id, no bunch unit, no cooler, no florist channel" and "AUD-02 still open" are **stale**: current source implements all of them and routes the flower heat rule. They are leads, not findings.
