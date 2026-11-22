# Stage 2 — Lactation: daily milk, 305-day curves and dry-off timing

## Intended behavior (lat.md)

`lat.md/livestock.md#Dairy and processing`: yield is modelled by `dailyMilkKg` and `lactationCurveFraction`, with quality/lifecycle handled by `milkGrade` and `shouldDryOff`; the calibrated Wood curve `Y(t) = a t^b e^-ct`, a **305-day lactation with a 60-day dry-off**, Class III bases, 3.1%/3.8% component gates and SCC premium/penalty/rejection live in `CALIBRATED_DAIRY` via `woodLactationYieldLbPerDay`, `sccPriceAdjustmentCentsPerCwt` and `dairyDryOffDue`. The persona manages lactation curves and dry-offs.

## What works now

- `dailyMilkKg` (`src/farmbench/engine/dairy-operations.ts:53-65`) calls `woodLactationYieldLbPerDay` with `calibratedPeakYieldKg()`; 3x milking gives a 1.15 factor. The live Night tick calls it at `src/farmbench/engine/livestock-tick.ts:795-810` using the calibrated peak constant (`livestock-tick.ts:105`).
- Wood's curve (`src/farmbench/engine/calibrated-livestock.ts:143-158`) returns 0 at day 0 and after day 305, with the peak calibrated near days 50-60 (`b=0.2, c=0.0035`).
- `missedMilkingFactor` (`dairy-operations.ts:67-73`) cuts yield 15% per missed session; the tick derives `missedMilkings` from `lastMilkDay` gaps (`livestock-tick.ts:420-435`).
- `dryOffEconomics` is wired into the `dry_off` handler (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:99-180`, registered at `:1382`) and gates dry-off before day 200 as uneconomical.
- Probe: a 365-day fed dairy run advanced `lactationDay` 1 -> 305 and collected/sold milk on 305 of 365 days; production stopped after day 305, so the lactation clock is genuinely live and bounded.

## What is broken or missing now

**M6 — The calibrated dry-off helper is dead.** `dairyDryOffDue` (`calibrated-livestock.ts:228-235`) implements the documented 60-day dry period (dry off at day 245). A whole-tree call-site search finds **no callers**. The tick instead calls `shouldDryOff(lactationDay)` with its default `dryPeriodDays = 0` (`dairy-operations.ts:335-340`; `livestock-tick.ts:447,795`), so the live cutoff is day 305, not day 245. The observation dry-off alert uses the same default (`observe.ts:1809`). The persona's "305-day lactation with dry-off timing" therefore runs a 305-day milking year with essentially no dry period, contradicting the calibrated design.

**M11 — The legacy `lactationCurveFraction` is dead.** `dairy-operations.ts:42-50` is an alternative 305-day curve with no callers; the live path uses Wood's curve. Harmless duplication, but a reader following `lat.md/livestock.md` may assume it is the live model.

**M8 — Dry-off cannot rescue a collapsing herd.** In probes where feed was late, the herd reached head 0 by day 4 while `lactationDay` kept incrementing; `dry_off` is rejected before day 200 (`registry-livestock-husbandry.ts:154`), so there is no early dry-off lever to protect a sick herd.

**M2 (adjacent)** — A new clinical mastitis case adds +300 to SCC (`mastitisSccUplift`, `dairy-operations.ts:313-325`) with a 0.4% nightly draw (0.8% at 3x milking, `livestock-tick.ts:436-442`). At 3x milking the persona doubles mastitis pressure for a 15% yield lift with no diagnostic tool that changes the outcome — the trade-off is real but unmanageable.

## Exact fixes

1. Replace the live dry-off tests at `livestock-tick.ts:447,449,795` and `observe.ts:1809` with `dairyDryOffDue(lactationDay)` (or `shouldDryOff(lactationDay, CALIBRATED_DAIRY.dryPeriodDays)`), so the documented day-245 dry-off fires. Add a regression assertion that a day-245 cow is dry and a day-244 cow is not.
2. Either delete `lactationCurveFraction` or re-export it as a deprecated alias of the Wood fraction so the docs and code agree.
3. Allow an explicit early `dry_off` for health reasons below day 200 with a published milk-forgone cost, and name it in the attrition-risk alert at `observe.ts:1826-1835`.
4. Expose the 3x-milking mastitis-risk uplift in the `set_milking` result (`registry-livestock-husbandry.ts:826-870`) so the agent can price the trade-off.
