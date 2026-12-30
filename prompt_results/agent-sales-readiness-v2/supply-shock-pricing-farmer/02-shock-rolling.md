# Stage 2 — Shock rolling

**Question:** does `rollSupplyShocks` draw seeded shocks from the catalog on a
live caller?

## Live caller chain

`src/farmbench/engine/supply-shocks.ts#rollSupplyShocks` has one production
caller: `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks`, which calls
it once on the first day of a new `yearIndex` (`lastUpdateYearIndex` gate).

The live chain is:

1. `src/farmbench/catalog/loader.ts#loadCatalogBundle` loads
   `src/farmbench/catalog/data/supply-shocks/shocks.json`.
2. `src/farmbench/engine/systems.ts#catalogSystemOptions` constructs
   `createSupplyShockSystem({ definitions: catalog.supplyShocks.shocks, products: catalog.products })`.
3. `src/farmbench/engine/systems.ts#createStandardSystems` registers the
   `supplyShocks` tick system.
4. `src/farmbench/runner/dispatcher.ts#createSession` passes the catalog
   system options into the session; the system's `run` method receives
   `completedClock` and `systemSeed(context)` (the run seed).
5. `src/farmbench/engine/tick.ts#runTick` executes the system on the night
   tick of day 1 of each year.

`lat.md/events-markets.md#Supply shocks and competitors` documents the same
roll, and `lat.md/catalog-domains.md#Products, markets, and finance` describes
the catalog load path.

## Seed / catalog evidence

`probes/probe-supply-shock-roll.ts` calls
`rollSupplyShocks({ seed, definitions, yearIndex, day: 1 })` with the loaded
catalog definitions and checks seeds 1–60:

- Catalog probabilities: fuel `0.05`, fertilizer `0.08`, parts `0.10`,
  grid `0.04`, bridge `0.03`, broadband `0.04`.
- **Seed 1 rolls nothing in years 0, 1 and 2.**
- First seed with an input shock in year 0: **seed 10** (`shock-fuel-rationing`).
- First fertilizer seed: **seed 13** (`shock-fertilizer-spike`).
- Seeds 30 and 43 roll two shocks in the same year.

Runtime confirmation through the dispatcher (seed 10 and seed 13,
`probes/probe-supply-shock-full-year.seed10.ts` and
`probes/probe-supply-shock-fertilizer.seed13.ts`):

- Seed 10: after the first `advance_one_day`, `get_supply_shocks` returned
  active `SS-0-shock-fuel-rationing`, started day 1, expired day 29.
- Seed 13: active `SS-0-shock-fertilizer-spike`, started day 1, expired day 72.
- Seed 1: after the first `advance_one_day`, `get_supply_shocks` returned
  `active: []` and diesel remained `120` c/L, multiplier `1`, ration `100`
  (`probes/probe-supply-shock-seed1.ts`).

## Findings

### F3 — seed 1 never exercises the mechanic (Medium, reachability)

The prompt suggests playing a fixed seed "for example `--seed 1`". Seed 1
rolls no supply shock in year 0 (nor years 1–2), because the annual input
probabilities are only 5% for fuel and 8% for fertilizer. A full 365-day run
on seed 1 therefore contains no active shock to observe, quote, ration or
settle: the persona's whole edge is untestable on that seed.

**Fix options:**

- Document a known shock seed (seed 10 for fuel, seed 13 for fertilizer) in the
  persona prompt and the benchmark seed set, or
- guarantee at least one input-side shock per standard season via a
  calibration change in `src/farmbench/catalog/data/supply-shocks/shocks.json`
  (raise `annual_probability`), or
- add an engine option / scenario fixture that seeds a fuel or fertilizer
  shock for scenario runs without changing the canonical leaderboard seed.

### F2 — difficulty does not scale supply-shock frequency (Medium, wiring)

`src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks` computes:

`input.frequencyMultiplier ?? input.state.runConfig?.shockFrequencyMultiplier ?? 1`

`resolveRunConfig` (`src/farmbench/engine/run-config.ts#resolveRunConfig`)
deliberately stores `shockFrequencyMultiplier` only when it is <= 1; hard and
stress tiers derive their multipliers (1.5 / 2.5) through
`src/farmbench/engine/run-config.ts#shockFrequencyMultiplierFor`, which the
event system calls (`src/farmbench/engine/events.ts`). The supply-shock system
never calls `shockFrequencyMultiplierFor`, so hard/stress difficulty increases
event frequency but leaves supply-shock frequency at 1.0.

**Fix:** use `shockFrequencyMultiplierFor(input.state.runConfig)` in
`advanceSupplyShocks` when `input.frequencyMultiplier` is absent, matching the
event system and the difficulty docs (`lat.md/runner-scripts.md#Difficulty,
conduct, and stewardship`).

## Verdict

**Pass with caveats.** `rollSupplyShocks` draws seeded catalog shocks on a
live tick caller; reachability is real on seeds 10/13, but the suggested seed 1
is unexercised and hard/stress difficulty ignores the supply-shock multiplier.
