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

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

- Technical support: the nutrient tech tree is exposed and wired in source. `get_corn_mrtn_n_rate_band` is a real provider-visible entry (`src/farmbench/tools/registry/observe.ts:686`), `cornMRTNNitrogenBand` is called by its handler (`:715`), the read tool and the fertilizer work-order builder share `authoritativeCreditedNRecommendation` (`observe.ts:787`, `registry-work-orders.ts:1484`), `nitrateCreditDecay` is called by the builder (`registry-work-orders.ts:1457`), and beta uptake shapes feed crop nutrient draw (`crop-nutrients.ts:201`). The prior lead V29-04 (MRTN unreachable / final credited rate not surfaced) is **not reproducible** in current source: the tool is reachable and the shared credited rate is returned (`observe.ts:840-841`). The enhancement pass keeps that invalidation but records a narrower read/write divergence in the nitrate input (NEW-01) and two dead credit-band constants (NEW-02).
- Economic viability: **Not verifiable** without a fixed-seed run.

### Enhancement pass

| Disposition | Count |
|---|---|
| Confirmed | 2 (P29-01, `nitrateCreditDecay` wired) |
| Corrected | 1 (credit-band constants) |
| Invalidated | 1 (V29-04 as stated) |
| New | 2 (NEW-01 Medium, NEW-02 Low) |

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

Counts: Critical 0, High 0, Medium 1 (NEW-01), Low 2 (P29-01, NEW-02). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
