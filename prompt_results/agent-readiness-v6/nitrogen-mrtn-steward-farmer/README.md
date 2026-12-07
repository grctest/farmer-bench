# Nitrogen-MRTN steward farmer audit

Narrow strategy: nitrogen-efficiency specialist (MRTN corn rates, legume/soybean credits, fall-anhydrous timing, uptake-shaped demand, harvest export accounting). Source-only audit; runtime not re-probed.

## Fixed evidence setup

| Field | Value |
|---|---|
| seed | 42 |
| rulesetId | current repo ruleset |
| opening scenario | standard diversified farm |
| horizon | 365 days |
| runtime | not re-probed |

## Overall verdict

**Partially functional.**

- Technical support: the nutrient tech tree is exposed and wired in source. `get_corn_mrtn_n_rate_band` is a real provider-visible entry (`src/farmbench/tools/registry/observe.ts:686`), `cornMRTNNitrogenBand` is called by its handler (`:715`), the read tool and the fertilizer work-order builder share `authoritativeCreditedNRecommendation` (`observe.ts:787`, `registry-work-orders.ts:1484`), `nitrateCreditDecay` is called by the builder (`registry-work-orders.ts:1457`), and beta uptake shapes feed crop nutrient draw (`crop-nutrients.ts:201`). The prior lead V29-04 (MRTN unreachable / final credited rate not surfaced) is **not reproducible** in current source.
- Economic viability: **Not verifiable** without a fixed-seed run.

## Index

| Stage | Doc | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (source) |
| 2 Guidance | [stage-2-guidance.md](stage-2-guidance.md) | Fully functional (source) |
| 3 Application | [stage-3-application.md](stage-3-application.md) | Fully functional (source) |
| 4 Timing | [stage-4-timing.md](stage-4-timing.md) | Fully functional (source) |
| 5 Uptake and export | [stage-5-uptake-export.md](stage-5-uptake-export.md) | Partially functional (source) |
| 6 Manure overlap | [stage-6-manure-overlap.md](stage-6-manure-overlap.md) | Partially functional (source) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable (economic) |

Counts: Critical 0, High 0, Medium 0, Low 1. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
