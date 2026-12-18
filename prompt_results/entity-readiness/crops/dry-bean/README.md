# dry_bean — FarmBench individual-entity readiness audit

Entity: `dry_bean` ("Dry beans"). Prompt: `prompts/plan-prompt/crops-10-dry-bean.md`.
Re-run of a prior audit; all findings below are re-derived from **current** source.
Prior report files were treated as historical leads only.

## Persona / configuration record

| Field | Value |
|---|---|
| Fixed seed | `1` (declared; **not** runtime-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical `standard` |
| Horizon | 365 days / 4 phases (1,460 ticks) |
| Live provider / LLM API | none |
| Fixed-seed dispatcher probe | **skipped** (no operator authorization); runtime behaviour not re-probed |

## Verdict

- **Overall: Partially functional**
- **Technical support:** the dry-bean life cycle is source-live end to end — catalog identity/seed, soil and rotation-Sclerotinia, 40 lb N uptake, 10/30 °C GDD, crusting/heat/water gates, planting calendar + day-170 deadline, stand staging, harvest moisture/dock, grade settlement across outlets, Night storage rot, and unsellable-lot fallback all have named handlers, engine mutations and persisted state. One **High** observation defect remains: `get_crop_guide` advertises a 60 °C drying-air ceiling for dry beans while the engine enforces 35 °C.
- **Economic viability: not established.** No fixed-seed 365-day dry-bean run was executed (tests and dispatcher probes are forbidden here); the 2,000 lb/ac × 35¢ reference is a catalog illustration, not realised revenue. Technical support and economic viability are reported separately.

## Stage index (section 3)

All stages carry an evidence matrix and the complete E/R/X/F/O/S/P trace.

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | fully functional | [stage-01-identity.md](stage-01-identity.md) |
| 2 | Site and soil (best/worst ground) | fully functional | [stage-02-site-soil.md](stage-02-site-soil.md) |
| 3 | Nutrition (good/bad) | fully functional | [stage-03-nutrition.md](stage-03-nutrition.md) |
| 4 | Weather and climate (good/bad) | fully functional | [stage-04-weather.md](stage-04-weather.md) |
| 5 | Management practices (best/worst) | fully functional | [stage-05-management.md](stage-05-management.md) |
| 6 | Planting calendar (early/late) | fully functional | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) |
| 7 | Growth and monitoring | fully functional | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) |
| 8 | Harvest timing (early/late) | fully functional | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) |
| 9 | Harvest execution and grading | fully functional | [stage-09-harvest-grading.md](stage-09-harvest-grading.md) |
| 10 | Sale economics by grade | fully functional | [stage-10-sale-economics.md](stage-10-sale-economics.md) |
| 11 | Storage, rot and spoilage-to-price | **partially functional** (High finding) | [stage-11-storage.md](stage-11-storage.md) |
| 12 | Unsellable and failed output | fully functional | [stage-12-unsellable.md](stage-12-unsellable.md) |
| 13 | Profit, invariants, repeatability | source-supported settlement; economics **not verifiable** | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Gate key

**E**xposed · **R**eachable · **E**xecuted · **E**ffective · **O**bservable/recoverable · **S**ettled/durable · **P**repeatable/economical. A stage is "fully functional" only when all applicable gates pass. "P" is reported as *not verified* wherever a runtime 365-day probe would be required — source derivation can prove impossibility but cannot prove a dispatcher path succeeds.

## Source anchors (source-verified)

- `src/farmbench/catalog/data/crops/dry_bean.json` — GDD 10/30/1,100, 105,000 seeds/ac, 0.875 stand, 2,000 lb/ac ceiling, 35¢/lb, N reference 40, `storage_sensitive`.
- `src/farmbench/catalog/data/grain-handling.json#dry_bean` — typical 16–22%, ideal 15–16%, safe 15%, severe gate 22%, 60 lb/bu, "Keep drying air below 35 C."
- `src/farmbench/engine/drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` = 35, `#maxDryingAirTempCForCrop`, `#cropHeatDamageShare`.
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` lines 1025–1026 — final-stand fraction now applied to realised yield for **all** crops, including dry bean.
- `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` — `sclerotinia` shared with sunflower; `#cropQualityRefusal`, `#dryBeanDockCentsPerLb`.
