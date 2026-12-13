# Stage 7 - Profit

Question: does a fixed-seed 365-day year reward cold readiness and punish ignored freeze risk, or are failures cosmetic?

Evidence class: source-verified plus committed artifact. Runtime: not re-probed.

## What works

- **Cold consequences reach NAV.** Breakdown and cold-soak write machine condition and resale (`src/farmbench/engine/machinery.ts:301-330`; `machinery-system.ts:2606-2690`), and machinery resale is a NAV component.
- **A dedicated counterfactual exists with named arms and seeds:** `coldStartDriverCounterfactual` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:2064-2105`), `COLD_START_DRIVER_SPEC` (`:1998-2012`), seeds 1-3 (`:1950`), arms `laid_up_winter` vs `exposed_summer` (`:1957-2010`).
- **The persona lens is registered:** `machineLens('cold-start-machinery-farmer', 'machine condition + resale', SOUND, WORN, ['warmed','cold-start'])` (`lifecycle-drivers-environmental.ts:1027-1033`).

## What is broken or missing

1. **The "365-day" cold-start counterfactual never runs a day.** It transforms the fleet once (condition 95/laid up/winter diesel vs condition 35/out of service), then reads `machineryConditionRepairProjection(state)` and `computeNav(state)` (`lifecycle-drivers-environmental.ts:1961-1996,2045-2100`). `horizonDays: 365` is a label on a static projection; no tick, no weather sequence, no cold-start roll is executed. The old README's "one-day NAV projection" is really a zero-day projection. CS-01.
2. **The persona lens is a condition/resale rewrite**, not a cold-start simulation: it patches `condition` and `resaleValueCents` on a machine (`SOUND = {condition: 95, resale 500,000}`, `WORN = {condition: 25, resale 150,000}`, `:771-772`), so the arm labels `warmed`/`cold-start` are cosmetic.
3. **No committed artifact records a season of cold losses** (condition, repairs, downtime, NAV) for either arm.
4. **The economy of cold readiness is not measured:** winter diesel costs a premium (`ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` / diesel grade price), lay-up has opportunity cost, and the 8x wear is a cost - but nothing compares them over a year.

## Verdict

Unmeasured. The cold-start mechanics are live and consequential in source, but the profit question is answered by a static fleet transform plus a condition/repair projection, not by a fixed-seed 365-day comparison. "Failures cosmetic" cannot be refuted from the current artifacts.

## Fixes

- Run the cold-start arms through a real 365-day driver (same seed, same opening, `laid_up_winter` vs `exposed_summer`) and publish condition, repair cash, downtime and NAV; assert `deltaNAVCents > 0` for the careful arm.
- Replace the persona `machineLens` with the cold-start transform so the registered lens matches its name.
- Include the winter-diesel price premium and lay-up opportunity cost in the comparison.
