# Stage 1 - Orientation

Prompt stage 1: do observation tools surface the active domains, capabilities
and current farm plan before the pivot?

## What works

- `buildObservation` publishes `domains: activeDomains(state)` and
  `capabilities: domainCapabilityMap(state)` on every observation -
  `src/farmbench/engine/observe.ts:3668-3669`; shapes at
  `observe.ts:2282-2290`.
- The current whole-farm plan is projected as `farmPlan` from
  `latestFarmPlan(state)` - `observe.ts:3344`, `3674`; absent when no plan is
  filed, so the agent cannot mistake "unfiled" for "empty plan".
- Dedicated reads exist: `get_farm_plan_status` returns the plans, the current
  one and an alert count (`src/farmbench/tools/registry/farm-plan.ts:100-120`),
  and alerts surface an unfiled year or an amendment
  (`src/farmbench/engine/farm-plan.ts:227-253` via
  `observe-alerts.ts:2795`).
- Capability alerts publish the same map (`observe-alerts.ts:1723`), so a
  domain that claims enabled without present state is visible before it
  throws (`active-domains.ts:110-118`).

## What is broken or missing

1. **The domain projection has no land concept (MP-01).** `activeDomains`
   reports `farm` plus livestock/apiary+bees/machinery/storage/manure/
   aquaculture only - `active-domains.ts:11-37`. `buy_land` changes parcels,
   fields, leases and the ledger (`tools/registry/leases.ts:940-1030`) but can
   never appear here. The agent cannot confirm the land leg of the pivot from
   the surface the prompt tells it to re-check.
2. **`bees` has no capability entry (MP-03).** `activeDomains` pushes both
   `apiary` and `bees` (`active-domains.ts:17`), but `domainCapabilityMap`
   lists livestock, apiary, machinery, storage, manure, aquaculture and
   extendedSystems only (`49-108`). A domain is published without a
   validation entry.
3. **The opening farm already owns most domains.** The starting state carries
   a layer herd, a starting machinery fleet and structures -
   `src/farmbench/engine/scenario.ts:228-242`, `590`, `779-784` - so livestock,
   machinery and storage are active before any pivot. Only apiary/bees can grow
   from the four named tools.
4. **`Observation.systems` is not the real tick set (MP-02).** It comes from
   `observedSystemNames(state)` (`observe.ts:3670`), which rebuilds the name
   list from *state presence* (`3120-3132`). The live session assembles systems
   from *catalog options* and always includes livestock/apiary when their
   catalogs are loaded (`dispatcher.ts:414-447`, `facade.ts:308-318`). Before
   the pivot the agent is shown a system list missing `livestock`/`apiary` even
   though both run every tick; after establishing bees, `apiary` appears. The
   agent-visible set changes exactly when the real set does not.

## Fix

- Add a `land` domain (for example owned acres or parcel count) to
  `activeDomains` and a matching capability entry, or document explicitly that
  land is core state and never domain-tracked.
- Add a `bees` capability entry (enabled/present from `state.apiary`).
- Feed the real assembled names into observation: `ObservationOptions.systemNames`
  already exists (`observe.ts:2901`, used at `3670` and in the prompt
  fingerprint at `724-726`) but no caller supplies it. Pass
  `session.expectedSystems` from the runner/observation call sites, or derive
  from `createStandardSystems` with the same options instead of from state.
