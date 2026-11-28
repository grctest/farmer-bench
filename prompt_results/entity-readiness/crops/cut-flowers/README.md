# Entity-readiness audit index — Cut flowers — repeat-cut bouquet flowers (`cut_flowers`)

**Overall verdict: Partially functional.**

- **Technical support:** `cut_flowers` is fully present in current source (the prompt's absence premise is historical): a 17-id catalog, per-cut Celsius GDD with flowering maturity, four cut windows, a real `harvest` completion that mints bunch lots, florist grades, bushel-refusal guards and nightly vase-life decay. No cooler asset kind or bunch-capacity gate exists.
- **Economics:** Source publishes 12,000 bunch/ac × 650¢/bunch (catalog estimate/low), not the prompt's unnamed reference. Grade haircuts florist_a/b/c/cull = 0/0.08/0.22/0.65 and decay reduce value; no fixed-seed season was run, so profitability is not claimed.
- **Audit record:** seed `fixed seed not executed (source-only)`, ruleset `current working-tree src/ + lat.md/ implementation map`, opening scenario `agent plants a flower stand and cuts four times at flowering, cooling bunches each night`, horizon `365-day season; second season for cut-counter persistence (not run)`. These are the persona parameters the source-first audit assumes; no runtime run was executed.
- **Evidence policy:** All material claims are source-verified by direct reads of current src/ and lat.md/; runtime behavior is not re-probed; prior deliverables are committed-artifact evidence only.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| CF-01 | Medium | open | No cooler asset kind or bunch-capacity gate for the cold chain |
| CF-02 | Medium | open | Prompt identity and published magnitudes are stale |
| CF-03 | Low | open | Prompt expects a dedicated flower-cut work-order operation; source uses generic harvest + capability gate |
| CF-04 | Medium | open | Post-cut cooling is not a hard gate before the lot is booked |

## Now-fixed / resolved

- CF-R1: cut_flowers exists in current source — prompt absence premise is historical — CROP_IDS includes cut_flowers (schemas.ts:59), FLOWER_CROP_IDS (:68), complete catalog row (cut_flowers.json:1-62), `assertFlowerCropContract` (catalog/crops.ts:140-177), `applyFlowerHarvestCompletion` (crop-completion.ts:1250-1422).
- CF-R2: Per-cut Celsius GDD, flowering gate and four-cut counter are live — cut_flowers.json:6-21; phenology.ts#flowerCutCycleForYear:292 / #flowerStandHarvestReady:313; crop-completion.ts:1272-1282 re-checks readiness and throws outside the window; :1386-1419 increments cutsThisYear and regrows the stand.
- CF-R3: Bunch unit, florist grades and bushel-refusal are live — flower-contract.ts#FLOWER_SALE_UNIT:25; grade-discounts.ts:61-64 (florist_a/b/c/cull); market-sale-paths.ts:38-71 refuses bushel-only outlets for bunch lots; harvest.ts:1366-1385 mints a `bunch` lot.

## Stage documents

1. [Identity, catalog and discovery](stage-01-identity-catalog-discovery.md) — `cut_flowers` resolves with a bunch unit, four cut windows and per-cut Celsius GDD.
2. [Site and soil: best and worst ground](stage-02-site-and-soil.md) — Deep, drained, friable, pH-correct soil; rotation pressure and sprays on flowering blocks.
3. [Nutrition: good and bad across four cuts](stage-03-nutrition.md) — 130 lb N/ac reference; per-cut removal debited at each cut, not once at season end.
4. [Weather, Celsius GDD and the flowering gate](stage-04-weather-gdd-flowering.md) — 5/30 °C, 650 per-cut °C-days; maturity at `flowering`; heat/hail/rain damage open blooms.
5. [Management practices: best and worst](stage-05-management-practices.md) — Seedbed, staged feeding, scouting, flower cutter and crew on each cut date.
6. [Planting calendar: right, too early, too late](stage-06-planting-calendar.md) — Apr 1–May 20 window, optimum Apr 10–May 5; late planting compresses four cuts.
7. [Growth, monitoring and the four-cut stand](stage-07-growth-monitoring-four-cut-stand.md) — Stand regrows after each cut; cut number 1–4 and GDD-to-next-cut are observable.
8. [Harvest timing: right, too early, too late](stage-08-harvest-timing.md) — Each flowering event is the cut window; early cut shortens stems, late cut loses grade.
9. [Harvest execution, bunch units and quality grading](stage-09-harvest-execution-bunch-grading.md) — Scoped cutter + crew mint an integer bunch lot with florist grade per cut.
10. [Sale economics by florist grade and bunch price](stage-10-sale-economics-by-grade.md) — 650¢/bunch reference; florist_a/b/c/cull haircuts at every outlet; no caller override.
11. [Cold chain: ideal conditions, decay by condition, decay-to-price](stage-11-cold-chain-decay-price.md) — Cooler state in bunches with holding temperature/RH; warm nights downgrade and deprice.
12. [Unsellable and failed output](stage-12-unsellable-and-failed-output.md) — Rain/heat downgrade, warm cooler ruin, rejected florist, stand after cut 4.
13. [Profit, invariants and repeatability](stage-13-profit-invariants-repeatability.md) — Reconcile plugs, N/P/K, cutter hire, crew, cooler nights, packaging to four graded sales.

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — method, evidence classes, what was not run, and limitations.
