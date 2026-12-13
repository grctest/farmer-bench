# Stage 4 - Nectar collection

Does daily honey gain rise on optimal days and fall on cold, hot, wet or windy
days, or is it a flat constant?

## What works

- `createApiarySystem` computes `forageIndex` from regime-aware daily weather
  and passes `nectarFlow` into `updateColony` (`bees.ts:1082-1087,
  1295-1320`), so the weather signal reaches the per-day colony mutation.
- `updateColony` adjusts colony population, stores, queen status and honey gain
  from nectar flow, and drought dearth increments `forageDearthTicks`
  (`bees.ts:1288-1292`), which can trigger feeding advice.
- Colony water is consumed and hauling is priced (`consumeColonyWater`,
  `colonyWaterHaulCostCents`), so a hot dry day has a real water cost.
- Winter is a separate phase (`inNectarSeason`, `bees-winter-storage.ts`), so
  the season structure is real.

## What is broken or missing

1. **The gain is not monotone in the published index.** Because the apiary uses
   `forageIndex` but pollination uses `forageWeatherFactor` (stage 3), the same
   weather produces different "foraging" in two settlements, and the published
   per-hive index is not the number the pollination contract pays on.
2. **The wildflower calendar does not apply to unplaced hives**
   (`bees.ts:1260-1276`), so honey gain for those hives ignores bloom windows
   while the alert warns about them (stage 2).
3. **Drought severity is re-derived locally** with hard-coded 0.8/0.6 tiers and
   a dry-streak proxy instead of the shared authority
   (`bees.ts:1125-1136`; F32-06), so the dearth band can disagree with the
   farm's drought state.
4. **No per-day nectar-flow history** is published, so the agent cannot see
   whether a colony's gain fell because of weather or health.

## Fixes

- Use one flightability authority for honey and pollination.
- Apply the bloom calendar consistently.
- Call `droughtSeverityForState(state)` for the apiary severity.
- Publish a short nectar-flow history per hive with the weather inputs.
