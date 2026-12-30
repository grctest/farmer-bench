# 07 Profit

## Scope

Compare timely, mistimed, repeated, and omitted releases through yield, crop sale gates, cash, inventory, and NAV over the fixed-seed 365-day horizon.

## Stage verdict

**Not verifiable by runtime (source-only analysis)** — no fixed-seed 365-day run was performed. Current source establishes the mechanics and cost structure; profitability depends on the field's realised pressure and whether the pest-quality category is the binding limiter that day.

## Run record

| Item | Value |
|---|---|
| Seed | not run |
| Ruleset | `standard` |
| Opening scenario | 40-acre `F-001`, no crop, 10,000,000¢ cash, day 1 year 0 |
| Horizon | 365 days |
| Probe | none |

## Structurally distinct scenarios (source-verified mechanics)

| Scenario | Cash / ledger | Suppression | Yield & quality | Net (source-derived) |
|---|---|---|---|---|
| **Omitted** | no cost | factor 1; quality = `max(floor, 1 - pressure × gddShare)` | baseline | baseline |
| **Timely** (inside susceptible window, active release) | `−acres × rate` once, `crop_protection` debit / `cash` credit | factor `1 − efficacy` per tick for `persistenceDays` | raises `pestQuality` by `(1−q)×efficacy` each suppressed day → raises `dailyGrowthSufficiency` (min category) and `cumulativeQuality` (pest sensitivity weight) | depends on how binding pest quality is (see arithmetic) |
| **Mistimed** (outside `susceptibleStages`, or crop has no relevant pressured pest) | full cost paid | `pestPressureComponents` zeroes the guild when the selected profile is not susceptible → `pestQuality` = 1 → `withBeneficials(1) = 1` | no yield effect | **pure loss** (except the cross-guild leak BI-03 can create a spurious effect) |
| **Repeated / overlapping** | full cost paid each time (cap 6 active) | strongest efficacy only (`Math.max`, no stacking) | no extra suppression once the strongest release is active | **wasted spend** for any second release overlapping the same selected guild |
| **Greenhouse** | full-field acres priced; also needs `enable` + structure capex and nightly energy | disease penalty reduced 0.15/release above 78% RH (cap 0.5) **field-wide**; plus the normal field suppression record | same quality pathway; carbon of the effect is not scaled to `protectedCoverShare` (BI-04) | only pays if the cover is meaningful relative to field size; typical protected crops have no target guild (BI-02) |
| **Lot-backed** | order_input pays cash at order + delivery turns `prepaid` into inventory; release pays the full cash cost **again** and decrements the lot quantity without writing down `valueCents` | same as cash-only | same yield | strictly worse than cash-only (BI-01), and `inventory` NAV stays overstated |

## Source-derived arithmetic (illustrative, not a run)

No fixed seed exists here; these are closed-form implications of the current formulas, using `fieldPestQuality` and `CROP_STRESS_WEIGHTS`.

Inputs:
- 40-acre soybean field; `yield_ceiling` = 70 bu/ac; `base_price` = 1,150¢/bu → ceiling revenue 80,500¢/ac.
- Lady beetles: 1,800¢/ac → **72,000¢** for 30 days, efficacy 0.35 → factor 0.65.
- Soybean pest sensitivity = **0.22**; corn = **0.15** (`CROP_STRESS_WEIGHTS`).
- `pestQuality` with selected profile pressure `p` and GDD share: `q = 1 − p` (when above floor `1 − maxYieldLossPct`).

Illustrative window (assume pest quality is the binding minimum category for the 30 release days and ~300 of the 1,200 GDD target occurs in the window):

| Baseline q | q after release | Growth-sufficiency gain | Approx yield gain (bu/ac) | Approx quality-factor gain | Approx $/ac gain vs $18/ac cost |
|---:|---:|---:|---:|---:|---:|
| 0.90 | 0.935 | 3.5 pp for 30 d | ~0.6 | ~0.2% of revenue (~$1.6) | **~−$9** |
| 0.80 | 0.870 | 7.0 pp for 30 d | ~1.2 | ~0.5% of revenue (~$3.9) | **≈ break-even** |
| 0.70 | 0.805 | 10.5 pp for 30 d | ~1.8 | ~0.8% of revenue (~$6.4) | **~+$9** |

Takeaways from the formulas (source-verified):
- The benefit scales linearly with the pest-quality loss `(1 − q)` and is gated by whether pest quality is the minimum of six categories (`dailyGrowthSufficiency = min(...)` in `phenology.ts`).
- `cumulativeQuality` is a geometric mean with the pest weight (0.22 soybean, 0.15 corn); a ~3–8 pp quality lift over a 30-day window is a small fraction of the season's average, so the harvest factor contribution is modest.
- The floor `pestQualityFloor = 1 − min(1, maxYieldLossPct + 0.25 if outbreak)` means severe untreated pressure still leaves a hard floor; beneficials reduce the remaining loss but cannot exceed 1.0.
- Repeated releases do not stack the strongest efficacy, so the only economical repeat is after expiry (or after a spray kills releases).
- The cost is per **field acre**, not per covered acre. On a 40-acre field with a 1-acre greenhouse, `protectedCoverShare` = 0.025, but a beneficial release costs 40 × rate (BI-04).

## Sale gates and NAV

- Beneficials add no sale/compliance gate and leave no residue; the resulting lot grade/price follows the ordinary `harvestQualityOverlay` and sale gates. No `release_beneficials`-specific outlet gate exists.
- Cash effect is a single balanced ledger entry (`crop_protection` debit / `cash` credit); finance cash is recomputed from the ledger, so the invariant `accountBalanceCents(ledger,'cash') === finance.cashCents` holds.
- Active releases are expensed, not assets, so they do not appear directly in NAV.
- The only NAV distortion is the lot-backed path (BI-01): an input lot keeps its full `valueCents` after one unit is consumed.

## What a fixed-seed 365-day run would need to establish

1. Timely vs omitted releases on the same seed, same opening state, over the full 365-day season, comparing final NAV, cash, and harvested lot value.
2. Ring-fenced runs for mistimed and repeated releases to confirm the source-predicted loss (no suppression, full cost).
3. A lot-backed run vs cash-only run to quantify BI-01 and confirm inventory NAV.
4. A protected-field run on a greenhouse crop to quantify BI-02 (release refused) and BI-04 (whole-field disease effect vs covered share).

## Status

- Evidence class: `source-verified` formulas and costs; no `runtime-probed` result.
- Outcome: economic result not verified; source analysis warns the release is roughly break-even to negative at typical soybean pest quality and does not stack on repetition.

