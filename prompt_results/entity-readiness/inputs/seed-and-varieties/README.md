# Seed and varieties (`seed-*` / variety ids) entity audit

Single entity: seed SKUs (`src/farmbench/catalog/data/products/seed.json`) and variety ids (`src/farmbench/catalog/data/varieties/varieties.json`).

## Verdict

Original verdict: **Partially functional** -> Enhanced verdict: **Partially functional**.

- **Technical support: partial.** Ordering, seed-lot identity, refuge/COD/strike gates, integer quantities, supplier lead, delivery, and planting from inventory are robust and source-verified. Variety ranking and trait resolution are wired, but the seed population only survives into `CropStand` as a `populationFactor`, and variety coverage is uneven across crops.
- **Economic result: not established.** No per-SKU or per-variety ROI is published; one seed cannot establish profitability. Not probed at runtime.

Fixed setup: seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**.

## Count corrections (source-verified)

The prompt says "15 `seed-*` SKUs" and "nine variety ids"; current source has **17** seed SKUs (`seed.json`) and **13** catalog varieties (`varieties.json:5-125`). See SV-01.

## Deliverables

- [stage-1-identity-and-catalog.md](stage-1-identity-and-catalog.md)
- [stage-2-purchase-and-inventory.md](stage-2-purchase-and-inventory.md)
- [stage-3-application-mechanics.md](stage-3-application-mechanics.md)
- [stage-4-best-and-worst-use.md](stage-4-best-and-worst-use.md)
- [stage-5-interaction-with-enterprise.md](stage-5-interaction-with-enterprise.md)
- [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md)
- [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md)
- [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Enhancement pass

Re-verified all 5 findings against current source: **3 confirmed / 2 corrected / 0 invalidated / 1 new** (Low: unused `varietyTraitRatings`). Runtime not re-probed.
