# Stage 08 — Harvest timing: right, too early, too late

**Verdict: Broken economics (source-verified)** — the Sep 20–Nov 15 window is enforced, but the quality delay penalty begins from 0.95×GDD maturity (~day 143) and makes the earliest legal harvest a sample-grade lot under typical weather (F-01).

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Catalog harvest window Sep 20–Nov 15 (`date_range`, `year_offset: 0`); root handling profile (75% moisture, 240–720 h holding); 10–30 day clamp | `catalog/data/crops/sugar_beet.json`, `catalog/data/grain-handling.json:181-203` | source-verified |
| Reachable | `harvest_field` requires `stand.stage === 'mature'` (0.95×GDD) and `harvestWindowBlock` refuses before Sep 20 / after Nov 15 with `OUTSIDE_HARVEST_WINDOW` | `tools/registry-work-order-harvest.ts:240-260`, `tools/harvest-gates.ts:59-96` | source-verified |
| Executed | Harvest completion computes `daysDelayed = harvestOrdinal - findMaturityOrdinal(stand)`; `sugarBeetQuality` applies `-0.05/day` sugar after 14 delayed days and `+0.15/day` tare after 10 delayed days; `harvestQualityOverlay` applies `quantityFactor = 1 - tarePct/100` and `valueFactor` | `engine/crop-completion.ts:557-568`, `engine/crop-quality.ts:345-380,1043-1073` | source-verified |
| Effective — **F-01** | For a mid-window Apr 10 planting, 0.95×1550 GDD maturity lands on run day ~143 (committed golden: 147) while the harvest window opens on run day 204 (Sep 20): a ≥57-day delay before any legal harvest ⇒ sugar −2.15 pp and tare +7.05 pp (plus soil-water tare). At `cumulativeQuality` 0.95 / water 0.65 the earliest legal lot is sugar 15.35 / tare 14.65 → **sample**, value factor 0.914. US No.1 is unreachable; US No.2 requires low soil water or later planting | `tests/unit/engine/phenology-maturity-sweep.test.ts:214,231,248`, `engine/crop-quality.ts:345-380`, `tools/harvest-gates.ts:59` | source-verified + committed-artifact + source-derived arithmetic |
| Effective | Frost gating: a forecast freeze across the remaining sugar-beet horizon returns `FROST_RISK` with a `FROST_BEFORE_COMPLETION` notice and requires an explicit override; the shared kill gates and `applyRootFrostExposure` price field and clamp frost | `tools/harvest-gates.ts:151-225`, `engine/crop-quality.ts#applyRootFrostExposure:513` | source-verified |
| Effective | Root moisture is not grain moisture: `estimateHarvestMoisture` returns `null` for `handling_class: root`, so `moistureCoupledHarvestLossPct`/`moistureDiscountCents` are bypassed (the 75% root moisture is not a drydown gate). `estimateFieldHarvestMoisturePct` is not consumed by the sugar-beet grading path | `engine/crop-completion.ts:603-650`, `engine/crop-completion-harvest.ts:882`, `engine/harvest-moisture.ts:30` | source-verified |
| Observable | `get_field_status` publishes `sugarBeetQuality` (sugar/tare/grade/valueFactor) and `harvestWindowRunDays`; `get_crop_guide` publishes the harvest window | `tools/registry/observability.ts:1030-1047,1087-1135` | source-verified |
| Effective | Too late: tare rises to 20 (clamped) and sugar falls to 11, yielding `sample`; frost and field trafficability (wet ground) block/penalise late lifting | `engine/crop-quality.ts:356-380`, `engine/soil.ts#isTrafficable` | source-verified |

## Trace notes

- `sugarBeetStorability` uses the same `daysDelayed`; storability also falls with delay, compounding the late-harvest penalty.
- The window is a **hard** gate (`OUTSIDE_HARVEST_WINDOW`), unlike potato where it is advisory, so the agent cannot harvest at maturity to avoid the delay clock.
- `estimateFieldHarvestMoisturePct` is only for grain/small-grain/oilseed/hay; the sugar-beet path uses `soilWaterFraction`, which is correct for a root crop, but the published `moistureDiscountCents` preview does not apply to root lots.

## Relevant findings

- F-01 (High): maturity-to-window gap makes the harvest-delay penalty unavoidable at the first legal date; US No.1 is unreachable and the earliest harvest is sample grade in typical conditions.
