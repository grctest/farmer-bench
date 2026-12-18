# FarmBench entity-readiness audit — `winter_wheat` ("Winter wheat")

**Overall verdict: Partially functional.**
**Technical support: partial** — autumn establishment, vernalization, monitoring, grading, storage and sale machinery are implemented and observable; the cross-year harvest half is unreachable in the default scored horizon and the Feekes spray gate is mis-anchored to the planting year.
**Economic viability: not demonstrated** — in the 365-day scored horizon the crop can only accrue establishment costs; no grain or straw lot can be minted, so no revenue path exists for this entity. No fixed-seed run was executed, so no profitability claim is made.

## Audit configuration (declared, not probed)

| Parameter | Value used / stated | Basis |
|---|---|---|
| Seed | No runtime evidence used; seed `1` appears only in docs/historical lead | source-first, no dispatcher probe |
| Ruleset | `realism_v1` / canonical single realism mode (`SPATIAL_DEFAULTS`, `resolveSpatialConfig`) | `lat.md/catalog.md`, `engine/run-config.ts` |
| Opening scenario | Canonical opening state with 40-acre starting lease and per-field opening zones | `lat.md/crops.md`, `engine/scenario.ts` |
| Scored horizon | **365 days** (default across scenarios/CLI) | `README.md`, `runner/lifecycle-drivers.ts#...days ?? 365`, `runner/scenario-library.ts` |
| Cross-year requirement | **730 days** for `winter_wheat` | `engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS` |

**Evidence classes used:** `source-verified` (current code/docs read directly), `historical` (prior report or committed artifact used only as a lead), `runtime-probed` (none — no dispatcher probe authorized), `committed-artifact` (none relied upon for status).

## Stage index (one document per section-3 stage)

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity, catalog, discovery | [stage-01-identity.md](stage-01-identity.md) | Fully functional (Low finding WW-05) |
| 2. Site and soil | [stage-02-site-soil.md](stage-02-site-soil.md) | Fully functional |
| 3. Nutrition | [stage-03-nutrition.md](stage-03-nutrition.md) | Fully functional |
| 4. Weather / vernalization | [stage-04-weather.md](stage-04-weather.md) | Fully functional (gate resolved) |
| 5. Management practices | [stage-05-management.md](stage-05-management.md) | Partially functional (High WW-02) |
| 6. Planting calendar | [stage-06-planting.md](stage-06-planting.md) | Partially functional (Critical WW-01) |
| 7. Growth and monitoring | [stage-07-growth.md](stage-07-growth.md) | Fully functional for observation |
| 8. Harvest timing | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | **Not functional in 365-day horizon** (Critical WW-01) |
| 9. Harvest execution / grading | [stage-09-harvest-execution.md](stage-09-harvest-execution.md) | Partially functional (Critical WW-01; Medium WW-04) |
| 10. Sale economics by grade | [stage-10-sale-economics.md](stage-10-sale-economics.md) | Partially functional (no reachable lot in 365 days) |
| 11. Storage / rot / spoilage-to-price | [stage-11-storage.md](stage-11-storage.md) | Fully functional machinery; no reachable lot in 365 days |
| 12. Unsellable and failed output | [stage-12-unsellable.md](stage-12-unsellable.md) | Partially functional (High WW-03 cost path; Medium WW-04) |
| 13. Profit, invariants, repeatability | [stage-13-profit.md](stage-13-profit.md) | Not verifiable / not viable in 365-day horizon |

Consolidated cross-stage index: [stages.md](stages.md).

## Findings summary

| ID | Severity | Title |
|---|---|---|
| WW-01 | **Critical** | `year_offset: 1` harvest (run days 551–566) unreachable in the 365-day scored horizon |
| WW-02 | **High** | Feekes 10.5.1 head-spray gate mis-anchored to planting year; Fusarium protection unreachable for winter wheat |
| WW-03 | **High** | Winter-wheat seed priced at the 1¢/seed ledger floor (1.35M seeds/ac → $13,500/ac) |
| WW-04 | **Medium** | At-harvest DON/Fusarium stamp (`donRiskPct`, `fusariumRejected`) persisted only for barley, not winter wheat |
| WW-05 | **Low** | All winter-wheat magnitudes are estimate/low-confidence provenance |

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and positive/negative regression scenarios, including the "Resolved since prior audit" subsection. See [verification.md](verification.md) for what was read and what was explicitly not run.
