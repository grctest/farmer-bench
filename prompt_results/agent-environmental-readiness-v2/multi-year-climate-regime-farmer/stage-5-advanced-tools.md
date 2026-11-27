# Stage 5 — Advanced tools

**Question:** are regime controls reachable on the public tool surface for the agent to use?

## Source-verified answer

**Read-only.** `advancedSystemsToolEntries` (`src/farmbench/tools/registry/advanced-systems.ts:1918-1939`) contains `climateTool` but no regime-control entry. `get_climate` has `readOnly: true`, `action: 'get_regime'`, phase `*`, and only reads `state.climate` plus the catalog definition (`:1791-1822`). There is no `set_regime`, no regime-arming tool, and no multi-year outlook request tool.

Related reads that do exist:

- `get_extreme_outlook` (`src/farmbench/tools/registry/events.ts:95-144`) publishes heat-dome trigger, enabled pack, armed-this-year and hot-day streak, with `enablingTool: 'get_events'`.
- `weather` and `climate` blocks in `get_observation` publish the current-day regime-adjusted weather and the active regime (`observe-views.ts:2383-2398,2583-2584`).
- Schema fallbacks: `get_climate` has no entry in `tools/input-schema-fallbacks.json` (it needs no arguments); `get_events` and `get_field_status` do have closed fallback key sets, so read calls validate.

## Assessment

- The absence of controls is **by design** — regimes are exogenous and selected by the seeded `weather` stream — so it is not a dead-end bug. However, the prompt's stage-5 expectation ("regime controls reachable on the public tool surface") is **not met**: the agent can only read and adapt, never choose or shift the baseline.
- The stale `get_climate` description (stage 1) is the actionable tool-surface defect.

**Verdict:** partial — observation and read tools work; no control surface exists or is advertised. **Runtime-probed: none.**
