# Verification - auto feeder (`auto_feeder`)

## Evidence classes

Every claim in this pack carries one class:

| Class | Used for |
|---|---|
| source-verified | registry entries, schemas, handlers, engine mutations, constants, gates, invariants, NAV seams - read from the current `src/` tree |
| committed-artifact | catalog rows (`src/farmbench/catalog/data/animals/animals.json`) and checked-in tests read as dated evidence of intent |
| runtime-probed | nothing in this pack |
| historical | earlier audit ids cited by the prompt notes (AF-M1, AF-M2, A-F3, AF-03, AF-04); none was used to establish current status |

## Run configuration

No run was performed, so no seed, ruleset, opening scenario or horizon produced evidence. The persona configuration this audit was written for - a fixed seed, `realism_v1`, a standard opening with a 40+ head livestock enterprise and a 365-day horizon - is recorded only as the intended probe setup. The economic figures are arithmetic on published constants, not a seed result.

## Source and corpus inspected

Shared corpus: the non-test Markdown directly under `lat.md/` (scheduler, land-water, weather, community-welfare, enterprise-economics, scoring, finance-night, environmental-systems, tool-catalog, tool-domains, tool-plumbing, machinery-labor, livestock-systems, invariants, tools, simulation and the rest of the index), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish current status.

Pack-specific source:

- `src/farmbench/engine/automation-profiles.ts` - kinds, profiles, repair price, power table.
- `src/farmbench/engine/automation-assets.ts` - scale, purchase, wear, service, sale, observation, alerts, effects and exchange capabilities.
- `src/farmbench/engine/automation.ts` - Night loop, advisory path, power gate, wear rule, maintenance and labour charges.
- `src/farmbench/engine/automation-effects.ts` - `autoFeed` and the `auto_feeder` effect branch.
- `src/farmbench/engine/power-system.ts` - load, availability, outage, fuel, generator reserve, export.
- `src/farmbench/tools/registry/operations.ts` - `set_automation`, `buy_automation`, `sell_automation`, `service_automation`, `get_automation_status`, `report_grid_outage`, `get_power_status`.
- `src/farmbench/tools/registry.ts`, `src/farmbench/tools/input-schema-fallbacks.ts` - provider schema projection (`fallbackInputSchema`, `mutationToolArgKeys`, `fallbackArgKeysFor`, `COMMON_TOOL_ARG_KEYS`).
- `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/scheduler/capacity.ts` - Night caller and labour-credit path.
- `src/farmbench/engine/tick.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/state/invariants-advanced-systems.ts` - tick ordering and automation invariants.
- `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts` - automation desk, power view and alert fan-in.
- `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/direct-channels.ts` - NAV buckets and the labour rate.
- `src/farmbench/engine/livestock.ts`, `src/farmbench/engine/livestock-tick.ts` - reserve consumption and per-tick feed gate.
- `src/farmbench/engine/state/advanced-systems-state.ts` - rule kinds and rule record.
- `src/farmbench/catalog/data/animals/animals.json` - daily feed by species.

Checked-in tests were read as committed artifacts, never run: `tests/unit/engine/costed-automation.test.ts`, `tests/unit/engine/automation-maintenance.test.ts`, `tests/unit/automation-fixes-rules.test.ts`, `tests/unit/engine/automation-effects-model.test.ts`.

## Probes

One static schema probe: a short script called `providerVisibleTools()` from `src/farmbench/tools/registry.ts` and printed the property names of the eight automation/power tools. It made no dispatcher call, advanced no clock and mutated no state. It established:

- `buy_automation` lacks `linkedId`.
- `report_grid_outage` lacks `days`, `cause` and `extend`.
- `set_automation` lacks `assetId`.
- `refuel_generator` exposes only `litres`.

No `bun test`, no full check chain, no live model provider and no fixed-seed 365-day run were executed.

## Limits

- Source inspection proves registration, wiring, schema shape and arithmetic; it cannot prove that a seeded dispatcher path succeeds. No stage is claimed as runtime-working.
- The economic table is arithmetic on published constants with stated assumptions (direct labour rate as the value of an hour, 365 executed Nights, continuous service); it proves a negative/break-even structure, not the absence of every profitable strategy.
- Second-season persistence is structural (state lives in `extendedSystems`/`automation` and re-arms by year stamp) but was not round-tripped at runtime.

## Prompt premise corrections

- The prompt lists five `AUTOMATION_RULE_KINDS`; source has six (adds `set_milking`).
- The prompt says service restores condition "at 180,000¢"; source prices it pro-rata (`automationRepairCostCents`), 180,000¢ only at condition 0.
- The prompt suspects `automationServiceObservation`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` have test-only callers. All three have production callers (operations.ts, observe-views.ts) - refuted.
- The prompt notes AF-03/AF-04 as not reproducible: confirmed (`applied` derives from `didWork`, which excludes no-op notes; an unlinked feeder returns `AUTOMATION_NO_HERD`).
- Resolved and not re-reported: `sell_automation` exists and is live; condition decays through `useAutomationAsset`; the worn-out alert names `service_automation`; provider schemas are closed objects.

Back to the [pack index](README.md).
