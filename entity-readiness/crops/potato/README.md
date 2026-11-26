# FarmBench individual-entity audit — `potato` ("Potatoes")

Audit target: the single `potato` field crop, grown and marketed end to end by an agent through the public tool surface. Out of scope except where potatoes directly depend on them: livestock, bees, orchard, greenhouse, processing, employee management and other crops. This is a **source-first** audit: all findings were derived from current `src/` before consulting any prior audit; earlier reports were used only to preserve finding IDs and suggest probes, never to establish status.

## Persona / evidence policy

- Fixed seed: **1001** (audit-chosen analytical frame; **not** a published profitable reference seed and not a runtime result). Ruleset: `standard`. Opening: canonical standard opening (`CANONICAL_OPENING_ID`). Horizon: 365 days / 1 crop year; a second season is examined analytically for rotation/plow memory only.
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`; no full check chain; no live provider). Every material claim is labelled **source-verified**, **committed-artifact** (dated catalog JSON / reference artifact), **historical** (prior audits: IDs/probes only), or explicitly not re-probed. Source arithmetic can establish a defect or impossibility, never a successful run or a profitable season.
- Trace chain in every stage doc: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.

## Verdicts

- **Overall: Partially functional.** The potato life cycle has live, caller-independent engine paths for identity/seed, soil grading and trafficability, planting fitness/deadline voiding, N uptake/export, nightly blight pressure, crop-scoped machine gating, grading at harvest, contract fallback, graded settlement at every outlet, ledger/NAV and invariants. Material potato-specific gaps remain: no potato specialty programme, no PVY/blackleg model or blight-timing window, no cellar/cure condition control, a double nightly shrink on stored root lots, no potato replant/calibrated-planting entry, and advisory-only rotation/plow and early-harvest penalties.
- **Technical support: partially supported.** Source-verified live callers exist for the core chain; the gaps above are real and named per stage. Notably, `CONTRACT_GATED_CROPS`/`SPECIALTY_CROP_IDS` membership is live only through a generic forward contract and a 0.8 fallback, and `SPECIALTY_PROGRAMME_TERMS` has no potato row.
- **Economic viability: Not verifiable (source-only).** No fixed-seed dispatcher probe was authorized and the committed scripted reference contains no potato-specific driver path. Nothing here claims a runtime success or a profitable potato season; generic reference profitability does not establish this crop's economics.

## Index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity, catalog, discovery | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | Identity/seed/tuber profile load; guide generic; no potato specialty programme |
| 2 Site and soil | [stage-02-site-soil.md](stage-02-site-soil.md) | Soil/ph/trafficability/stone live; 3-yr rotation & plow are priced warnings |
| 3 Nutrition | [stage-03-nutrition.md](stage-03-nutrition.md) | Beta uptake/export live; 200 lb/ac target advisory in stress |
| 4 Weather and climate | [stage-04-weather-climate.md](stage-04-weather-climate.md) | GDD Celsius/blight live; no PVY/blackleg; blight spray window untimed |
| 5 Management practices | [stage-05-management-practices.md](stage-05-management-practices.md) | Interventions + crop-scoped machines gated; planter scope not gated |
| 6 Planting calendar | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | Day-140/0.7 void/7 °C gate live; calibrated tiers & potato replant absent |
| 7 Growth and monitoring | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) | Stand advance + blight observation live; generic stage ladder |
| 8 Harvest timing | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | Root path avoids grain moisture; late-harvest penalty live, early absent |
| 9 Harvest execution, grading | [stage-09-harvest-execution-grading.md](stage-09-harvest-execution-grading.md) | Scope/rollback/integer cwt/cure grade live; spurious grain test weight |
| 10 Sale economics by grade | [stage-10-sale-economics-grades.md](stage-10-sale-economics-grades.md) | Settled price across outlets; contract gate baked at harvest only |
| 11 Storage: rot and price | [stage-11-storage-spoilage-price.md](stage-11-storage-spoilage-price.md) | Cure/storability live; no cellar condition gate; double nightly shrink |
| 12 Unsellable / failed output | [stage-12-unsellable-failed-output.md](stage-12-unsellable-failed-output.md) | Fallback 0.8, sample/no-double-sale live; no dedicated cull/feed path |
| 13 Profit, invariants, repeatability | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) | Invariants/NAV live; economics not verifiable source-only |

- [findings-and-fixes.md](findings-and-fixes.md) — 1 Critical / 3 High / 5 Medium / 2 Low, each with exact fix and positive/negative regression scenarios.
- [verification.md](verification.md) — gate coverage, evidence classes, explicit non-claims and checklist.
