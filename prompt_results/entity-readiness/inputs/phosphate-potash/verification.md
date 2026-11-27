# Verification — fertilizer-p2o5 / fertilizer-k2o input audit

## Scope

Single input `fertilizer-p2o5 / fertilizer-k2o`. Audit performed source-first; no source, test, config, catalog or `lat.md/` file was modified. Only this output folder was written.

## What was read (direct reads)

- Design docs: `lat.md/crops.md` (Nutrients and fertilizer; Soil amendments), `lat.md/catalog-domains.md`, `lat.md/enterprise-economics.md`, `lat.md/land-water.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, plus root `README.md`/`CHANGELOG.md`.
- Catalog/source: `catalog/data/products/fertilizer.json`, `catalog/data/products/soil_amendment.json`, `catalog/products.ts`, `catalog/schemas.ts`, `engine/fertilizer.ts`, `engine/soil.ts`, `engine/nutrient-timing.ts`, `engine/soil-amendments.ts`, `engine/input-market.ts`, `engine/crop-operations.ts`, `engine/crop-completion.ts`, `tools/registry/inputs.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-lime.ts`, `tools/registry/markets.ts`, `tools/registry/observability.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.json`, `engine/agronomy.ts`, `engine/nutrient-demand.ts`, `engine/observe-views.ts`, `engine/state/invariants.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/scoring.ts`.

## Verified vs not

- **Source-verified:** catalog identity/pricing, integer-quantity purchase, one-time cash/inventory settlement, nutrient/pH mutation, enterprise-effect consumers, tool rejection codes.
- **Runtime-probed:** none. No dispatcher probe, `bun test`, check chain or fixed-seed season was executed; no runtime success is claimed.
- Stale/absent symbols recorded: caller-declared expiry (no persisted lot expiry), no upper rate bound, unresolved `lime` ton unit, five (not one) soil amendments, over-advertised fallback schemas.

## Confidence

Structural/arithmetic claims are high-confidence source reads with exact citations. Guard-rail reachability (F-I1/F-I2) is source-derived from caller arguments. Economic viability is Not verifiable.
