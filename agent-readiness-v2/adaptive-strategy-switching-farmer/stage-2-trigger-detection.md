# Stage 2 — Trigger detection (knowing *when* to pivot)

**Intended behavior (from docs).** A mid-season pivot is rational only if weather, events, shocks, subsidy/insurance windows and losses arrive **before** the decision deadline and name a tool that can act. `lat.md/events-markets.md#Events` promises events are "rolled, staged, revealed, and scored"; `lat.md/weather.md#Forecasts`/`#Climate regimes` cover forecasts and regime shifts; `lat.md/information-programs.md#Insurance` covers claim windows; `lat.md/tools.md#Observations` is the push channel.

## What works now

- Notices do reach `state.notices` from events, supply shocks, market reports and insurance (`engine/events.ts`, `engine/supply-shocks.ts`, `engine/market-rhythm.ts`, `engine/insurance-engine.ts`) and are read by `buildObservation` (`observe.ts:731-744`).
- Market-rhythm alerts are wired into `allAlerts` (`observe.ts:706`) and give ~7-day lead time.
- `get_supply_shocks` and `get_climate` are well-formed `phase: '*'` pull tools exposing active shocks/regimes and history.
- **FIXED:** insurance `sales_closing`, `acreage_report` and `premium_due` deadlines now appear on a 60-day horizon with correct year arithmetic (`observe.ts:723-727,1319-1341,1263`).
- Loss triggers are modeled: `report_crop_loss`/72-hour notice/appeal (`information-programs.md#Insurance`), emergency incidents with deadlines (`lat.md/runner-scripts.md#Emergency response playbooks`), `pendingInputs` reflecting rationing from supply shocks (`observe.ts` + `supply-shocks.ts`).

## What is broken or missing now

1. **Staged early-warning lifecycle is still dead code.** `stageForTick`/`isEventRevealed` (`engine/events.ts:303,330`) have zero call sites; `buildObservation` admits only already-active events (`observe.ts:630-633`). No pre-onset lead time, so the agent learns of a shock at onset. **Fix:** emit watch/warning alerts with a response tool (S1).
2. **Climate regime changes emit nothing.** `createClimateSystem.run` writes `climate` with no notice (`engine/weather.ts:590-605`); there is no climate alert source in `allAlerts` (`observe.ts:679-713`). Only `get_climate` pull exists. **Fix:** append `CLIMATE_REGIME_CHANGED` naming `get_climate` (S1).
3. **Notices are backward-looking, tool-less and tail-capped.** `NoticeObservation` has no `enablingTool`; `state.notices.slice(-MAX_OBSERVED_NOTICES)` with `= 100` (`observe.ts:26,731-744`) can drop a still-relevant earlier shock; there is no `supplyShockAlerts` source. **Fix:** add `enablingTool`, severity-based notice selection and a shock alert source (S1).
4. **Insurance claim windows are still not deadlines.** Enrollment/sales-closing/acreage/premium are now projected, but the 72-hour claim window is not an obligation/deadline item. **Fix:** add a claim-window obligation naming `report_crop_loss`.
5. **`farmPlanAlerts` is counted, not shown.** `engine/farm-plan.ts:195-211` produces an "unfiled plan" alert but `observe.ts` never imports it; `tools/registry/farm-plan.ts:110` only returns its length. Disclosure nuance per `lat.md/runner-scripts.md#Whole-farm planning and budgeting`; if wanted, spread it into `allAlerts`.

## Agent-facing guidance

Do not wait for a notification to pivot: explicitly poll `get_climate`, `get_supply_shocks`, `get_insurance_status`, `manage_markets calendar` and `get_farm_plan_variance` each morning. The push channel describes what already happened (and only the last 100 notices), not what is about to.
