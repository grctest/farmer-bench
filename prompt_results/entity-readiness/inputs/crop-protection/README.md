# Crop protection (`crop protection SKUs`) entity audit

Single entity: crop-protection SKUs in `src/farmbench/catalog/data/products/crop_protection.json`.

## Verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged after re-verification)

- **Technical support: strong but partial.** Ordering, inventory-backed work orders, real inventory consumption at completion, label max-rate hard block, drift/scouting/resistance efficacy, PHI dockage, REI, plant-back, carryover and invariants are implemented and source-verified. Gaps: standard label mode is advisory for pollinator/wind, PHI is a downgrade not a gate, and an unlabeled SKU would silently skip rate/PHI checks.
- **Economic result: not established per SKU.** There is no per-product ROI or attributable economics; pest-pressure control feeds yield indirectly. Not probed at runtime.

Note: the prompt's `applySpray` premise is stale; live handlers are `createSprayWorkOrder` (`tools/registry-work-orders.ts:1790`) and `applySprayWorkOrder` (`engine/crop-operations.ts:1277`), with `resistanceFactorAfterSpray` in `engine/application-constraints.ts:1805`.

Fixed setup: seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**.

**Enhancement pass:** all 5 original findings were re-derived from current source and confirmed, and 2 new findings were added: **5/0/0/2** confirmed/corrected/invalidated/new. CP-01…CP-05 keep their line citations; NEW-01 covers litre rates published in `*LbPerAcre` label fields and NEW-02 covers the id-marker-based expired-stock gate.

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
