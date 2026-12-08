# Stage 6 — Reserves and mortality

Do cold-driven demand raises consume reserves and drive losses through `reserveCoverageDays` and `dailyMortality`?

## What works

- The tick sets `feedNeedPerHead` from the winter ration (which embeds cold uplift) before reserve accounting (`src/farmbench/engine/livestock-tick.ts:1333-1393`), so a colder winter raises the daily need that reserves must cover.
- `reserveCoverageDays` (`src/farmbench/engine/livestock-reserves.ts:274-286`) and `reserveCoverageDaysForHerd` (`:288-294`) convert reserve to days, and `reserveQualityReport` (`:297-350`) publishes coverage, frozen-water fraction and alerts.
- `dailyMortality` (`livestock-reserves.ts:196-271`) prices thermal stress, feed/water insufficiency, condition, disease and age into a rate and integer head loss; the tick supplies thermal and condition inputs.
- Mortality is written back through `herdValueAfterMortality` (`src/farmbench/engine/livestock.ts:555-569`).

## What is missing or weak

- **Confined heated-water assumption suppresses the reserve pressure.** Because `winterRationForHousing` defaults `heated = true` for confined housing (`grazing.ts:559`), the frozen-water fraction that should raise water need and mortality for unheated confined herds is zero.
- **Mid-season cold snap misses the uplift.** When `winterActive` is false, the cold uplift block is skipped (`livestock-tick.ts:1336`), so reserves are not drawn down faster even though `dailyMortality` still sees thermal stress from the cold band. Demand and mortality disagree on the same day.
- `reserveCoverageDays` returns `Infinity` when daily need is 0 (`livestock-reserves.ts:284`), but it is already sanitised: `roundDays` maps non-finite values to `999` (`:702-704`) on every published path (`:346-347,354-356,401-405`; `livestock-ration.ts:1558-1559`). Correction from the enhancement pass: no unsanitised coverage value reaches the agent.

## Evidence

- `src/farmbench/engine/livestock-tick.ts:1333`, `:1336`
- `src/farmbench/engine/livestock-reserves.ts:196`, `:274`, `:352`
- `src/farmbench/engine/grazing.ts:559`
