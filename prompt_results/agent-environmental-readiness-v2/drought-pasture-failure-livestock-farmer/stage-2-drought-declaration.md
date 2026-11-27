# Stage 2 — Drought declaration

**Design intent.** `lat.md/events-markets.md#Events`: `rollEvents`, `stageForTick`, `isEventActive` and `createEventSystem` gate effects; calibrated return intervals live in `calibrated-weather.ts#CALIBRATED_EXTREMES`.

**Exposed / reachable / functional.** The drought event is a catalog record (`catalog/data/events/events.json`: `drought`, annual probability 0.12, 28-tick duration), rolled into `state.events` with `startTick`/`expiresAtTick` and registered in `createStandardSystems`. `createLivestockSystem` calls `isEventActive(state.events, 'drought', context.completedClock.ticks)` (`livestock.ts:328-333`) and threads the boolean into `LivestockHerdTickContext.drought` (`livestock-tick.ts:131, 504`) and the feed-share calculation (`livestock.ts:399`). A separate climate `drought` regime (`weather.ts:608, 801`) can shift baseline weather; `climateRegimeForYear` is seeded and the regime is observable via `get_climate`.

**Broken / missing.** The event and the climate regime are two different drought signals consumed by different code paths; no tool lets the agent declare or influence either. The event's 12% annual probability means a fixed seed may have no declared drought at all in a 365-day year, so there is no guarantee the persona's loop is exercised. There is no drought-specific driver in `lifecycle-drivers.ts` and no counterfactual lens in `lifecycle-drivers-environmental.ts:6-12`.

**Fix.** Publish the declared-drought flag and its ticks remaining in observation (distinct from the regime), add a deterministic drought scenario/driver so the tech tree is exercised on a fixed seed, and document which drought source each consumer uses.
