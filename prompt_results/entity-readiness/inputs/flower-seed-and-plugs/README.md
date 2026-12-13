# Flower seed and plugs (`flower_seed_and_plugs`) - entity readiness audit

Fixed evidence setup: seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; all claims are source-derived unless labelled.

## Overall verdict: **Partially functional**

- **Technical support: Partial.** The two flower crops have real catalog ids, four distinct seed/plug SKUs, population bands, distinct varieties, a crop-scoped planting-identity gate (`seed-<cropId>`), seed ordering with a disclosed deposit, delivery into a unique lot, and at-most-once seed expense. The plug half of the entity is not usable: `plug-*` SKUs are purchasable but no plant or transplant path consumes them, and their `cell` unit has no population conversion.
- **Economic result: Not evidenced.** Prices are `estimate/low`, and no fixed-seed 365-day season was run.

## Index

| File | Stage |
| --- | --- |
| [stage-01-identity-catalog-discovery.md](./stage-01-identity-catalog-discovery.md) | 1 identity, catalog and discovery |
| [stage-02-seed-populations.md](./stage-02-seed-populations.md) | 2 seed populations and planting rates |
| [stage-03-ordering-quote-lead-deposit.md](./stage-03-ordering-quote-lead-deposit.md) | 3 ordering, quote, lead time and deposit |
| [stage-04-inventory-delivery-lot.md](./stage-04-inventory-delivery-lot.md) | 4 inventory, delivery and lot creation |
| [stage-05-planting-identity.md](./stage-05-planting-identity.md) | 5 planting identity: no cross-crop alias |
| [stage-06-seed-expense-budget.md](./stage-06-seed-expense-budget.md) | 6 seed expense and enterprise budget |
| [stage-07-saved-seed.md](./stage-07-saved-seed.md) | 7 saved seed and relicensing |
| [stage-08-observation-enabling-tool.md](./stage-08-observation-enabling-tool.md) | 8 observation and the enabling tool |
| [stage-09-failure-modes.md](./stage-09-failure-modes.md) | 9 failure modes and recovery |
| [stage-10-profit-invariants-repeatability.md](./stage-10-profit-invariants-repeatability.md) | 10 profit, invariants and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | Evidence classes, queries, and what was not verified |

## Headline findings

| ID | Severity | Finding |
| --- | --- | --- |
| FLW-01 | High | `plug-cut_flowers`/`plug-sunflower_flowers` are purchasable but unusable: the plant gate only matches `seed-<cropId>`, `isSeedProductId` rejects `plug-`, the transplant system never draws plug inventory, and the `cell` unit has no population conversion. |
| FLW-02 | Medium | The flower population bands are advisory only: `seedPopulationForCrop` sets a stand target only for canola; flowers reach `createCropStand` with a caller-supplied (or absent) target population. |
| FLW-03 | Medium | The saved-seed/relicensing path is crop-agnostic: flower SKUs can be ordered at the 0.3 saved-seed share and relicensed with no flower/hybrid guard. |
| FLW-04 | Low | Plug ids fall outside `isSeedProductId`, so a cancelled plug order pays no seed cancellation fee and seed-lot options do not apply, yet the order still mints a seed-lot record. |
| FLW-05 | Low | Economics not evidenced: flower seed/plug prices are `estimate/low` and no fixed-seed season exists. |

Counts: 0 Critical / 1 High / 2 Medium / 2 Low, all **source-verified** except FLW-05's economic claim (**needs-runtime**).
