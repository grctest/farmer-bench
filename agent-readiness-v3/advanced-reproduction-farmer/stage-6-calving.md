# Stage 6 — Calving

## Intended behavior

`lat.md/livestock-systems.md#Genetics and breeding`: `BREEDING_WINDOWS` and `advanceGestation` drive reproduction. `lat.md/livestock.md#Herds`: `advanceHerdForTick` advances a herd within a tick. The assisted-conception stream should feed the same gestation/calving path as natural service: a `bred` herd advances `daysBred` daily and calves at the species window, adding live head.

## What works now

- `advanceGestation` increments `daysBred` and sets `status:'lactating', daysBred:0` at `gestationDays` (`cow: 283`, `ewe: 147`, `doe: 150`, `sow: 114`) (`src/farmbench/engine/livestock-breeding.ts:32-37`, `:57-75`).
- `advanceHerdGestation` is the live herd-level caller: on `phase==='night'`, if `breeding.status==='bred'` it calls `advanceGestation` and on calving returns `{breeding open, head + litter, daysSinceBirth:0}` (`livestock-breeding.ts:229-268`). It is invoked by the Night herd tick (`src/farmbench/engine/livestock-tick.ts:338`).
- Litter size comes from `REPRODUCTION_CURVES[species].litterSize` (`livestock-breeding.ts:256-266`); cow litters round to at least 1.
- **Verified assisted-conception-to-calving:** seed-1 probe booked ovsynch on `H-003`, confirmed `breeding:{status:'bred', daysBred:0}` at day 12, then used a `daysBred:282` state shortcut and advanced one Night: head went `0 -> 1` and breeding reopened to `open`. This proves the assisted `bred` state is accepted by the existing gestation authority (post-v2 `advanceGestation` wiring intact).
- Calving head gain stacks with same-tick losses rather than erasing them (`livestock-tick.ts:338-346`), so a birth is not lost to a concurrent fox/smothering event.

## What is broken / missing now

1. **No economic output from calving (AR-08, Medium).** `advanceHerdGestation` adds `head` but does **not** increase `valueCents`, append a genetics record, or create a saleable offspring lot in `standard` runs (`livestock-breeding.ts:256-266`). The extra head only becomes money if the agent separately markets it — out of the persona's scope — so NAV does not reward assisted calving within the year.
2. **Gestation from assisted conception has no genetics identity.** The `breeding` record written by timed AI/ET carries only `status`, `daysBred`, `species` (`advanced-reproduction.ts:237-245`, `:321-329`). No `sireId`, `damId`, `epds`, or donor link reaches the calf, and newborn records hardcode `inbreedingCoefficient: 0` (`src/farmbench/engine/livestock-cohorts.ts:1149`). Assisted calving is genetically anonymous (AR-03, AR-07).
3. **A 365-day cow conception can barely calve in the same year.** With the only booking window at day 1 (AR-01) and a 283-day cow gestation, a day-11 AI calves around day 294 — reachable, but only for the one cohort that existed on day 1; no rebreeding/second calving is possible. Sheep (`147` days) and does (`150`) could theoretically calve twice, but the day-1-only window still blocks a second service.
4. **Un-fed herds collapse before calving (probe confound).** Seed-1 probes with purchased herds but no feed/water showed head falling to `0` within ~11 days (`healthPct` remained `100`), so a naive full-year reproduction strategy realizes no calves at all. Ration management is out of scope for this audit, but it means the assisted-conception-to-calving loop cannot be validated by pure reproduction tool calls alone.
5. **Dry-off interaction is dairy-only.** `advanceHerdGestation` holds `lactationDay` at `DRY_OFF_LACTATION_DAY` for dry dairy cows (`livestock-breeding.ts:236-242`); no equivalent assisted-conception handling exists for a dairy cow that is synchronised while lactating, so a genuine timed-AI lactating-dairy path is untested.

## Exact fixes

- On calving, create a priced offspring representation (increase `valueCents` by a weaned-calf/per-head rate or append a saleable lot) and a `GeneticsRecordState` carrying the sire/dam/EPD/donor data from AR-03/AR-07, so assisted calving moves NAV and publishes genetics.
- Thread the assisted `breeding` record's sire/donor fields through `advanceHerdGestation` into the newborn record instead of the hardcoded `inbreedingCoefficient: 0`.
- Fix the day-1-only breeding window (AR-01) so a second service and a second calving are reachable within a year for short-gestation species.
- Document (in `lat.md/livestock.md#Herds` or `lat.md/livestock-systems.md#Nutrition and growth`) that purchased herds require feed/water provisioning; consider an orientation alert for a starving herd so the reproduction probe is not self-defeating.

## Findings

AR-08, AR-03, AR-07, AR-01.
