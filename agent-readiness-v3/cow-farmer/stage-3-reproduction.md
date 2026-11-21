# Stage 3 — Reproduction

## Intended behavior (design docs)

`lat.md/livestock-systems#Genetics and breeding` documents `BREEDING_WINDOWS`, `advanceGestation` and cull pricing; `lat.md/livestock-systems#Advanced reproduction` documents `schedule_sync_protocol`, `transfer_embryo` and timed AI at Night; `lat.md/livestock-systems#Nutrition and growth` documents `giveColostrum` inside `COLOSTRUM_WINDOW_DAYS`. `lat.md/livestock.md#Dairy and processing` expects a 305-day lactation to restart after calving.

## What works now

- **Breeding age/gestation are corrected.** `buyLivestock` accepts `ageDays`/`daysSinceBirth`, `adult:true` (450) and `bred`/`daysBred` (`registry-livestock-sales.ts:874-892,963-972`); `daysSinceBirth` now increments **once per Night**, not four times per day (`src/farmbench/engine/livestock-tick.ts:399-401`); `breed` defaults `gestationDays` to `BREEDING_WINDOWS[expected].gestationDays` (283 for cow) instead of 150 (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:227-231`).
- **Calving is a real Night mutation.** When `breeding.daysBred` reaches the window the tick calls `advanceGestation`, records a birth, resets `daysSinceBirth = 0`, resets dairy `lactationDay = 0`/mastitis/SCC, and calls `recordHerdBirth` with `Math.max(1,birthGain) * COLOSTRUM_LITRES_PER_CALF` — so **colostrum reserve is now seeded** (`livestock-tick.ts:965-998`). Probe: a cow bought `bred:true, daysBred:270` calved on day 14 with `lactationDay:0` and `colostrum:{reserveL:2, lastBirthDay:13}`.
- **An explicit `parturition`/`calving` action exists** in the `manage_livestock` husbandry table. It checks `daysBred >= gestationDays`, calls `advanceGestation`, adds the litter, seeds `colostrumReserveL = litter * 2` and appends a `birth` movement (`registry-livestock-husbandry.ts:1278-1377,1386-1387`). `advanceGestation` is no longer dead (also called from `livestock-breeding.ts:246`).
- **`schedule_sync_protocol` and `transfer_embryo` settle real state.** The tool entries validate protocol ids, charge the veterinary account and record a `SyncProtocolRecord`; `advanceReproductionNight` resolves timed AI on the `breeding.conception` stream and can set `herd.breeding = {status:'bred'}` (`src/farmbench/tools/registry/advanced-reproduction.ts:18-81`, `src/farmbench/engine/advanced-reproduction.ts:127-152,184-240`).
- **`pregnancy_check`, `assist_birth`, `dry_off` and routine procedures** are registered husbandry actions with real fee postings (`registry-livestock-husbandry.ts:1382-1400`).
- Calving due-date alerts and scheduled-`parturition` alerts are now published in observation (stage 1).

## What is broken / missing now

1. **NEW N4 (Critical): the mature-stock purchase path is a crash landmine.** As detailed in stage 2, `adult:true`/large `ageDays` writes a negative `bornYearIndex` and the next tick throws `genetics record ... is invalid`. This is the only way to buy an already-mature cow; buying `bred:true` *without* `adult` is the safe workaround and was used to verify calving.
2. **Colostrum window is one day (F3 residual).** `COLOSTRUM_WINDOW_DAYS = 1` (`src/farmbench/engine/livestock-nutrition.ts:21`), and `colostrumStatus` marks the window open only when `ageDays <= 1` (`:302`). In the probe, calling `give_colostrum` four days after calving returned `VALIDATION_ERROR {reason:'no birth inside the colostrum window', reserveL:2}`. An agent must act on the calving alert the same day.
3. **Rebreeding has a hard 60-day voluntary wait, so a second in-year calving is tight but possible.** Post-calving `daysSinceBirth = 0`; `REBREEDING_WAIT_DAYS.cow = 60` (`dairy-operations.ts:508-516`). A cow calving on day 14 can be rebred ~day 74 and calve again ~day 357 only if it survives and stays healthy; the probe's `breed` on day 17 correctly returned `REBREEDING_TOO_SOON {daysSinceBirth:3}`.
4. **`transfer_embryo` and sync protocols are phase/reachability sensitive.** In the probe, repeated calls pushed the session into reflection and both `transfer_embryo` and `manage_markets` returned `PHASE_NOT_ALLOWED`; the agent must end the day/clear reflection first. This is dispatcher design, not a reproduction defect, but it is a practical loop constraint.
5. **`schedule_sync_protocol` readiness can be opaque.** It returns `BREEDING_NOT_READY` when `isBreedingReady` fails (`advanced-reproduction.ts:67-94,140-142`) without the reason detail that `breed` provides; a herd whose condition fell below the floor cannot distinguish age from condition.

## Exact fixes

- Fix N4 in `buyLivestock` (`registry-livestock-sales.ts:989-1002`) by clamping purchased-adult birth dates to a valid run day (or relaxing `isYear`), with a one-tick regression test.
- Widen `COLOSTRUM_WINDOW_DAYS` to 2-3 days or make `colostrumStatus` count from `lastBirthDay` with an explicit grace window, and have the calving alert name `manage_livestock action=give_colostrum` as its `requires`.
- Return the same structured reason detail from `scheduleSyncProtocol` as `breedLivestock` does (age vs condition vs status).
- Document that `buy_livestock bred:true` (without `adult`) is the reachability-safe route to an in-year calf and that rebreeding is bound by the 60-day voluntary wait.
