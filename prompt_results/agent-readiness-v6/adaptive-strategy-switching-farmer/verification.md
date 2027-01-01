# Verification

Static verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime probe
was run. Evidence header: seed `--seed 1` (planned), ruleset `realism_v1`, opening `standard`,
horizon 365 days / 1,460 ticks.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Imports/callers traced |
|---|---|---|---|---|
| `src/farmbench/engine/active-domains.ts#activeDomains` | yes | yes | yes | `hasDomain`, `dispatcher`, `observe`, `registry` |
| `src/farmbench/engine/active-domains.ts#domainCapabilityMap` | yes | yes | yes | `observe`, `enterpriseCapabilityReport` |
| `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` | yes | yes | yes | `facade.ts#endPhase`, `createRun` |
| `src/farmbench/engine/state/types.ts#FarmState` | yes | yes | yes | compatibility hub re-export |
| `src/farmbench/engine/state/types.ts#ExtendedSystemsState` | yes | yes | yes | seam hub |
| `src/farmbench/engine/systems.ts#createStandardSystems` | yes | yes | yes | `facade.ts#endPhase`, `dispatcher.ts#createSession` |
| `src/farmbench/engine/systems.ts#standardSystemNames` | yes | yes | yes | `facade.ts`, `dispatcher.ts` expected set |
| `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` | yes | yes | yes | `runTick` validation |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | `facade.ts#endPhase` |
| `src/farmbench/runner/dispatcher.ts#createSession` | yes | yes | yes | runner/season entry |
| `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/engine/farm-plan.ts#recordFarmPlan` | yes | yes | yes | `farm-plan.ts` tool handler |
| `src/farmbench/engine/farm-plan.ts#farmPlanVariance` | yes | yes | yes | `get_farm_plan_variance` |
| `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` | yes | yes | yes | `get_profit_levers`, `observe` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `get_observation` |
| `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions` | yes | yes | yes | `set_resume_conditions` |
| `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | yes | yes | yes | `runScheduler`, `get_work_order_resume`, `resume_work_order` |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | `createSchedulerSystem` |
| `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | provider session boundary |
| `src/farmbench/tools/registry/leases.ts#leasesToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/engine/run-config.ts#resolveRunConfig` | yes | yes | yes | `facade.ts#createRun` |
| `src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState` | yes | yes | yes | **no production caller** (tests only) — F15-06 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | `scoreFarmRun` consumers |
| `src/farmbench/engine/state/nav.ts#assessNavAcrossStates` | yes | yes | yes | public engine/ops API |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | `tick.ts`, `facade.ts`, `dispatcher.ts` |
| `src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState` | yes | yes | yes | `invariants.ts` hub |
| `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState` | yes | yes | yes | `invariants.ts` hub |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | `registry-types.ts` |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | `dispatcher.ts` |

## Tool surface checks (source-verified)

| Check | Result |
|---|---|
| All prompt-named tools registered exactly once (`record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`, `get_climate`, `get_weather_forecast`, `manage_markets`, `get_events`, `get_observation`, `get_action_capacity`, `create_lease`, `buy_land`, `hire_worker`, `buy_machine`, `activate_work_order`, `cancel_work_order`, `terminate_crop`, `terminate_intercrop`, `terminate_land_enterprise`, `fire_worker`, `sell_machine`, `retire_enterprise`, `set_resume_conditions`, `resume_work_order`, `get_work_order_resume`, `advance_one_day`, `manage_bees`, `manage_poultry`, `buy_livestock`) | yes, one entry each in `TOOL_REGISTRY` |
| Placeholder / shadow registrations among the above | none (`placeholder !== true`, `agentSafe` default) |
| `availableToolsForState` gating for pivot tools | `manage_bees`, `buy_livestock`, `manage_poultry`, `retire_enterprise`, `create_lease`, `buy_land`, `fire_worker`, `sell_machine`, `terminate_land_enterprise` are ungated; `hire_worker` gated by `externalLaborAllowed`; `LIVESTOCK_ONLY_TOOLS` gates `manage_herd_work`/`sell_product` etc. once a herd exists |
| Schema alias admission (`target` for `retire_enterprise`) | supported by hand-written `inputSchema` and `TOOL_ARG_KEYS_BY_NAME.retire_enterprise` |
| Dispatcher validation/normalization | `normalizeToolArgKeys` then `validateToolArgs` (AJV), then handler; content-addressed idempotency key includes phase/day/year |
| Fixed canonical system set across pivot | `createStandardSystems`/`standardSystemNames` include livestock/apiary unconditionally when catalogs are supplied; `CANONICAL_SYSTEM_ORDER` is asserted by `runTick`; new domains advance in existing slots |
| Domain activation evidence | `activeDomains` derives `livestock`/`apiary`/`bees`/`machinery`/`storage`/`manure`/`aquaculture` from state; `assertDomainCapabilities` guards enabled-without-state |
| Invariant gate after tool mutation | `invokeToolCore` runs `assertStateInvariants(nextState)` for any non-read-only tool → `fire_worker` defect F15-04 |
| Carry-over wiring | `runScheduler` Night pass runs `runNightAutomations`, stale-pause cancel (`>= AUTO_CANCEL_PAUSED_DAYS = 21`), owner pause, operator release, stale machine release; `autoResumeDecision` shared with `get_work_order_resume` and manual resume |

