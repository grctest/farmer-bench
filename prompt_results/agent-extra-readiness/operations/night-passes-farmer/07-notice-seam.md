# Stage 7 — Notice seam

## Question

Do most rule kinds emit `no_execution_seam` notices instead of proposing work orders, and can the agent recover from them?

## Intended contract (docs)

`lat.md/scheduler.md#Standing night automations` (line 49): `irrigation_timer` proposes an `irrigate` work order and emits a `needs_activation` notice naming the order id and `activate_work_order`; other kinds record `no_execution_seam` rather than inventing new physics. `lat.md/scheduler.md#Capital automation` (line 61): non-irrigation rules emit `no_execution_seam` or `power_unavailable` when no serviced asset or no power exists. `lat.md/tools.md#Observations` (lines 21–24): notices and enabling tools are projected into the agent view.

## What works

- The seam is exactly as documented at the code level. `src/farmbench/engine/automation.ts#runNightAutomations`: the `irrigation_timer` branch creates a `proposed` work order and returns `reason: 'needs_activation: <id> is proposed; call activate_work_order with machine_id and operator'` (`:180-197`); the non-irrigation branch returns `reason: 'no_execution_seam'` when `assetForRule` finds nothing (`:202-210`) and `'power_unavailable'` when power is down (`:212-220`).
- `--seed 1` P1 probe registered all five kinds with no assets: exactly 4 of 5 returned `no_execution_seam` and the fifth returned `above_threshold` (no moisture deficit), with 0 work orders. `--seed 1` P2 probe at `triggerPct:100` produced 1 proposed work order plus the `needs_activation` notice.
- The scheduler system turns each execution into an `AUTOMATION_EXECUTED` notice (`:998-1013`) with `day`, `yearIndex`, `phase:'night'`, so the notice is a durable, deterministic record. `--seed 1` P3 probe: 365 such notices over a 365-day year.
- The proposed work order itself *is* recoverable: `--seed 1` P3 probe observation contains an alert `irrigate_run order WO-AUTO-… is proposed, not scheduled — call activate_work_order with machine_id and operator`, with `enablingTool:"activate_work_order"`. That matches `lat.md/tools.md#Observations`.

## What is broken or missing for an AI agent

- **`no_execution_seam` names neither the enabling asset nor a tool.** The notice message is only `Night rule <id> (<kind>): no_execution_seam`. To recover, the agent must already know that `get_automation_status` profiles map `frost_heater → ventilation_controller`, `auto_feeder → auto_feeder`, `security → security_camera|generator_auto_transfer`, `overnight_work_continuation → auto_scraper|grain_dryer_controller|egg_collector`, and then call `buy_automation`. Nothing in the notice or observation says this.
- **The enabling tool on the notice is wrong.** `src/farmbench/engine/observe.ts#noticeEnablingTool:3167-3181` maps `AUTOMATION_EXECUTED` → `get_action_capacity`. `--seed 1` P3b probe: a `needs_activation … call activate_work_order` notice is surfaced with `enablingTool:"get_action_capacity"`, a capacity reader that cannot activate the order. (The separate work-order alert gives the correct tool, so this is misleading duplication rather than a hard block.)
- **Even a satisfied `security` rule is advisory-only.** `--seed 1` P2 probe: with a `security_camera` installed, the rule returned `asset_executed:security_camera:0h_hands_required` and the effect was `AUTOMATION_SECURITY_MONITORED` (a notice). No work order is proposed. Real deterrence comes from `installedSecurityCameras` → `theftDeterrenceFactor`, not from the rule execution itself — so the agent sees an "executed" rule with no direct settlement effect.
- **`power_unavailable` has a recovery hint only for irrigation** (`automation.ts:143-146` names `buy_automation`; the non-irrigation branch at `:212-220` emits a bare reason with no notice at all).

## Fix

1. Enrich `AutomationExecution` with structured `code`, `enablingAssetKind`, and `enablingTool`, and include them in the `AUTOMATION_EXECUTED` notice message for `no_execution_seam` / `power_unavailable` (e.g. `no_execution_seam: install <asset> via buy_automation`), deriving the asset from `AUTOMATION_ASSET_PROFILES[kind].ruleKind`.
2. Change `noticeEnablingTool('AUTOMATION_EXECUTED')` in `src/farmbench/engine/observe.ts:3169` to return `activate_work_order` for `needs_activation` executions and `buy_automation` for seam executions (or carry the tool on the notice and drop the hard-coded switch).
3. Emit a `POWER_UNAVAILABLE` notice in the non-irrigation branch, mirroring the irrigation branch, naming `report_grid_outage`/`refuel_generator`/`buy_automation` as applicable.
4. Mark `security` as an `advisory` executor in `AUTOMATION_ASSET_PROFILES` and say in the notice that deterrence is applied by the theft pass, so the agent does not expect a work order.

## Evidence citations

`--seed 1` P1 `nightAutomationNotices` (4 × `no_execution_seam`), P2 `irrigation.automationNotices` / `capital.executionNotices` / `capital.autoWorkOrders:[]`, P3 `observationAfterNight.alerts` / `.visibleAutomationNotices`, P3b `enablingTool:"get_action_capacity"`; `src/farmbench/engine/automation.ts#runNightAutomations:75-249`; `src/farmbench/engine/observe.ts#noticeEnablingTool:3167-3181`; `src/farmbench/engine/farm-security.ts:346`; `lat.md/scheduler.md#Standing night automations:49`, `#Capital automation:61`.
