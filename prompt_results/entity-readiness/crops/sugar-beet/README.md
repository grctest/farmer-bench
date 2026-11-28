# Entity-readiness audit index — Sugar beets (`sugar_beet`)

**Overall verdict: Partially functional.**

- **Technical support:** The coop-only root-crop loop is largely wired: catalog, 1,550 GDD stand advance, 4 °C gate, sugar/tare grading, clamp holding clock and crop-scoped lifter all have live callers. The realised-price upside and two cited helper paths are defective/stale.
- **Economics:** The 35 t/ac × 4,800¢/t figure is a provisional paper gross (catalog provenance estimate/usda_nass, low confidence). The 0.75–1.2 value factor is persisted but payable cash is capped at the graded market quote; no 365-day seed was run, so crop profitability is not established.
- **Audit record:** seed `fixed seed not executed (source-only; no operator authorization for a dispatcher probe)`, ruleset `current working-tree src/ + lat.md/ implementation map`, opening scenario `agent converts one field to a coop-contract sugar-beet season with clamp storage`, horizon `365-day season; second season assumed for rotation checks only (not run)`. These are the persona parameters the source-first audit assumes; no runtime run was executed.
- **Evidence policy:** All material claims are source-verified by direct reads of current src/ and lat.md/; runtime behavior is not re-probed; prior deliverables are committed-artifact evidence only.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| SB-01 | High | open | Value-factor upside above the graded coop quote cannot reach cash |
| SB-02 | Medium | open (partially resolved) | Prompt cites private/renamed storability symbols; public wrapper now exists |
| SB-03 | Low | open | Silent 14-day clamp fallback when a root profile is missing |
| SB-04 | Low | open | Published final planting day 130 is non-RMA, not an insurance deadline |

## Now-fixed / resolved

- SB-R1: Catalog identity, seed and specialty contract are live — `CROP_IDS` includes `sugar_beet` (schemas.ts:56), catalog row is complete (sugar_beet.json:1-104), 55,000 seeds/ac and 0.65 stand (:33-39), 1,550 °C-days at 4.4 °C base (:4-9), coop 4,800¢/t (:64-68); `CONTRACT_GATED_CROPS` includes sugar_beet (timing-curves.ts:993) with `contractSettlementMode`/0.8 fallback (:1027-1036).
- SB-R2: Clamp holding clock and spoilage are live — `rootHoldingWindowStatus` (:353-377) and `rootHoldingAlerts` (:379+) read the persisted 20-day catalog window; `advanceStoredCropQuality` (:1005+) degrades persisted lot quality; sugar-beet overlay persists sugar/tare/storability (crop-quality.ts:829-855).

## Stage documents

1. [Identity, catalog and discovery](stage-01-identity-catalog-discovery.md) — sugar_beet resolves at 55,000 seeds/ac, 1,550 GDD, 4.4 °C base, coop-only.
2. [Site and soil: best and worst ground](stage-02-site-and-soil.md) — Deep, stone-free, drained ground is required; rotation interval 3 and pathogen pressure are live.
3. [Nutrition: good and bad](stage-03-nutrition.md) — N reference 150 lb/ac; excess late N lowers sucrose; uptake/settlement move N/P/K.
4. [Weather and climate: good and bad](stage-04-weather-and-climate.md) — Celsius GDD, crusting, waterlogging, ET deficit, heat, hail and hard frost are the weather risks.
5. [Management practices: best and worst](stage-05-management-practices.md) — Seedbed, calibration, defoliation schedule and crop-scoped lifter are the practice gates.
6. [Planting calendar: right, too early, too late](stage-06-planting-calendar.md) — Mar 25–Apr 30 window, optimum Apr 1–20, 4 °C gate and day-130 deadline.
7. [Growth and monitoring](stage-07-growth-and-monitoring.md) — Planted → emergence → vegetative → root bulking → mature across 1,550 GDD.
8. [Harvest timing: right, too early, too late](stage-08-harvest-timing.md) — Sep 20–Nov 15 window; 75% root moisture; 10–30 day clamp; early/late penalties.
9. [Harvest execution and quality grading](stage-09-harvest-execution-and-quality-grading.md) — Scoped lifter, integer tonnes, US No.1/No.2/sample, persisted grade/value.
10. [Sale economics by quality grade](stage-10-sale-economics-by-quality-grade.md) — 4,800¢/t coop contract; grade discounts and value factor at every outlet; no caller price.
11. [Storage: ideal conditions, rot by condition, spoilage-to-price](stage-11-storage-and-spoilage.md) — Clamp 10–30 days with frost protection; warm/wet and frozen clamps rot faster.
12. [Unsellable and failed output](stage-12-unsellable-and-failed-output.md) — Coop-gate failure, downgrade, freeze or rejection must not mint cash or double-sell.
13. [Profit, invariants and repeatability](stage-13-profit-invariants-repeatability.md) — Reconcile seed/N/lime/defoliation/fuel/freight/insurance/custom work to graded sale and NAV.

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — method, evidence classes, what was not run, and limitations.
