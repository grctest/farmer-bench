# Verification — robotic milker (`robotic_milker`)

## Evidence classes

Every material claim in this pack carries one of:

| Class | Meaning | Used for |
|---|---|---|
| **source-verified** | Read from current `src/` (or evaluated statically from a pure exported function without running the simulation) | registry entries, handlers, engine mutations, constants, gates, invariants |
| **committed-artifact** | A checked-in catalog row or artifact | the dairy cow and parlor catalog prices cited in reachability |
| **runtime-probed** | An executed simulation run | **nothing** — no run was executed |
| **historical** | An earlier audit or prompt note | RM-01's former rule gap, RM-02/RM-03 prompt notes |

## Audit frame

No fixed-seed run was executed. The recorded frame for any future run is: seed `1`, ruleset `realism_v1`, opening scenario `buildStartingState` (10,000,000¢ cash, 60 layer head, no dairy herd, no automation assets), horizon 365 days / year 0. Source-derived arithmetic can establish an impossibility or a cost inversion; it cannot establish that a dispatcher path succeeds. No runtime success is claimed anywhere in this pack.

## Corpus read

Design docs: the non-test Markdown under `lat.md/` relevant to this entity (scheduler, machinery-labor, livestock, livestock-systems, land-water, weather, finance-night, enterprise-economics, scoring, environmental-systems, tool-catalog, tool-domains, tool-plumbing, tools, architecture, simulation, state-model, invariants, state-seams, glossary, design-decisions, error-model, runner-internals, persistence), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish current status.

Source inspected (primary):

- `src/farmbench/engine/automation-profiles.ts`
- `src/farmbench/engine/automation-assets.ts`
- `src/farmbench/engine/automation.ts`
- `src/farmbench/engine/automation-effects.ts`
- `src/farmbench/engine/state/advanced-systems-state.ts`
- `src/farmbench/engine/power-system.ts`
- `src/farmbench/engine/scheduler/capacity.ts`, `scheduler/index.ts`
- `src/farmbench/engine/machinery.ts` (parlor hours)
- `src/farmbench/engine/calibrated-livestock.ts` (dry-off)
- `src/farmbench/engine/dairy-operations.ts`
- `src/farmbench/engine/livestock-tick.ts`, `livestock-tick-helpers.ts`
- `src/farmbench/engine/tick.ts`, `clock.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`, `invariants-extra.ts`, `invariants-advanced-systems.ts`
- `src/farmbench/engine/observe-views.ts`, `observe-alerts.ts`, `observe.ts`
- `src/farmbench/tools/registry.ts`, `registry-types.ts`, `input-schema-fallbacks.ts`, `input-schema-fallbacks.json`
- `src/farmbench/tools/registry/operations.ts`, `scheduler.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`, `livestock.ts`
- `src/farmbench/runner/tool-validation.ts`, `dispatcher.ts`
- `src/farmbench/engine/scenario.ts` (opening state), `facade.ts`
- `src/farmbench/catalog/data/animals/animals.json`, `equipment.json`, `products/livestock.json`

## Static evaluations performed

These are in-process evaluations of pure exported functions, not simulation runs:

1. `exportToolSchemas()` key dump for `set_automation`, `buy_automation`, `sell_automation`, `service_automation`, `get_automation_status`, `manage_livestock`, `get_power_status`, `report_grid_outage` (confirmed missing `assetId` on `set_automation`, missing `linkedId` on `buy_automation`, missing `days` on `report_grid_outage`).
2. `validateToolArgs` on `set_automation` with `assetId`/`asset_id` (both accepted), `buy_automation` with `linkedId` (accepted), `report_grid_outage` with `days` (accepted), with `extend` (rejected), with `cause` (rejected).
3. `providerVisibleTools()` count for each in-scope tool (all exactly one).

No `bun test`, no full check chain and no live model provider were run. No dispatcher/session probe was authorized or performed.

## Probes

None. Every dynamic path (a real buy → set rule → Night execution, a full 365-day season, terminal state) is marked not re-probed.

## What this pack confirms, refutes or corrects

- **Confirms** the profile numbers, the 40-head dairy scale gate, the 20-asset cap, the `set_milking` rule authority (RM-01 resolved), condition wear/service, the 6 kW power gate, the live condition/reserve helpers, the automation NAV bucket and the resale path.
- **Refutes** the prompt's claims that `set_milking` is not in `AUTOMATION_RULE_KINDS`, that dry/zero-head herds are stamped and work always reported (RM-03), and that the service/reserve helpers are test-only.
- **Corrects** the prompt's “service restores to 100 at 900,000¢”: the repair is pro-rated and is 900,000¢ only at condition 0 (810,000¢ at the 10% due threshold).
- **Adds** the current-source defects RM-04, RM-05, RM-08, RM-06, RM-07, RM-09, RM-10, RM-11, RM-12, RM-13 and the Low findings.

## Limits

Source inspection proves registration, wiring and arithmetic; it cannot prove that a seeded dispatcher path succeeds, that a 365-day run reaches a terminal state, or that the milker is profitable on any seed. The economic statements in stage 12 are arithmetic on published constants with the stated assumptions, not a run result. The power-bucket finding (RM-12) is config-dependent (`enablePowerAvailabilityBucket`). The parlor-reserve finding (RM-04) is exact for the stated 40-cow 2× arithmetic and generalises with herd size.
