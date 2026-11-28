# FarmBench individual-entity audit — `flower_seed_and_plugs`

**Entity under audit.** flower_seed_and_plugs. Narrow scope; other systems in scope only where a direct dependency exists.

**Bottom line (source-verified).** Flower seed SKUs, target crops and population rows now exist (prompt premise partly stale), and ordering/lot/identity/settlement are live. Gaps: no plug/tray SKU, no flower varieties, no persisted stand population, and no flower-specific saved-seed rule.

## Persona / evidence policy

Fixed seed **1001** (analytical frame), ruleset `standard`, opening canonical, horizon 365 days / one crop year; second-season comparison analytic only. No claim that seed 1 or a scripted reference proves the entity.
- Source-first: current `src/` read directly; no `plans/`/`deferred/`, no `bun test`, check chain or live provider.
- Labels: **source-verified** (current `src/`), **committed-artifact** (dated reference only), **runtime-probed** (none — no operator authorization), **historical** (prior reports, never proof).
- No runtime success claimed; source-only can establish a defect or impossibility, not dispatcher success.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: source-supported.**
- **Economic results: not verifiable (source-only).**

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| Identity, catalog and discovery | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | Flower **seed** SKUs and target crops now resolve with validated price/units; there is still **no plug/tray SKU** |
| Seed populations and planting rates | [stage-02-seed-populations-planting-rates.md](stage-02-seed-populations-planting-rates.md) | Population rows and per-unit rates are **now present** and resolve, but no flower variety rows exist and the population … |
| Ordering, quote, lead time and deposit | [stage-03-ordering-quote-lead-deposit.md](stage-03-ordering-quote-lead-deposit.md) | Ordering from source truth is live: `supplierQuotedUnitPriceCents`, `macroAdjustedUnitPriceCents`, `bulkDiscountCents`, … |
| Inventory, delivery and lot creation | [stage-04-inventory-delivery-lot-creation.md](stage-04-inventory-delivery-lot-creation.md) | `mintOrderedSeedLot` creates a uniquely identified lot with persisted quantity, crop identity and price; cancellation ro… |
| Planting identity: no cross-crop alias | [stage-05-planting-identity-no-cross-crop-alias.md](stage-05-planting-identity-no-cross-crop-alias.md) | `requireSeedInventoryForPlantOrder` binds a lot to the requested crop; `isSeedProductId`, `refugeOrderGate` and `relicen… |
| Seed expense and the enterprise budget | [stage-06-seed-expense-enterprise-budget.md](stage-06-seed-expense-enterprise-budget.md) | `seedCostCentsPerAcre`, `cropEconomicIndicators`, `provenanceGaps` and `grossRevenueCentsPerAcre` derive expense/revenue… |
| Saved seed and relicensing | [stage-07-saved-seed-and-relicensing.md](stage-07-saved-seed-and-relicensing.md) | `SAVED_SEED_PRICE_SHARE=0.3` and `relicenseSeedLot` are live, and the generic `LICENSE_REQUIRED`/`SEED_LICENSE_REQUIRED`… |
| Observation and the enabling tool | [stage-08-observation-and-enabling-tool.md](stage-08-observation-and-enabling-tool.md) | `buildObservation` and `availableToolsForState` disclose on-order/inventory seed, lead time and crop identity; the plant… |
| Failure modes and recovery | [stage-09-failure-modes-and-recovery.md](stage-09-failure-modes-and-recovery.md) | Guards for unknown SKU, insufficient cash, stock cap/supplier constraint, deposit-without-delivery, cancellation, wrong-… |
| Profit, invariants and repeatability | [stage-10-profit-invariants-repeatability.md](stage-10-profit-invariants-repeatability.md) | Lot identity, inventory and seed expense persist across ticks/years; bunch-basis revenue is distinct from bushels |

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regression pairs, resolved items.
- [verification.md](verification.md) — symbol/live-caller table, evidence classes, non-claims.
