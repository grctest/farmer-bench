# Stage 1 — Orientation

Question: before each Night, can the agent see automation profiles, power status and service state?

## What works [source-verified]

- `get_automation_status` (`src/farmbench/tools/registry/operations.ts:922`) publishes installed assets with `wornOut: asset.conditionPct <= 0`, `serviceDue`, an `enablingTool: 'service_automation'` when due, and `powerAvailable: powerAvailable(state)` (`:938-986`). `get_power_status` (`:996`) exposes the power seam. `buy_automation` and `service_automation` are registered in the same tool group; `AUTOMATION_ASSET_PROFILES` is passed into the status result at `:949`.
- `src/farmbench/tools/registry/observability.ts#liveGridSummary` is unrelated; grid status does not carry automation state.
- `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES:65` publishes capital, annual maintenance, `powerKw`, labour saved, still-required hours, `minScale`, `scaleBasis` and `ruleKind` for every kind.

## Runtime probe [runtime-probed]

`state.ts` constructed a state with one `security_camera` at condition 100, grid down and generator 0 kW. `runNightAutomations` recorded `power_unavailable` for both the rule and the asset, and `applyAutomationEffect` produced one notice with unchanged state. `state2.ts` with grid up produced one execution and condition 99.

## What is broken or missing

- **F1** — the status view makes asset condition and power visible, but does **not** make the rule binding visible: an unbound asset reports `no_enabled_rule` only in the Night execution log, not in status. An agent can see a serviced, powered asset and still get no effect.
- The docs (`lat.md/scheduler.md#Capital automation`) state that a serviced, powered asset acts every Night without any rule; the code contradicts this (stage 4). Status does not warn about the mismatch.
- No `dry_run` preview of a Night pass through `runNightAutomations` is exposed; `DRY_RUN_DOMAINS` covers machinery/labor/etc. but not automation (`lat.md/tool-domains.md#Schema fallbacks`).

## Fix

Add `boundRuleIds`, `enabledRules` and a `willExecuteTonight` projection to `get_automation_status`, derived from `boundAssetIdsForRules` and `powerAvailable`, so an agent sees before Night whether an asset will act. Document the rule requirement in `lat.md/scheduler.md#Capital automation` or remove it from the engine (F1 fix).
