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

## Enhancement pass

Re-verified source-only on the enhancement pass (no dispatcher probe, no model provider, no `bun test`, no lat CLI).

- **Re-verified:** FF-01 (no flower refs in `state/nav.ts`/`scoring.ts`), FF-02 (`labor.ts:249-271` reasons; `crop-completion.ts:1605-1626` fallback), FF-04 (`storage.ts:1348-1390`; `crop-quality.ts:1253-1264`), FF-05 (`specialty-contracts.ts:1019-1021`), FF-06 (`crop-completion.ts:1570`), FF-07 (`enabling-tool-aliases.ts:4`; `observe-alerts.ts:2293`; `hold_produce` refuses ornaments).
- **Corrected:** FF-03's cooler gate is real but only on whole-field completion (`crop-completion.ts:1445-1477`); the zoned path (`crop-zone-commit.ts:488`) has no cooler gate.
- **New:** NEW-01 - the zoned flower harvest also skips `postFlowerCutLabour`, so the flower cut-labour posting and its PPE/shift-cap gate do not run there (the scheduler still records generic operator hours at `scheduler/index.ts:1449-1459`).
- **Could not verify:** runtime behaviour and economics; no run authorized.
- **Grep/read queries used:** `flower|ornamental` in `state/` and `scoring.ts`; `flowerCoolingGate|postFlowerCutLabour|COOLING_REQUIRED`; `flowerCutHoursValueFactor|flowerCutHoursForAcres`; `workerSkillFactor`; `floweringHotDays`; `packagingState|packaged`; `harvestZone(`; reads of `crop-completion.ts:1420-1669`, `labor.ts:150-314`, `crop-zones.ts:1060-1179`, `crop-zone-commit.ts:420-539`, `flower-quality.ts:30-254`, `storage.ts:1320-1390,2495-2564`, `enabling-tool-aliases.ts`, `specialty-contracts.ts:1000-1049`, `lat.md/flowers.md`.
- **Evidence classes:** source-verified for every re-check; no committed-artifact or runtime-probed claim added.
