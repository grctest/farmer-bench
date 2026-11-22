# Stage 2 — Cull signals

## Intended behavior

`lat.md/livestock-systems.md#Genetics and breeding` cites `cullValueCents` pricing culls and `replacementRate` setting cull-and-replace pressure. `lat.md/livestock.md#Dairy and processing` cites `shouldDryOff` and milk quality/SCC handling; `lat.md/livestock-systems.md#Welfare and husbandry` cites body-condition and `arrivalStandstill`; `lat.md/livestock-systems.md#Disease and health` cites withdrawal gates on sale. A cull signal should therefore be a combination of realizable value, lactation/dry-off timing, condition, SCC and health, all visible before the cull is executed.

## What works now

- `cullValueCents(weightKg, priceCentsPerKg, conditionScore)` (`src/farmbench/engine/livestock-breeding.ts:78-98`) is a monotone, bounded function of weight, catalog-anchored price and condition; `DEFAULT_CULL_WEIGHT_KG` (`:104`) and `DEFAULT_CULL_PRICE_CENTS_PER_KG` (`:119`) provide honest per-species baselines. `defaultCullPriceCentsPerHead` (`:136-155`) composes them.
- Condition and SCC are live fields: a seed-1 bought herd showed `conditionScore` decaying 5 → 4.42 → 3.88 → 2.34 and `scc: 100`, `mastitis: 0`, `lactationDay` advancing 0 → 305 across the season. These are in `get_herd_status`.
- Dry-off is a real state transition at day 305: `advanceHerdGestation` holds a dry cow's `lactationDay` at `DRY_OFF_LACTATION_DAY = 305` (`src/farmbench/engine/livestock-breeding.ts:6,229-242`), and `buildObservation` emits a `dry-off` alert (`src/farmbench/engine/observe.ts:1809-1814`) plus an `herd:*:attrition_risk` alert for critical health (`:1837-1840`).
- `manage_livestock sell` turns cull timing into an economic decision: `cullClass`/`monthsLate` feed `cullPriceCurve` (`src/farmbench/tools/livestock/registry-livestock.ts:1212-1225`), so an open/lame cow held past the signal settles lower.
- `get_welfare_report` and `get_herd_status` expose condition and SCC components that a cull heuristic can use.

## What is broken / missing now

1. **No tool publishes a cull value or cull-candidate ranking.** The engine helpers are called only inside `sell`/`cull_livestock` handlers, after the agent has already committed to the cull. There is no `get_cull_candidates` or cull-value preview, and no alert names a cow as a cull candidate. (DCR-10)
2. **Dry-off signal uses the wrong threshold.** `shouldDryOff(daysInMilk, dryPeriodDays = 0)` defaults to `>= 305` (`src/farmbench/engine/dairy-operations.ts:335-340`), and all live callers use the default (`src/farmbench/engine/livestock-tick.ts:447,795`, `src/farmbench/engine/observe.ts:1809`, `src/farmbench/engine/livestock-breeding.ts:239`). The calibrated `dairyDryOffDue` fires at day 245 for a 60-day dry period (`src/farmbench/engine/calibrated-livestock.ts:228-235`) but is imported into `dairy-operations.ts:6` and never called. A turnover manager therefore sees a dry-off alert ~60 days too late to plan a replacement. (DCR-07)
3. **SCC is a sale/milk gate but not a cull-price signal.** `milkSccDiscountFactor`/`milkAndBlock` price high SCC at milk settlement (`src/farmbench/tools/livestock/registry-livestock-sales.ts:373-428`), and `sccScore` appears in the welfare report, but `defaultCullPriceCentsPerHead` uses only weight × price × condition — a high-SCC or mastitic cow fetches the same cull value as a clean one of equal condition. (DCR-08)
4. **`cull_livestock` ignores cull timing.** Unlike `sell`, its handler uses the flat `defaultCullPriceCentsPerHead` with no `cullClass`/`monthsLate` curve (`src/farmbench/tools/registry/animal-care.ts:688-706`). The most direct cull tool is the one with no timing economics. (DCR-08)

## Exact fixes

- Wire `defaultCullPriceCentsPerHead` into `buildObservation` and add a `cull_candidates` section (id, condition, SCC, lactation day, estimated cull value) plus a `cull` alert when condition < 2.5, SCC > 400k, or `dairyDryOffDue(lactationDay)` is true.
- Pass the calibrated dry period at live call sites: `shouldDryOff(herd.lactationDay ?? 0, CALIBRATED_DAIRY.dryPeriodDays)` in `livestock-tick.ts:447,795`, `observe.ts:1809` and `livestock-breeding.ts:239`, or call `dairyDryOffDue` directly. Update the 305-day `DRY_OFF_LACTATION_DAY` constant to the calibrated value.
- Extend `defaultCullPriceCentsPerHead` with an optional SCC/mastitis discount derived from `milkSccDiscountFactor` and route `cull_livestock` through the same `cullPriceCurve` used by `sell` so timing is rewarded on every cull path.

## Findings

DCR-07, DCR-08, DCR-10.
