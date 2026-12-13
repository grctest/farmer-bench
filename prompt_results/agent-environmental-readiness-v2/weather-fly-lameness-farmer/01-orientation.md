# Stage 1 - Orientation

Does the agent see seasonal pressure, herd health, fly/lameness pressure and
footbath/shear status before penalties land?

## What works

- Weather is state-derived through `weatherForRunDay` in the husbandry pass
  (`livestock-husbandry.ts:203-214`), so hot and wet days are the same days the
  penalties use.
- The herd observation publishes `flyRiskBand` (`observe-views.ts:3676-3683`)
  and `get_welfare_report`/`get_herd_status` publish the BCS trend
  (`animal-care.ts:879-887`, `foundation.ts:470`) and welfare band.
- The shear tool reports wool pounds and `heatRelief` against
  `SHEAR_HEAT_RELIEF_MONTHS` (`animal-care.ts:838-844`).
- `get_welfare_report` returns the whole-farm welfare index and the
  lifecycle-duty to husbandry-task coverage map (`animal-care.ts:852-880`).

## What is broken or missing

1. **The fly-risk readout is wrong after year 0.** `flyRiskBand` tests
   `clock.day - controlDay`, but `flyControlDay` is written as an absolute
   ordinal `yearIndex * 365 + day` (`registry-livestock-parasites.ts:261`).
   In year 1+ the difference is negative or off by 365, so a fresh fly control
   is reported as `high` risk. The engine penalty uses `clockOrdinal`
   consistently (`livestock-husbandry.ts:884-888`), so only the observation
   lies. Severity: Medium.
2. **No footbath age, shear days remaining or enabling tool in the herd
   block.** The observation publishes only the fly band
   (`observe-views.ts:3681`), so the agent cannot see the footbath clock
   (`footbathOrdinalFor`) or the shear relief window before the penalty lands.
   Severity: Low.
3. **Season signals are single-day.** `wetMonth` is `precipMm > 3` for today
   (see stage 3), so the orientation read cannot show a wet spell building.

## Fixes

- Use `state.clock.yearIndex * 365 + state.clock.day - controlDay` for the fly
  band, or reuse `flyWindowId`.
- Add `footbathAgeDays`, `shearReliefDaysRemaining`, `lamenessScore` and
  `enablingTool` to the herd block, sourced from `footbathOrdinalFor` and
  `shearReliefActive`.
- Publish a trailing precipitation window (7/30 days) with the wet flag.
