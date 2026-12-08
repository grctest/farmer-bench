# Flower seed and plugs (`flower_seed_and_plugs`) — entity readiness audit

Fixed evidence setup: seed **42**, current ruleset, opening scenario **standard diversified farm**, horizon **365 days**. Runtime behaviour is **not re-probed** (no dispatcher probe authorized); findings are source-derived.

## Overall verdict: **Partially functional -> Partially functional** (unchanged after the enhancement pass)

- **Technical support: Partial.** Flower crops and `seed-*` flower SKUs exist and are plantable end to end (order → deposit/prepaid → delivery → named seed lot → plant-order seed gate → stand population → bunch-basis revenue). The `plug-*` SKUs are catalog-only and cannot feed a plant order, and the flower variety rows are catalog data that the engine's `VARIETIES`/`rankVarieties` path never reads (catalog variety selection does work).
- **Economic result: Not evidenced.** Every flower seed price, population band, yield and cost is `estimate/low`; no seed/season shows these inputs profitable. No runtime probe was run.

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: **5 confirmed, 2 corrected, 0 invalidated, 1 new** finding. F-09-03 re-graded High → Medium; NEW-01 (High) records a named-lot identity bypass on the zoned planting path. See [findings-and-fixes.md](./findings-and-fixes.md#enhancement-pass-summary).

## Index

| File | Covers section-3 stages |
| --- | --- |
| [stage-01-02-identity-population.md](./stage-01-02-identity-population.md) | 1 identity/catalog/discovery, 2 seed populations/planting rates |
| [stage-03-04-ordering-lot.md](./stage-03-04-ordering-lot.md) | 3 ordering/quote/lead/deposit, 4 inventory/delivery/lot creation |
| [stage-05-planting-identity.md](./stage-05-planting-identity.md) | 5 planting identity / no cross-crop alias |
| [stage-06-07-economics-savedseed.md](./stage-06-07-economics-savedseed.md) | 6 seed expense/enterprise budget, 7 saved seed/relicensing |
| [stage-08-10-observation-failure-repeat.md](./stage-08-10-observation-failure-repeat.md) | 8 observation/enabling tool, 9 failure modes, 10 profit/invariants/repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Findings ranked Critical/High/Medium/Low |
| [verification.md](./verification.md) | What was verified, queries, evidence classes |

## Headline findings

- **F-09-01 (High)** `plug-cut_flowers` / `plug-sunflower_flowers` are dead SKUs: `isSeedProductId` rejects them, `seedProductIdForCrop` only maps `seed-<crop>`, and no code understands the `cell` unit.
- **F-09-02 (Medium)** `isSeedProductId` prefix heuristic splits seed-vs-plug economics (deposit/restock fee, diversified-enterprise seed branch).
- **F-09-03 (Medium)** Flower variety rows exist in `catalog/data/varieties/varieties.json` but not in engine `VARIETIES`, so engine `varietiesForCrop('cut_flowers')` is empty and engine variety ranking is dead for flowers (catalog variety ids are still accepted at planting).
- **NEW-01 (High)** Zoned planting accepts any named `seedLotId` without crop-identity or unit checks (`registry-work-order-planting.ts:2064-2102,2119`; `input-market.ts:1383`).
- See [findings-and-fixes.md](./findings-and-fixes.md) for the full list, exact fixes and regression scenarios.
