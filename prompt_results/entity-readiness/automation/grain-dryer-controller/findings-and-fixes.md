# Findings and fixes - grain dryer controller (`grain_dryer_controller`)

Source-only audit. No runtime probe, no fixed-seed run. Severity counts: **Critical 0 / High 0 / Medium 5 / Low 6**.

## GD-M1 (Medium) - Per-lot planning does not share the Night's dryer capacity

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-effects.ts#autoGrainDrying` (589-797), plan loop 638-671; `src/farmbench/engine/drying.ts#planDryerBatch` (1097-1152), cap 1124-1133.
- Why: each wet lot is planned with the full `availableHours` and the same dryer, and each plan is independently capped by `MAX_DRYER_BUSHELS_PER_CALL`/`availableHours`. N wet lots therefore accept up to N times the physical Night capacity while the notice claims one window (792-794).
- Fix: carry a remaining-hour/remaining-bushel budget across lots and stop when exhausted, or dry one lot per Night in a deterministic order.
- Positive regression: three 2,000 bu lots with a 500 bu/h dryer and 10 h accept at most 5,000 bu total, deterministically split.
- Negative regression: one 2,000 bu lot still dries 2,000 bu in 4 h with proportional fuel, and a replay posts nothing.

## GD-M2 (Medium) - Service re-bills the full annual maintenance per wear cycle

- Evidence class: source-verified.
- Where: `automation-assets.ts#serviceAutomationAsset` (530-571), cost 539-540; annual charge (469-527).
- Why: ~100 wear nights per cycle -> ~3.65 repairs/yr at 70,000 plus the 70,000 annual charge, against the advertised 70,000/yr.
- Fix: pro-rate the repair to condition restored or fold one repair into the annual fee.
- Positive regression: two repairs in one year cost less than 2x the annual fee while the annual charge posts once.
- Negative regression: a worn controller repaired once is at 100 and the year stamp blocks a second annual charge.

## GD-M3 (Medium) - Labour saving credited and upkeep charged for worn or unbound assets

- Evidence class: source-verified.
- Where: `automation-assets.ts#automationLabourHoursForState` (431-459); `automation.ts#chargeAutomationLabourNight` (231-274); `scheduler/capacity.ts#overheadReserveHoursForState` (533-565).
- Why: a worn or unbound controller still yields 0.5 h saved / 0.25 h required, reducing the reserve while charging 450 c/night.
- Fix: filter to `conditionPct > 0` and `boundAssetIdsForRules(state)` for both credit and charge.
- Positive regression: worn/unbound -> `netHoursSavedPerDay: 0`, no upkeep posting, reserve unchanged.
- Negative regression: serviced, bound controller -> 0.5/0.25 h and reserve reduced by 0.25 h.

## GD-M4 (Medium) - Provider schemas hide handler arguments

- Evidence class: source-verified.
- Where: `buy_automation` reads `linkedId` (`tools/registry/operations.ts:688`); `set_automation` reads `assetId` (462); `mutationToolArgKeys` (`tools/registry.ts:347-368`) drops both.
- Why: `assetId` is the only way to disambiguate the `overnight_work_continuation` rule kind shared by the scraper, dryer and egg collector, and it is not in the provider schema.
- Fix: name the keys in the descriptions or hand-write the schemas; add `reason`/`enablingTool` to the purchase rejection.
- Positive regression: `exportToolSchemas()` contains `linkedId` for `buy_automation` and `assetId` for `set_automation`.
- Negative regression: an invalid purchase still posts nothing.

## GD-M5 (Medium) - `report_grid_outage` advertises/reads arguments the boundary rejects

- Evidence class: source-verified.
- Where: `operations.ts:834-871`; `power-system.ts#reportGridOutage` (248-327); `registry.ts#validationSchemaFor` (242-261).
- Why: `cause`/`extend` are not in the closed validation key set and `days` is filtered from the provider schema, so `extend=true` is unreachable.
- Fix: declare the keys (or an explicit schema) or delete the dead reads and the advertised sentence.
- Positive regression: `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger count.
- Negative regression: `{days:0}` is refused without state change.

## Low findings

| ID | Finding | Where | Fix | Positive / negative regression |
|---|---|---|---|---|
| GD-L1 | D-F1: provisional capacity/fuel fallback when the persisted dryer lacks the fields | `automation-effects.ts:625-630`; `drying.ts:368,384` | Publish the fallback or refuse with `manage_storage` | Notice names the provisional rate / configured dryer uses its own rate |
| GD-L2 | Advisory has no `enablingTool`; fuel/cash no-op notes name no tool | `automation.ts:702-710`; `automation-effects.ts:684-703` | Attach tools | Notes name a tool / successful night unchanged |
| GD-L3 | `get_automation_status` omits last execution | `operations.ts:779-829` vs 929-930 | Publish `lastAutomationNight` | Advisory Night visible / successful Night shows wear |
| GD-L4 | Worn-out notice maps to `buy_automation` (refused as duplicate) | `observe-alerts.ts:3811` | Map to `service_automation` | Worn notice resolves to service |
| GD-L5 | Sale leaves the bound rule pointing at a removed asset | `automation-assets.ts:573-640` | Cancel/disable rules on sale | No repeated advisory after sale |
| GD-L6 | Engine service lacks the 100%-condition guard | `automation-assets.ts:530-571` vs `operations.ts:758-764` | Move the guard into the engine | Direct call at 100% refuses / worn repairs |

## Previously noted items checked

- D-F1 (provisional fallback): still reproducible as a Low when `state.dryer` exists but omits capacity/fuel fields (GD-L1).
- A-F1 (schema): the automation tool schemas are closed and generated, but the `linkedId`/`assetId` gap remains (GD-M4).
- A-F2 (worn-out alert tool): the condition alert names `service_automation`; the notice-code map still says `buy_automation` (GD-L4).
- A-F3 (no resale): resolved by `sell_automation` (`operations.ts:721-741`).
- The "test-only callers" suspicion is refuted (stage 9).
