# Verification - egg collector (egg_collector)

## What was verified

Every claim in this pack is labelled with one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (a checked-in catalog row or constant table), **runtime-probed** (an executed run), or **historical** (an earlier audit, prompt note or changelog statement). This pack uses no **runtime-probed** claim.

This is a source-only audit: no `bun test`, no check chain and no live model provider were run. No dispatcher probe was authorized, so every dynamic path is marked not re-probed.

## Fixed scenario recorded for every claim

| Knob | Value |
|---|---|
| Seed | `farmbench` (the `runNightAutomations` default; the scheduler forwards the run seed when set) |
| Ruleset | `realism_v1` |
| Opening scenario | `buildStartingState(catalog)` plus one layer herd of 200 head and 10,000,000c opening cash |
| Entity | one `egg_collector` bought on day 1 morning, `overnight_work_continuation` rule bound to it |
| Horizon | 365 days / 1,460 ticks; second season `yearIndex: 1` |
| Runtime probe | none |

## Sources inspected

Docs (design map): the non-test Markdown under `lat.md/` that governs this entity - `scheduler.md`, `tool-catalog.md`, `tool-domains.md`, `tools.md`, `tool-plumbing.md`, `machinery-labor.md`, `land-water.md`, `weather.md`, `community-welfare.md`, `enterprise-economics.md`, `scoring.md`, `finance.md`, `finance-night.md`, `environmental-systems.md`, `simulation.md`, `invariants.md`, `precision-agronomy.md`, `spatial-realism.md`, `providers.md`, `design-decisions.md` - plus root `README.md` and `CHANGELOG.md`. No file under `plans/` or `deferred/` was used for current status.

Source:

- `src/farmbench/engine/automation-profiles.ts` - kinds, profiles, repair price, power table.
- `src/farmbench/engine/automation-assets.ts` - purchase, scale, wear, service, sale, maintenance, labour, service observation, alerts, exchange capabilities.
- `src/farmbench/engine/automation-effects.ts` - `autoEggCollection`, `AUTO_EGG_DOZENS_PER_HEAD`, `EGG_CENTS_PER_DOZEN`, `applyAutomationEffect`.
- `src/farmbench/engine/automation.ts` - `runNightAutomations`, `executeAutomationAsset`, annual and labour charges.
- `src/farmbench/engine/power-system.ts` - `powerAvailable`, `generatorUsable`, `installedAutomationLoadKw`, `advancePowerNight`, `installGenerator`, `lowGeneratorReserveAlert`.
- `src/farmbench/engine/scheduler/index.ts` - Night caller.
- `src/farmbench/engine/scheduler/capacity.ts` - overhead reserve and labour saving.
- `src/farmbench/engine/species-husbandry.ts`, `poultry.ts`, `grazing.ts` fixtures, `livestock-tick.ts`, `livestock-tick-helpers.ts`, `livestock.ts` - egg accrual, floor eggs, manual chore.
- `src/farmbench/engine/scoring.ts` - automation NAV bucket, power-continuity write-down, haircuts.
- `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts` - observation and alert wiring.
- `src/farmbench/engine/state/advanced-systems-state.ts`, `invariants-advanced-systems.ts`, `invariants-extra.ts`, `invariants-livestock.ts`, `invariants.ts` - persisted shapes and the hub.
- `src/farmbench/tools/registry/operations.ts`, `infrastructure.ts`, `species-husbandry.ts`, `schema-extras.ts`, `input-schema-fallbacks.ts`, `registry.ts` - tool entries, schemas, admission.
- `src/farmbench/runner/tool-validation.ts`, `dispatcher.ts`, `limits.ts` - validation and invocation boundary.
- `src/farmbench/engine/ledger.ts`, `tax.ts`, `core/ids.ts`, `core/clock.ts` - posting, income accounts, id allocation, calendar.
- Catalog: `catalog/data/animals/animals.json` (layer 0.85 eggs/head/day), `catalog/data/products/livestock.json` (eggs 320c/dozen).
- Committed test/artifact evidence read (not run): `tests/unit/engine/automation-maintenance.test.ts` and the `unit-engine.md` summaries of automation tests.

## Probes

None. No public-dispatcher probe, no fixed-seed run, no `bun test`. Source-derived arithmetic is used only to prove bounds or impossibilities, never to claim a dispatcher path succeeds.

## Limits

- Source inspection proves registration, wiring and arithmetic; it cannot prove a seeded 365-day run completes without a harness fault, nor that an agent can discover the sequence in practice.
- Economic figures are arithmetic on catalog and engine constants for the fixed scenario, not a profitable seed. Prices vary with market multipliers, welfare/housing premiums and weather, so the conclusion is a band, not a precise forecast.
- The second-season persistence claim is read from the state model and `advancePhase`, not demonstrated by a run.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, gates, arithmetic, callers |
| committed-artifact | egg price, lay rate, opening cash, profile tables in TS |
| runtime-probed | nothing in this pack |
| historical | E-F1, A-F1, A-F2, A-F3 from earlier waves (treated as resolved, not re-reported) |
