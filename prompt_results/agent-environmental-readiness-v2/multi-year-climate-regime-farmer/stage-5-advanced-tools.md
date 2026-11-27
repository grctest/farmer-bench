# Stage 5 — Advanced tools (multi-year-climate-regime farmer)

**Stage question:** are regime controls reachable on the public tool surface for the agent to use?

Verdict: **Read surface exposed; control surface absent.** `get_climate` is registered and observable, but there is no mutation tool and no schema key to express a regime choice.

## What works

- `get_climate` is a registered tool in the `climate` domain (`src/farmbench/tools/registry/advanced-systems.ts#climateTool:1667-1698`, `phase:'*'`, `readOnly:true`), assembled at `src/farmbench/tools/registry.ts:184-186` (only `get_delegation_status` is filtered). It is reachable through the dispatcher in all phases.
- `get_extreme_outlook` (`src/farmbench/tools/registry/events.ts:91-144`) exposes calibrated extreme-pack trigger/status; `get_events` exposes stage summaries. These are adjacent regime-adjacent reads.
- `buildObservation` surfaces the climate block without requiring a tool call (`src/farmbench/engine/observe.ts:933-942`, `:1323`).

## What is broken / missing for an AI agent

1. **No mutation/control tool (Medium-High).** There is no `set_climate`, `set_regime`, `request_outlook` or similar entry in `advancedSystemsToolEntries` (`advanced-systems.ts:1667-1773`); all climate tools are reads. The persona's "regime controls" are therefore not agent-controllable. This is partly by design (regime is exogenous), but nothing lets the agent express a plan against the regime either.
2. **No schema support (Medium-High).** `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` contain no `regime`/`climate`/`outlook`/`campaignId` argument keys (the only climate-adjacent keys are weather/microclimate numerics at `:100-111` and `:554-557`). Even if a control handler existed, a native tool-caller could not express its arguments.
3. **No enabling tool on climate alerts (Medium).** `climateView` is data only; unlike the microclimate/incident branches there is no `climateAlerts()` in `buildObservation`, so a regime change is not pushed to the agent's alert stream.

## How to fix

- Add a read/write planning tool such as `plan_climate_strategy` in `advanced-systems.ts` that consumes `get_climate` + catalog and returns bounded crop/planting guidance (a plan artifact, not free physics changes).
- Add `regimeKind`, `targetYearIndex`, `outlookYears` keys to `ALL_TOOL_ARG_KEYS` / `TOOL_ARG_KEYS_BY_NAME` in `input-schema-fallbacks.ts` and regenerate the JSON.
- Emit a `climateAlerts()` entry with `code: 'CLIMATE_REGIME_ACTIVE'` and `enablingTool: 'get_climate'` from `src/farmbench/engine/observe-alerts.ts` into `buildObservation`.

Cross-refs: [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/tool-catalog#Info, compliance, and systems]], [[lat.md/tools#Observations]].