## Source files cited

- `src/farmbench/engine/active-domains.ts` — present
- `src/farmbench/engine/farm-plan.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/profit-opportunities.ts` — present
- `src/farmbench/engine/run-config.ts` — present
- `src/farmbench/engine/scheduler/carry-over.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/systems.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/state/nav.ts` — present
- `src/farmbench/engine/state/opening-scenarios.ts` — present
- `src/farmbench/engine/state/types.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/livestock/apiary.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-bees.ts` — present
- `src/farmbench/tools/registry/diversification.ts` — present
- `src/farmbench/tools/registry/farm-plan.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/intercropping.ts` — present
- `src/farmbench/tools/registry/labor.ts` — present
- `src/farmbench/tools/registry/land-auctions.ts` — present
- `src/farmbench/tools/registry/land-enterprises.ts` — present
- `src/farmbench/tools/registry/leases.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/scheduler.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/state-seams.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/architecture.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/runner-scripts.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/season-workflows.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |

## Summary

- Anchors checked: 38; missing: 0; unexported: 0.
- Anchors without production callers: 1 (`buildOpeningState`, test-only → F15-06).
- Prompt-named tools missing: 0.
- Runtime-probed: 0 (static only).

## Post-implementation verification (2026-12-30)

Commands run after implementing F15-02, F15-04, F15-05 and F15-06:

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-adaptive-strategy.test.ts` | pass — 6 pass, 0 fail, 41 expect() calls |
| `bun test tests/unit/agent-readiness-wave-h.test.ts` | F15-05 resume test passes; 13 pass, 1 pre-existing failure in the file's IE-2 fixture (`state clock tick/day/phase dimensions disagree`, unrelated to F15) |
| `bun test tests/unit/engine/p2-capacity-night-controls.test.ts` | F15-05 fixture updated; 16 pass, 4 pre-existing fixture failures (`FIELD_NOT_TRAFFICABLE` / `WEATHER_WINDOW_CLOSED` blocked by a state clock fixture invariant, and `UNKNOWN_TOOL` vs `NOT_FOUND`; none touch F15 code paths) |
| `bun test tests/unit/engine/p1-enterprise-arbitration.test.ts -t "retiring an enterprise"` | pass — 1 pass, 0 fail (existing retire test still passes with the settled livestock retirement) |
| `bunx biome check --write <touched files>` | pass with warnings only — 0 errors |
| `bun run types` | started, but the full-repo `tsc --noEmit` did not finish in the sandbox before interruption; see note below |

Notes:

- `bun run types` (full-repo `tsc --noEmit`) and a reduced-file `tsc -p` run using the repo compiler options did not finish in this sandbox (both ran for several minutes with no output before interruption). Runtime/module checks (`bun test` and direct module imports) and `biome check` were used instead.
- No golden/reference artifacts were regenerated.
- The pre-existing failures above are unrelated to F15 and are not muted; they were visible before the F15 changes in shared-tree runs.
