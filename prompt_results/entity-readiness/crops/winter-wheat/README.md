# Winter wheat (`winter_wheat`) - individual-entity readiness audit

- **Prompt:** `prompts/plan-prompt/crops-04-winter-wheat.md`
- **Entity:** `winter_wheat` ("Winter wheat"), the only crop with `vernalization_included: true` and the only crop with a `year_offset: 1` harvest window.
- **Evidence base:** source-only audit of the current tree; no runtime probe was authorized. Every claim is labelled `source-verified`, `committed-artifact`, `runtime-probed` or `historical`.
- **Repository state:** heavily refactored tree; prompt citations were re-derived against current symbols (see `verification.md`).

## Overall verdict

**Partially functional -> Partially functional (unchanged by the enhancement pass).**

Enhancement pass: 24 findings across the report re-verified (24 confirmed / 0 corrected / 0 invalidated / 0 new). The Critical cluster (WW-C01 zoned vernalization bypass, WW-C02 zoned harvest settlement bypass, WW-01 year-offset horizon) and the High cluster (WW-H01 insurance, WW-H02 zone invisibility, WW-H04 straw, WW-H05 zoned window, WW-H06 zoned coverage) all reproduce against current source. Details in `findings-and-fixes.md` (Enhancement pass summary) and `verification.md`.

- **Technical support: Partially functional.** The catalog identity, the whole-field phenology (vernalization scaling + flowering gate), harvest settlement (moisture, sprout, Fusarium, combine loss, straw lot, nutrient export) and the storage subsystem are substantial and live. But the shipped opening field always carries zones, and the zoned plant/advance/harvest path bypasses vernalization, photoperiod, stress channels, the harvest date window, final-planting coverage and the winter-wheat quality/risk settlement (`WW-C01`, `WW-C02`). The cross-year harvest is also outside the default 365-day horizon and needs a 730-day run (`WW-01`).
- **Economic result: Not established.** No runtime probe was performed, so no profitability claim is made. Source-derived: with the default 365-day season (`src/farmbench/season/manager.ts:9`) an autumn-planted winter wheat incurs costs in year one and can only realize revenue at absolute days 492-507 in year two - structurally cost-only within that horizon. At the catalog ceiling the gross grain value would be `80 bu/ac x 600c/bu x 40 ac = $19,200` (arithmetic only, not a forecast). Winter wheat cannot be insured, has no straw outlet, and its seed SKU is a provisional 1-cent-per-seed floor.

## Stage matrix

| Stage | Verdict | Key evidence |
|---|---|---|
| 1. Identity, catalog and discovery | Partially functional | Catalog row complete and unique (`winter_wheat.json`); straw lot minted but not sellable (WW-H04); no wheat specialty programme (WW-L02) |
| 2. Site and soil: best/worst ground | Partially functional | Soil class/pH/compaction/stone priced on the field path; zone path hardcodes `soilClassMultiplier: 1` and skips pH (WW-C01); no heave model (WW-M06) |
| 3. Nutrition | Partially functional | 90 lb/ac catalog reference published; beta uptake and harvest export live on the field path; zone stands draw/export nothing (WW-C01) |
| 4. Weather and vernalization | Partially functional | Field stand: chill credited, GDD scaled, flowering hard-gated. Zone stand: none (WW-C01). No Fusarium alert for wheat (WW-H03) |
| 5. Management practices | Partially functional | Seedbed/downforce/plate/mulch/final-planting factors on the whole-field path; absent in zone commit (WW-H06); no-till till refusal works |
| 6. Planting calendar | Partially functional | Window/optimum/day-290/slopes live; void factor whole-field only; prevented-planting insurance unreachable (WW-H01); needs a 730-day horizon (WW-01) |
| 7. Growth and monitoring | Partially functional | Field stand advances across Day 365; zone stands never vernalize and are not published (WW-C01, WW-H02) |
| 8. Harvest timing | Partially functional | Whole-field window + moisture + sprout; zoned path has no date window, moisture or sprout (WW-H05, WW-C02) |
| 9. Harvest execution and grading | Partially functional | Whole-field grading/straw/nutrients; zone harvest is a reduced lot (WW-C02) |
| 10. Sale economics by grade | Partially functional | One settlement authority across outlets; no `direct_csa` for wheat, no wheat protein/DON, no straw outlet (WW-M01, WW-H04) |
| 11. Storage and spoilage-to-price | Partially functional | Storage/logistics fully wired (prep, mixing, heating, aeration, dryer, bin entry); zone lots carry no moisture/storage quality so rot cannot price them (WW-C02) |
| 12. Unsellable and failed output | Partially functional | Shared refusal/cap/disposal works; severe gate unreachable on zone lots; wheat has no DON refusal (WW-M01) |
| 13. Profit, invariants, repeatability | Partially functional; economics not established | Boundary/invariants neutral; 730-day support advertised but not runtime-probed; no wheat scenario ships |

## Top findings

1. **WW-C01 (Critical)** - Zoned winter-wheat stands never vernalize and are harvested on raw GDD. `src/farmbench/engine/crop-zones.ts:653-693` (`advanceZoneTick`), `704-708` (`isZoneMature`).
2. **WW-C02 (Critical)** - Zoned harvest settlement bypasses moisture, sprout, Fusarium, combine loss, straw and nutrient export. `src/farmbench/engine/crop-zone-commit.ts:433-580`, `src/farmbench/engine/crop-zones.ts:991-1200`.
3. **WW-01 (Critical, prior)** - `year_offset: 1` harvest falls outside the default 365-day horizon; 730 days required. `src/farmbench/engine/run-config.ts:103-115`, `src/farmbench/season/manager.ts:9`.
4. **WW-H01 (High)** - Winter wheat cannot be insured, so the day-290 prevented-planting path is unreachable. `src/farmbench/engine/calibrated-finance.ts:134-210`, `src/farmbench/tools/registry/insurance.ts:233-248`.
5. **WW-H02 (High)** - Zone stands are invisible to `get_field_status`/`get_observation` (stage, vernalization, population, stress). `src/farmbench/tools/registry/observability.ts:640-1052`, `src/farmbench/engine/observe-views.ts:721-745`.

Full list with fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-site-soil.md](stage-02-site-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather-vernalization.md](stage-04-weather-vernalization.md)
- [stage-05-management-practices.md](stage-05-management-practices.md)
- [stage-06-planting-calendar.md](stage-06-planting-calendar.md)
- [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md)
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md)
- [stage-09-harvest-execution-grading.md](stage-09-harvest-execution-grading.md)
- [stage-10-sale-economics.md](stage-10-sale-economics.md)
- [stage-11-storage.md](stage-11-storage.md)
- [stage-12-unsellable-failed.md](stage-12-unsellable-failed.md)
- [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md)

Method and limits: [verification.md](verification.md).
