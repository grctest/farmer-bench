# Entity-readiness audit index — Ornamental/sunflower cut flowers (`sunflower_flowers`)

**Overall verdict: Partially functional.**

- **Technical support:** `sunflower_flowers` is a distinct 17th catalog id with bunch units, 3 cut windows, fs25_boosted pollination and a live bloom-stage cut gate. No oilseed bushel/test-weight/self-heating alias was found (correct). The shared Sclerotinia seam is now wired. No cooler asset or bunch-capacity gate exists.
- **Economics:** Source publishes 5,400 bunch/ac × 900¢/bunch, not an oilseed 25¢/lb or bushel price. Pollination response reaches bloom/stem quality; no fixed-seed run was executed.
- **Audit record:** seed `fixed seed not executed (source-only)`, ruleset `current working-tree src/ + lat.md/ implementation map`, opening scenario `agent plants an ornamental block, books a hive at bloom, cuts stems in 3 windows and holds them cool`, horizon `365-day season; second season for Sclerotinia carry-over (not run)`. These are the persona parameters the source-first audit assumes; no runtime run was executed.
- **Evidence policy:** All material claims are source-verified by direct reads of current src/ and lat.md/; runtime behavior is not re-probed; prior deliverables are committed-artifact evidence only.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| OS-01 | Medium | open | No cooler asset kind or bunch-capacity gate; warm-held stems price only after decay |
| OS-02 | Low | open | Source name/cut count differ from the prompt identity |
| OS-03 | Low | open | Per-bunch processing aliases exist for flowers but no processing line is in scope |

## Now-fixed / resolved

- OS-R1: sunflower_flowers exists and is distinct from oilseed sunflower — CROP_IDS schemas.ts:60; FLOWER_CROP_IDS :68; sunflower_flowers.json:1-61 (category flowers, bunch unit, fs25_boosted pollination); SEED_BUSHEL_CROP seed-populations.ts:89-98 excludes both flower ids.
- OS-R2: Shared Sclerotinia rotation seam is now wired — ROTATION_PATHOGEN_HOST_GROUPS includes `sunflower_flowers: "sclerotinia"` alongside sunflower and dry_bean (crop-quality.ts:1310-1312); `rotationPathogenPressure` (:1358-1385) treats them as one host group. Prior omission resolved.
- OS-R3: Pollination boost is a live quality mechanic, not a notice — bees.ts:525-530 maps sunflower_flowers to fs25_boosted sensitivity; agronomy.ts:899-909 canonicalPollinationFactor at flowering; bees.ts:892+ bloom-overlap accounting.

## Stage documents

1. [Identity, catalog and discovery — distinct from oilseed](stage-01-identity-distinct-from-oilseed.md) — A separate `sunflower_flowers` row with bunch units and fs25_boosted pollination resolves.
2. [Site and soil: best and worst ground](stage-02-site-and-soil.md) — Well-drained trafficable block; shared Sclerotinia pressure penalises susceptible successors.
3. [Nutrition: good and bad](stage-03-nutrition.md) — 95 lb N/ac reference; stem-cut removal on a stem/bunch basis, not oilseed 2,200 lb/ac test weight.
4. [Weather, pollination and the bloom gate](stage-04-weather-pollination-bloom.md) — Celsius 6.7/38 °C, 720 per-cut GDD; fs25_boosted pollination changes bloom/stem quality.
5. [Management practices: best and worst](stage-05-management-practices.md) — Warm seedbed, hive density, scouting, flower cutter with crew at bloom grade.
6. [Planting calendar: right, too early, too late](stage-06-planting-calendar.md) — May 1–Jun 15 window, optimum May 10–30; late bloom risks heat and the frost tail.
7. [Growth and monitoring](stage-07-growth-and-monitoring.md) — Stand advances to bloom; pollination status, stem outlook and next tool are observable.
8. [Harvest timing: the bloom cut window](stage-08-harvest-timing.md) — Too early = short tight heads; too late = seed set, petal shatter, heat/rain damage.
9. [Harvest execution, stem/bunch units and quality](stage-09-harvest-execution-and-grading.md) — Cutter + crew mint an integer bunch lot with florist grade; no bushel/lb conversion.
10. [Sale economics by florist grade and bunch price](stage-10-sale-economics-by-grade.md) — 900¢/bunch source price; no 25¢/lb oilseed price or bushel conversion.
11. [Cold chain: ideal conditions, decay by condition, decay-to-price](stage-11-cold-chain-and-decay.md) — Cooler state in bunches; warm/dry nights downgrade stems; oilseed self-heating must not apply.
12. [Unsellable and failed output](stage-12-unsellable-and-failed-output.md) — Rain/wind/heat/pollination failure, warm cooler, rejected florist, hail-destroyed stand.
13. [Profit, invariants and repeatability](stage-13-profit-invariants-repeatability.md) — Reconcile seed, N/P/K, hive, cutter, crew, cooler and packaging to graded bunch sales.

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — method, evidence classes, what was not run, and limitations.
