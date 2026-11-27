# FarmBench individual-entity audit — `dry_bean` ("Dry beans")

Audit target: the single `dry_bean` field crop, grown and marketed end to end by an agent through the public tool surface. All other enterprises are out of scope except direct dry-bean dependencies (shared Sclerotinia with sunflower, a combine/grain header, a dryer, a bin, a buyer, hired capacity). This is a source-first audit: findings were derived from current `src/` before consulting any prior audit; earlier reports were not used to establish status.

## Verdicts

- **Overall: Partially functional.** The dry-bean life cycle has live, caller-independent engine paths for identity, soil, planting, stand advance, harvest moisture/grading, combine loss, graded sale settlement, Night storage shrink, ledger/NAV and invariants. Four material dry-bean-specific breaks remain: the `storage_sensitive` flag has no live reader, the advertised 35 °C drying-air ceiling is not enforced (heat damage starts at 60 °C and is caller-controlled), the shared sunflower↔dry-bean Sclerotinia pathogen is not modeled, and humidity/leaf-wetness disease pressure never reaches dry-bean harvest settlement (corn/soybean only).
- **Technical support: mostly supported with dry-bean-specific gaps.** Source-verified live callers exist for 1100 °C-day GDD at 10/30 °C, 105,000 seeds/ac + 0.875 stand, day-170 final planting + 0.7 void factor, 60 lb/bu test weight, 16–22% harvest moisture, dry-matter-conserving drying, integer-pound lots, grade/settled-price across outlets, severe-moisture rejection, wet-bin and mycotoxin risk, bin prep and Night shrink, double-entry ledger and state invariants. Observability is thin: `get_crop_guide` is a generic bulletin that publishes none of the dry-bean-specific windows, price, drying ceiling or pathogen warning.
- **Economic viability: Not verifiable (source-only).** No fixed-seed dispatcher probe was authorized, and the published scripted reference driver contains no `dry_bean` path. Nothing here claims a runtime success or a profitable dry-bean season; generic reference profitability does not establish this crop's economics.

## Persona / evidence policy

- Fixed seed: **3** (the only profitable published reference seed; `docs/reference/scripted-year-baseline.json` seeds 1–3 = −2,103,118 / −2,968,792 / +431,722 cents). Ruleset: `standard`. Opening: canonical standard opening. Horizon: 365 days / 1 crop year; a second season is examined analytically for rotation memory only.
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`; no full check chain; no live provider). Every material claim is labelled **source-verified**, **committed-artifact** (dated catalog JSON / reference artifact), **historical** (prior audits: IDs/probes only), or explicitly not re-probed. Source arithmetic may establish a defect or impossibility, never a successful run.
- Trace chain in every stage: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.

## Index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity, catalog, discovery | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | Identity/seed/grain profile correct; guide generic; `storage_sensitive` flag dead |
| 2 Site and soil | [stage-02-site-soil.md](stage-02-site-soil.md) | Soil/ph/trafficability live; sunflower Sclerotinia memory absent |
| 3 Nutrition | [stage-03-nutrition.md](stage-03-nutrition.md) | Uptake/export live; 40 lb/ac target conflicts with 126 kg/ha uptake baseline |
| 4 Weather and climate | [stage-04-weather-climate.md](stage-04-weather-climate.md) | GDD Celsius/heat/frost/hail live; Ky and disease pressure partial for dry bean |
| 5 Management practices | [stage-05-management-practices.md](stage-05-management-practices.md) | Interventions/calibration live; fungicide window advisory-only |
| 6 Planting calendar | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | Day-170/0.7 void/replant live; window published only in catalog |
| 7 Growth and monitoring | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) | Stand advance + forecasts live; generic `grain_fill` stage name |
| 8 Harvest timing | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | Moisture/drydown/dock live; Sep–Oct window advisory, not a gate |
| 9 Harvest execution, grading | [stage-09-harvest-execution-grading.md](stage-09-harvest-execution-grading.md) | Combine/header/test-weight/integer lots/rollback wired |
| 10 Sale economics by grade | [stage-10-sale-economics-grades.md](stage-10-sale-economics-grades.md) | Settled price across outlets; 0.8 fallback n/a for dry bean |
| 11 Storage: rot and price | [stage-11-storage-spoilage-price.md](stage-11-storage-spoilage-price.md) | Night shrink → grade → price live; 35 °C ceiling unenforced |
| 12 Unsellable / failed output | [stage-12-unsellable-failed-output.md](stage-12-unsellable-failed-output.md) | Sample/severe-moisture paths live; no double-sale |
| 13 Profit, invariants, repeatability | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) | Invariants live; dry-bean economics not verifiable |

- [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical / 4 High / 6 Medium / 3 Low, each with exact fix and positive/negative regression scenarios.
- [verification.md](verification.md) — gate coverage, evidence classes, explicit non-claims and checklist.
