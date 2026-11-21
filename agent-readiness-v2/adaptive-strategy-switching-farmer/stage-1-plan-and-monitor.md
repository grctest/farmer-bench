# Stage 1 — Plan and monitor

**Intended behavior (from docs).** The agent files a whole-farm budget, reads the lever catalog, climate and market reports, and keeps alerts/deadlines in view before committing to the crop base. `lat.md/runner-scripts.md#Whole-farm planning and budgeting` defines `record_farm_plan`/`farmPlanBudget`/`farmPlanVariance`; `lat.md/tool-catalog.md#Money and risk` and `lat.md/tools.md#Observations` define the discovery and observation surface; `lat.md/events-markets.md#Market report rhythm` and `lat.md/weather.md#Climate regimes` define the reads.

## What works now

- `record_farm_plan` is callable (`tools/registry/farm-plan.ts:22-57`, phase `M/A/E`) and stores a transparent caller-supplied budget with no hidden-yield leakage. Probe: filed on day 1 → OK (`FARMPLAN-0-1`).
- `get_farm_plan_variance` (`tools/registry/farm-plan.ts:63-92`, phase `*`, read-only) computes variance from real engine outputs — `buildFinancialReport`, `upcomingObligationItems(30)`, `buildBalanceSheetReport` (`engine/farm-plan.ts:154-183`).
- `get_profit_levers` (`tools/registry/profit-levers.ts:17`) returns the full 21-entry prerequisite catalog; `get_climate` and `manage_markets` remain available as pull reads.
- `get_observation` is rich: fields, herds, `readiness` (crew roles/skill/fatigue at `observe.ts:553-573`), `pendingInputs`, work-order alerts, `deadlines`, `notices`, postings, previous-day result. `crewHint` naming `hire_worker` is emitted when no hand is employed (`observe.ts:850-852`).
- **FIXED:** observations now publish up to four opportunity objects with `id`/`tool`/`label`/`requires` (`observe.ts:841-848`, `MAX_OBSERVED_OPPORTUNITIES = 4` at `:29`; catalog entries at `profit-opportunities.ts:15-142`). Probe returned four rich objects.
- **FIXED:** insurance deadlines now surface on a 60-day horizon (`observe.ts:723-727`, `NAMED_DEADLINE_HORIZON_DAYS = 60` at `:35`) with `sales_closing`/`acreage_report`/`premium_due` entries (`observe.ts:1319-1341`) and correct year arithmetic (`daysUntilYearDay`, `:1263`).

## What is broken or missing now

1. **The plan is immutable once filed.** `recordFarmPlan` rejects a second plan for the year (`engine/farm-plan.ts:104-106`, `PRECONDITION_FAILED`); `MAX_FARM_PLANS` caps retention (`:107-109`). Probe: day-1 re-file → `PRECONDITION_FAILED`. `get_farm_plan_variance` ignores its own `planId` argument and always uses `latestFarmPlan(state)` (`tools/registry/farm-plan.ts:72-81`). **Fix:** add an `amend` path with `supersedes` and honour `planId` (finding S2).
2. **The lever view still cannot suggest a pivot.** The 21-entry catalog has no `buy_livestock`/`buy_land`/`hire_worker`/`buy_machine` entry; `herd` requires 'an owned herd' and `bees` requires 'an apiary' (`profit-opportunities.ts:88-99`). Worse, the top-4 slice never rotates — after a full pivot the probe still saw `[crop, value_added_line, direct_sale, perennial]` (finding N1). **Fix:** add acquisition levers and rank by current relevance before slicing.
3. **Signals do not push in time.** Staged event warnings (`engine/events.ts:303,330`) have no call sites; `buildObservation` admits only active events (`observe.ts:630-633`). Climate regime changes emit no notice (`engine/weather.ts:590-605`). Notices remain a blind 100-item tail with no `enablingTool` (`observe.ts:26,731-744`). **Fix:** wire watch/warning alerts, emit `CLIMATE_REGIME_CHANGED`, select notices by severity (S1).
4. **Reads consume the scarce round budget** (morning 5 / afternoon 4 / evening 4 / night 0, `engine/clock.ts#PHASE_WINDOWS`), and `plant_field` requires `seedUnits`/`seed_units` (schema validation). **Fix:** batch reads and publish required args in tool descriptions (S8).

## Agent-facing guidance

Use `get_profit_levers` rather than only `opportunities` for the full catalog, but expect even that list to lack bootstrap acquisitions. Treat `get_farm_plan_status` as the source of truth for plan existence and expect a re-file to fail; poll `get_climate`, `get_supply_shocks`, `get_insurance_status` and `manage_markets calendar` explicitly because weather/climate pushes do not reach observations today.
