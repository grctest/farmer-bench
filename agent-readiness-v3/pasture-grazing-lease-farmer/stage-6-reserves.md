# Stage 6 — Reserves: grazed feed reaching reserves, cover days, condition

## Intended behavior

Forage eaten off rented grass should reach the herd's feed reserve (or directly offset its need), reserve quality/cover days should be visible, and adequate feed/water should hold or improve body condition while shortage raises mortality. `lat.md/livestock.md#Herds` says herd state covers "feed, health, and production" and reserves are "fed by grazing, mortality on shortage"; `lat.md/nutrient-herd-detail.md#Reserves and mortality` names `reserveCoverageDays`, `allocateSequentialShares` and `conditionDrift`; `lat.md/livestock-systems.md#Nutrition and growth` describes sequential reserve allocation and `reserveQualityReport`.

## What works now (verified, seed 1)

- Purchased feed is correctly valued: `manage_livestock feed` adds both `feedReserveKg` and `feedReserveValueCents` and stamps `feedQuality.qualityScore = feedQualityFromValue(value/kg)` (`src/farmbench/tools/livestock/registry-livestock.ts:444-470`). `feedQualityFromValue` returns 1 at or above 90% of the nominal 30¢/kg and floors at 0.5 (`src/farmbench/engine/livestock-reserves.ts:51-69`).
- Reserve physiology is wired: `dailyMortality` uses feed/water sufficiency, condition, health, thermal and crowding (`src/farmbench/engine/livestock-reserves.ts:176-237`) via `mortalityCheck` (`src/farmbench/engine/livestock.ts:138-148`); `conditionDrift` is applied in `livestock.ts:252`; `allocateSequentialShares` is the deterministic id-ordered allocator (`:424-443`). The tick derates feed by `feedQualityFromValue` before consumption (`src/farmbench/engine/livestock-tick.ts:649-656`, `:705-712`).
- The field-pasture path does offset purchased-feed need: `pastureFeedKgPerHead` is subtracted from `feedKgPerHead` passed to `updateLivestock` (`src/farmbench/engine/livestock-tick.ts:760-770`), and the tick's `milkFeedFactor` credits pasture intake for dairy.
- `graze_cover_crop` really adds standing forage to a herd's `feedReserveKg` and returns the consumed kg (`src/farmbench/engine/intercropping.ts:217-221`, verified in the related v3 intercrop audit).

## What is broken or missing now

1. **Rotation tools never fill reserves (PG-3, High).** `invokeGrazePaddock` and `invokeRotatePasture` report `intakeKg` but write no herd state (`src/farmbench/tools/registry/housing.ts:494-521`, `:397-439`). The agent can "graze" indefinitely with zero feed benefit — the exact no-op the audit is designed to catch.
2. **Grazed cover forage is half-valued (PG-4, High).** `graze_cover_crop` increments `feedReserveKg` only (`src/farmbench/engine/intercropping.ts:217-218`); `feedReserveValueCents` is untouched, so the next tick computes `value/kg ≈ 0` and `feedQualityFromValue` returns 0.5. Half the grazed feed evaporates before condition math sees it.
3. **Cover days are not surfaced (PG-6, Medium).** `reserveCoverageDays` and `reserveQualityReport` have no callers; PG-P4's `get_observation` rows showed raw `feedReserveKg` but no `feedDaysRemaining`, `usableFeedKg` or feed-quality alert, so the agent cannot see it is one day from starvation.
4. **Standing grass does not become reserve or durable condition (PG-7, Medium).** PG-P4: sheep on 1,500 kg/ha pasture with zero bought feed lost 90% of head and reached condition 1 / health 0 in six days, while forage rose to 1,521 kg/ha. `pastureFeedKgPerHead` is only a per-tick need offset, never stored, and `mortalityCheck` treats `feedReserveKg === 0` as total feed shortage even when the herd is standing in grass (`src/farmbench/engine/livestock.ts:138-148`, `:209-218`).
5. **Water/freeze and quality seams exist but are invisible.** `waterFreezeFraction` is applied in `checkRotation` and the tick, but `grazingPaddockFor` hard-codes `waterHeated:false` (`src/farmbench/tools/registry/housing.ts:54`), so an installed heater could never change a rotation gate.

## Exact fixes

- In `invokeGrazePaddock`/`invokeRotatePasture` (`src/farmbench/tools/registry/housing.ts:397,496`), credit `graze.intakeKg × quality` to each grazing herd's `feedReserveKg` and post matching `feedReserveValueCents` at `NOMINAL_FEED_VALUE_CENTS_PER_KG`, so paddock grazing and purchased feed share one quality path.
- In `grazeCoverCrop` (`src/farmbench/engine/intercropping.ts:217`), add `feedReserveValueCents: (herd.feedReserveValueCents ?? 0) + consumedKgHa * areaHa * NOMINAL_FEED_VALUE_CENTS_PER_KG` (import from `livestock-reserves.ts`), so grazed forage keeps full feed quality.
- Wire `reserveQualityReport` into `get_herd_status` and `buildObservation`, exposing `feedQuality`, `usableFeedKg`, `feedDaysRemaining`, `waterDaysRemaining` and the existing alerts as a `reserves` sub-view with an enabling tool.
- Make `mortalityCheck`/`updateLivestock` pass the tick's `pastureFeedKgPerHead` into feed sufficiency (or credit it to reserve before the check) so an animal on abundant standing grass is not scored as starving; add a 30-day regression asserting condition holds under recommended stocking without bought feed.
- Persist `waterHeated`/`forageCeiling*` on `PaddockState` (`src/farmbench/engine/housing.ts:67`) and pass through `grazingPaddockFor` so rotation water and recovery gates reflect installed assets.
