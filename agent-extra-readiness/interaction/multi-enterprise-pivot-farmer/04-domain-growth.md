# Stage 4 — Domain growth

## Question

After the four concrete purchases, do the livestock, bee, machinery and land domains and capabilities actually appear in `activeDomains` / `domainCapabilityMap`?

## Intended contract (docs)

`lat.md/state-model.md#Active domains` (lines 31–35): "Optional enterprises activate from state presence, not from configuration flags"; `activeDomains` resolves what is live and `domainCapabilityMap` reports capabilities. The prompt's lens assumes a seeded pivot into livestock, bees, machinery and land "grows active domains."

## What works

- `activeDomains` is live on both the dispatcher and observation paths: `src/farmbench/runner/dispatcher.ts:1075` includes `activeDomains: activeDomains(session.run.state)` in tool results, and `src/farmbench/engine/observe.ts:1223` publishes `domains`. The seed-1 probe's post-pivot `get_observation` domains matched the direct call exactly.
- `hasDomain` gates livestock-only tools at `src/farmbench/tools/registry.ts#availableToolsForState:480-491` and `dispatcher.ts:1067`. After the pivot, `manage_water` (a livestock-prerequisite tool) became available in the morning phase; probe `livestockToolsNowAvailable: true`.
- The bee domain grew as designed: `state.apiary` 0 → 1 made `activeDomains` add both `apiary` and `bees` (`active-domains.ts:16-18`), and `domainCapabilityMap` apiary flipped `enabled:false → enabled:true, present:true`.
- `domainCapabilityMap` is live in validation: `assertDomainCapabilities` (`active-domains.ts:110-118`) is called at `src/farmbench/engine/facade.ts:155` (create), `:211` (restore) and `:271` (night/validate tick), and its output is `ok` before and after the pivot.

## What is broken or missing for an AI agent

- **Land is not a domain at all.** `active-domains.ts#activeDomains:11-35` has branches for livestock, apiary/bees, machinery, storage, manure and aquaculture — no land branch. `domainCapabilityMap:49-107` likewise has no land entry. Probe after a *successful* `buy_land` (`F-002`, 35 owned acres): `hasLandDomain: false`, domains unchanged from before the land purchase.
- **Three of the four purchases add no domain because the opening state already has them.** Seed-1 opening: `livestock.length = 1`, `machinery.machines.length = 10`, `structures.length = 6`, so `activeDomains` already returns `[farm, livestock, machinery, storage]`. Probe `gained` after all four purchases = `['apiary','bees']` only. The documented "pivot grows active domains" is true only for the bee branch under this seed and opening scenario.
- **Capability `present` does not mean configured.** At opening, apiary is `enabled:false, present:true` while `state.apiary` is empty (because `present` is `Array.isArray(...)` at `active-domains.ts:64,70,76`). Consequently the `domainCapabilityMap` misconfiguration alert in `src/farmbench/engine/observe.ts:1987-1995` can never fire for livestock/apiary/machinery/storage — `enabled` and `present` move together.
- The capability map is not surfaced as an observation field (stage 1), so an agent cannot see the `enabled`/`present` entries it would need to reason about domain growth.

## Fix

1. Add a land domain derived from owned parcels/fields in `src/farmbench/engine/active-domains.ts#activeDomains` (e.g. `if (state.land.parcels.some(p => p.tenure === 'owned')) domains.push('land')`) and a matching `domainCapabilityMap` entry with `present` from the same predicate; add a regression test that `buy_land` grows it.
2. Either document that domain growth tracks *kinds* not counts (and that seed-1 opens with livestock/machinery/storage already live), or introduce finer-grained domains (per-species herd, machine class) that change with concrete purchases.
3. Redefine `present` as non-empty configured state in `#domainCapabilityMap`, and publish the map in `buildObservation` so the alert at `observe.ts:1987` is reachable and agent-visible.

## Evidence citations

`src/farmbench/engine/active-domains.ts#activeDomains:11-35`, `#domainCapabilityMap:49-107`, `#assertDomainCapabilities:110-118`; `src/farmbench/runner/dispatcher.ts:1075`; `src/farmbench/engine/observe.ts:1223`, `1987-1995`; `src/farmbench/tools/registry.ts#availableToolsForState:474-493`; `src/farmbench/engine/facade.ts:155,211,271`; probe fields `orientation.observationDomains`, `prePivot.domains`, `prePivot.caps`, `domainGrowth.before/after/gained`, `domainGrowth.postPivot.hasLandDomain`, `pivotLand.domains`, `land-probe.domainsAfter`.
