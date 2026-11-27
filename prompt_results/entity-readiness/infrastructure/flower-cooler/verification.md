# Verification — flower cooler audit

## Scope

Single asset `flower_cooler`. Source-first audit; no source, test, config, catalog or `lat.md/` file modified. Only this output folder written.

## What was read (direct reads)

- Design docs: `lat.md/flowers.md`, `lat.md/crop-operations.md`, `lat.md/state-seams.md`, `lat.md/state-model.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/scheduler.md`, `lat.md/machinery-labor.md`, `lat.md/finance.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/navigation.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`, plus root `README.md`/`CHANGELOG.md`.
- Source: `engine/infrastructure-assets.ts`, `engine/infrastructure-service.ts`, `engine/scenario.ts`, `engine/state/storage-state.ts`, `tools/registry/infrastructure.ts`, `tools/registry/storage.ts`, `tools/registry/storage-logistics`, `engine/storage-logistics.ts`, `engine/drying.ts`, `engine/crop-quality.ts`, `engine/flower-quality.ts`, `engine/flower-contract.ts`, `engine/grade-discounts.ts`, `engine/market-sale-paths.ts`, `engine/agronomy.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/scoring-nav-helpers.ts`, `engine/machinery.ts`, `engine/state/invariants.ts`, `engine/tick.ts`, `tools/registry.ts`, `tools/registry-work-orders.ts`, `catalog/data/products/*`.

## Verified vs not

- **Source-verified:** absence of cooler kind/structure/capacity field; per-lot holding setpoints from catalog; live nightly flower decay; grade-to-price at every sale outlet; absence of enabling-tool gate, cooler cash/NAV/resale and cooler failure/weather path.
- **Runtime-probed:** none. No dispatcher probe, `bun test`, check chain or fixed-seed season was run; no success claim made.
- Stale/absent symbols recorded: `flower_cooler` (no kind), `bunchCapacity` (no field), cooler nightly caller (absent), enabling-tool gate (absent).

## Confidence

Absence findings are high-confidence: closed union types and caller searches cover the named symbols. Adjacent lot-decay/price claims are source-verified with exact citations. Economic viability is Not verifiable.
