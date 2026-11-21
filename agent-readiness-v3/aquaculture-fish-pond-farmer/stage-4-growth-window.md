# Stage 4 — Growth window

## Intended behavior

`lat.md/livestock-systems.md#Routine procedures` says the aquaculture cycle is bounded "this-year" with published prices. `lat.md/simulation.md#Tick ordering` requires one canonical system order with additive systems; `lat.md/design-decisions.md#Realism behind data presence` wants pond-free runs to stay bit-identical. `lat.md/scheduling` is not applicable (there is no crop work here), but `lat.md/state-model.md#Active domains` expects the pond seam to activate from state presence. v1/v2 reported a pure elapsed-day subtraction with no mechanics.

## What works now

- A real nightly system now exists. `advanceAquacultureNight(state, clock, seed)` (`src/farmbench/engine/animal-enterprises.ts:265-359`) returns unchanged state when it is not night, no pond exists, or no pond is stocked (`:271-277`), preserving additive behavior.
- It is wired into the canonical tick: `createAquacultureSystem` (`src/farmbench/engine/systems.ts:97-107`) calls it with `context.completedClock` and the run seed; `standardSystemNames` includes `'aquaculture'` (`:129`); `CANONICAL_SYSTEM_ORDER` includes `'aquaculture'` between `apiary` and `machinery` (`src/farmbench/engine/tick.ts:18-35`). Probe: `advanceAquacultureNight` is no longer a dead helper.
- Nightly mechanics are substantive: seeded weather draw on the `weather` stream via `rngPhaseCoordinate`/`uniform` (`src/farmbench/engine/animal-enterprises.ts:306-312`), health drifts +3 when recently cared / -2 otherwise (`:316-319`), mortality scales with stress and weather (`:320-325`), survival compounds down (`:322-325`), and growth days advance only when health >= 50 (`:326-329`).
- Pond season notices fire on `POND_SEASON_START_DAY` (60) and `POND_SEASON_END_DAY` (330) (`src/farmbench/engine/animal-enterprises.ts:294-302`; constants at `src/farmbench/engine/lifecycle-chains.ts:355-357`).
- Notices distinguish harvest-ready, health alert, and care due (`src/farmbench/engine/animal-enterprises.ts:339-352`). Probe: an uncared pond emitted repeated `POND_CARE_DUE`; a cared pond emitted `POND_CARE`.
- `manage_fish_pond` -> `careForFishPond` (`src/farmbench/engine/animal-enterprises.ts:610-659`) raises health by 10 with a 100% cap and stamps the care day, so care genuinely changes the nightly trajectory. Probe: at day 121 the cared pond had health 100% / survival 52.6%, the uncared pond health 30% / survival 40%.
- The 120-day window (`FISH_GROWTH_DAYS = 120`, `src/farmbench/engine/animal-enterprises.ts:29`) fits comfortably inside 365 days; `fishPondStatus` reports `daysGrowing`, `growthDays`, `daysRemaining`, `harvestReady` (`:200-219`) and the same view reaches observation (`src/farmbench/engine/observe.ts:1092-1108`).
- `agronomy` skips pond fields (`src/farmbench/engine/agronomy.ts:431-435,439-442`), so a pond does not accidentally grow a crop on the same ground.

## What is broken or missing now

- **`advance_aquaculture_night` (phase `N`) is uncallable through the dispatcher.** Night is non-interactive; `invokeToolCore` rejects any mutation tool whose name does not start with `get_` and is not `readOnly` with `PHASE_NOT_ALLOWED` (`src/farmbench/runner/dispatcher.ts:1001-1022`). Probe at day 200 returned `PHASE_NOT_ALLOWED`. The real advancement happens in the tick system, so the tool is a misleading duplicate. (N4)
- **Care is free.** `careForFishPond` posts no ledger entry and charges no feed, water, or labor (`src/farmbench/engine/animal-enterprises.ts:610-659`); the only feed cost is the lump sum at stocking (`:462-474`). `POND_WATER_L_PER_ACRE_DAY` is recorded but never consumed or checked against `state.water`/`state.power` (`:39,335`). Care can be spammed every phase at zero cost to hold health at 100%. (N7)
- **The season window is notice-only.** `POND_SEASON_START_DAY`/`END_DAY` only trigger notices (`:294-302`); growth advances on any day, and build/stock/harvest have no season check. `AQUACULTURE_SEASON_CHAIN` (`src/farmbench/engine/lifecycle-chains.ts:317-353`) is **not** included in `LIFECYCLE_CHAINS` (`:360-365`), so its duties are absent from `allDuties()` and from chain-coverage checks. (N8)
- **Health grade does not reach money.** `fishGrade` derives A/B/C from health at harvest (`src/farmbench/engine/animal-enterprises.ts:191-198`) and the grade is stored on the lot (`:575`), but `sellFish` prices by flat `quantityLb * FISH_CENTS_PER_LB` (`:687`) and ignores `lot.valueCents`/`grade`. Care-driven grade improvements never change revenue. (N6)
- Survival floors at 40% and health at 30% (`:316-325`), so total neglect cannot kill the pond; this is a guardrail, not a bug, but it means "keeping the pond viable" has a bounded downside.

## Exact fixes

1. Remove the `advance_aquaculture_night` tool entry at `src/farmbench/tools/registry/crop-animal-expansion.ts:558-577` (the tick system already advances ponds), or mark it `readOnly: true` / phase `*` and make it idempotent so a caller gets a status rather than a rejection. Document in its description that nightly growth is automatic.
2. In `careForFishPond` (`src/farmbench/engine/animal-enterprises.ts:610-659`), post a published `POND_CARE_COST_CENTS` (feed + labor) to the ledger and gate on available water/power; keep the seam additive for pond-free farms.
3. Enforce `POND_SEASON_START_DAY`/`END_DAY` in `stockFishPond` and `advanceAquacultureNight`, and add `AQUACULTURE_SEASON_CHAIN` to `LIFECYCLE_CHAINS` at `src/farmbench/engine/lifecycle-chains.ts:360-365` so its duties are covered.
4. Price fish sales from lot settled value/grade through `market-sale-paths`-style grading instead of the flat constant at `src/farmbench/engine/animal-enterprises.ts:687`, so health grade affects cash.
5. Add a regression in `tests/unit/engine/crop-animal-expansion.test.ts` asserting a cared pond's survival/grade exceeds an uncared pond's and that the difference reaches `sellFish` revenue.
