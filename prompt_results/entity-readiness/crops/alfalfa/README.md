# Entity-readiness audit index — Alfalfa (perennial forage) (`alfalfa`)

**Overall verdict: Partially functional.**

- **Technical support:** A per-cut perennial stand with stand-age decay, four harvest months, null N fields, forage grading and hay moisture handling all have live callers; published magnitudes (decay rate, base price) disagree with the prompt.
- **Economics:** The 6 t/ac × 20,000¢/t figure in the prompt is stale; source publishes 15,000¢/t. Stand-age, rain and bale-moisture effects reach grade/value, but no fixed-seed season was run, so profitability is not established.
- **Audit record:** seed `fixed seed not executed (source-only)`, ruleset `current working-tree src/ + lat.md/ implementation map`, opening scenario `agent establishes one pH-correct alfalfa stand and cuts it across months 5, 6, 8, 9`, horizon `365-day season; multi-year stand-age checks assumed over 3 seasons (not run)`. These are the persona parameters the source-first audit assumes; no runtime run was executed.
- **Evidence policy:** All material claims are source-verified by direct reads of current src/ and lat.md/; runtime behavior is not re-probed; prior deliverables are committed-artifact evidence only.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| AF-01 | Medium | open | Stand-age decay is 12%/year in source, 8%/year in the prompt |
| AF-02 | Medium | open | Base price is 15,000¢/t in catalog, 20,000¢/t in the prompt |
| AF-03 | Low | open | Published day-250 deadline is non-RMA; no alfalfa prevented-planting policy |
| AF-04 | Medium | open | Stand-age decay reaches the hay quality overlay but wet-baling combustion is advisory in the paths read |

## Now-fixed / resolved

- AF-R1: Per-cut GDD, null N fields and 0.5 stand fraction load — alfalfa.json:4-9 (5/30 °C, 1,000 per_cut), :11-35 (17.5 lb/ac, 0.5 stand, 25 L/ha), :40-44 (6 t/ac, null N credit), :84 (null N reference); CROP_IDS schemas.ts:57.
- AF-R2: Establishment and +2% preceding-legume quality are live — `alfalfaEstablishmentFactor` is called at crop-completion.ts:961; `refinedRotationQualityFactor` multiplies by 1.02 after soybean/alfalfa/cover_mix (crop-quality.ts:606-611); weed pressure -0.05 at :1406.

## Stage documents

1. [Identity, catalog and discovery](stage-01-identity-catalog-discovery.md) — `alfalfa` loads with per-cut GDD, four harvest months, null N and 0.5 stand.
2. [Site and soil: best and worst ground](stage-02-site-and-soil.md) — pH-correct, drained, trafficable ground; rotation 3 with preceding-alfalfa +2% bonus.
3. [Nutrition: good and bad](stage-03-nutrition.md) — Null N credit/reference: no invented N bill; P/K uptake and removal still work.
4. [Weather and climate: good and bad](stage-04-weather-and-climate.md) — 5 °C gate; per-cut heat, rain on windrow, water stress and crusting.
5. [Management practices: best and worst](stage-05-management-practices.md) — Prepared seedbed, correct population, forage cutter, conditioning before baling.
6. [Planting calendar: right, too early, too late](stage-06-planting-calendar.md) — Aug 10–Sep 10, no optimum; day 250 advisory deadline.
7. [Growth and monitoring](stage-07-growth-and-monitoring.md) — Planted → establishment → vegetative → bud → bloom → dormancy, repeated per cut.
8. [Harvest timing: right, too early, too late](stage-08-harvest-timing.md) — Four cuts; 20–30% field moisture, 14–16% ideal, 15–18% safe band.
9. [Harvest execution and quality grading](stage-09-harvest-execution-and-quality-grading.md) — Crop-scoped cutter, 6 t/ac, US No.1 ≥0.85 / No.2 ≥0.7 / sample.
10. [Sale economics by quality grade](stage-10-sale-economics-by-quality-grade.md) — 15,000¢/t source quote; every outlet pays persisted grade; no caller price.
11. [Storage: ideal conditions, rot by condition, spoilage-to-price](stage-11-storage-and-spoilage.md) — Bale at 14–16%; 22%+ combustion hazard is a hard rejection.
12. [Unsellable and failed output](stage-12-unsellable-and-failed-output.md) — Downgraded cut, wet bale, rejected buyer or aged stand must not mint cash.
13. [Profit, invariants and repeatability](stage-13-profit-invariants-repeatability.md) — Reconcile four cuts, seed, lime, P/K, baling, freight to graded sales and NAV.

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — method, evidence classes, what was not run, and limitations.
