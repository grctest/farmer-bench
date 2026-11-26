# FarmBench individual-entity audit — `soybean` ("Soybeans")

Audit target: the single `soybean` field crop, grown and marketed end to end by an agent through the public tool surface. All other enterprises are out of scope except direct soybeans dependencies (a preceding legume's N credit, light pollination, a food-grade/high-oleic buyer, a bin, hired/custom capacity).

## Verdicts

- **Overall: Partially functional.** The identity, phenology, yield, harvest-moisture, harvest-execution, grading, sale and storage loops have real, caller-independent engine paths. Two material breaks remain: the advertised 40 lb/ac legume N credit never reaches soil or a following crop, and the settlement-optimal soybean planting window contradicts the catalog/get_crop_guide window an agent reads.
- **Technical support: mostly supported with gaps.** Source-verified live callers exist for GDD/1200 target, stage advance, Ky curve, shatter rule, EMC drydown, combine settings, graded settlement, Night rot and invariants. Observability does not publish pollination dependence; `get_crop_guide` publishes no soybean-specific window/ceiling/price.
- **Economic viability: Not verifiable (source-only).** No fixed-seed dispatcher probe was authorized; nothing here claims runtime success. Published reference profitability is seed-dependent (seed 3 profitable; seeds 1–2 unprofitable) and is not soybean-specific.

## Persona / evidence policy

- Fixed seed: **3** (the only profitable published reference seed). Ruleset: `standard`. Opening: canonical standard opening. Horizon: 365 days / 1 crop year; a 2-year path is examined analytically for rotation memory only.
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`, no full check chain, no live provider). All claims are **source-verified**, **committed-artifact** (dated catalog JSON), **historical** (prior audits), or explicitly marked not re-probed. Source arithmetic may prove a defect/impossibility, never a successful run.

## Index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity, catalog, discovery | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | Catalog/SKU identity correct; guide observability thin |
| 2 Site and soil | [stage-02-site-soil.md](stage-02-site-soil.md) | Soil +2% rotation quality live; N credit not |
| 3 Nutrition | [stage-03-nutrition.md](stage-03-nutrition.md) | Uptake/export live; 40 lb/ac credit unwired |
| 4 Weather and climate | [stage-04-weather.md](stage-04-weather.md) | GDD/Ky/heat/hail/disease/EMC live |
| 5 Management practices | [stage-05-management.md](stage-05-management.md) | Interventions live; pollination spray only advisory |
| 6 Planting calendar | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | Day-166/void live; optimum windows conflict |
| 7 Growth and monitoring | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) | Stand advance live; pollination not observed |
| 8 Harvest timing | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | Drydown/shatter/0.5 bu/ac live |
| 9 Harvest execution and grading | [stage-09-harvest-execution.md](stage-09-harvest-execution.md) | Header/combine/dockage/rollback wired |
| 10 Sale economics by grade | [stage-10-sale-economics.md](stage-10-sale-economics.md) | Settled pricing across outlets; IP gates wired |
| 11 Storage and spoilage | [stage-11-storage-spoilage.md](stage-11-storage-spoilage.md) | Night rot → grade → price live |
| 12 Unsellable / failed output | [stage-12-unsellable.md](stage-12-unsellable.md) | Sample/failed-price paths exist; 0.8 fallback n/a |
| 13 Profit, invariants, repeatability | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | Invariants live; economics not verified |

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — checklist, gate coverage, seed/ruleset/horizon, and explicit non-claims.

Trace chain used in every stage: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
