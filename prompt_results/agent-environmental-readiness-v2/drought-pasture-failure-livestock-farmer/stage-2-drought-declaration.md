# Stage 2 — Drought declaration

**Question:** is the `isEventActive` drought flag wired into the herd system?

**Design intent:** `lat.md/events-markets.md#Events` says `isEventActive` gates all hazard effects and the catalog probability authority is `events.json` (severe drought 0.10).

**Source-verified chain:**
- `src/farmbench/engine/livestock.ts:345-378` — `createLivestockSystem` resolves, once per tick, `drought = isEventActive(state.events, 'drought', completedClock.ticks)`, plus `wildlife`, `foxRaid`, `diseaseOutbreak`, `coolerFailure`.
- `src/farmbench/engine/livestock.ts:502` passes `drought` into `advanceHerdForTick`; `src/farmbench/engine/livestock-tick.ts:675,942` destructures and uses it in the feed/grazing pass.
- `src/farmbench/engine/forage.ts:592-594` and `src/farmbench/engine/bees.ts:908-918` use the broader `event || climate.kind === 'drought'` (and bee dry-streak) predicate.
- Event declaration/roll: `src/farmbench/engine/events.ts#rollEvents`, `#isEventActive`, catalog `events.json` drought id at `:117`.

**Assessment:** The event flag **is** genuinely wired — this is not a dead flag. However, the predicate differs across three modules (tick = event only; forage/bees = event or regime; observation = regime only), which is the root of F1. A climate-regime drought without a rolled event will wither pasture (`forage.ts`) and suppress forage (`bees.ts`) while leaving livestock water demand and the observed band unchanged.

**Fix:** publish one `droughtActiveForState(state, clock)` helper (event OR regime) in `events.ts` and consume it in `livestock.ts:354`, `observe-views.ts:2213`, `forage.ts:592`, and `bees.ts:908`.
