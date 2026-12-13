# Findings and fixes - irrigation controller (`irrigation_controller`)

Source-only audit. No runtime probe, no fixed-seed run. Severity counts: **Critical 0 / High 1 / Medium 4 / Low 6**.

## IC-H1 (High) - Auto-activated irrigation orders bind the automation asset as a machine and are paused in the same tick

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation.ts:652-682` (auto-activate gate, `freeQualifiedIrrigationOperator`, `reserveWorkOrder(order, controller.id, operatorId)`, `activateWorkOrder`); `src/farmbench/engine/scheduler/index.ts:1001-1035` (machine lookup and `pauseWorkOrder(...,'operator','assigned machine unavailable',...)`); `src/farmbench/engine/scheduler/work-orders.ts:799-822` (operator kept while paused); `src/farmbench/engine/run-config.ts:338-342` (opt-in flag).
- Why: the automation asset id (`AUTO-ASSET-<n>`) is not in `state.machinery.machines`, so the scheduler cannot dispatch the active order and pauses it, holding `W-owner` as operator until the next Night's carry-over release. The execution row still says `auto_activated` and `applied: true`. No field water is applied on this path.
- Fix: bind the real pivot/irrigation machine for the field (or do not auto-activate; leave the order proposed with the `activate_work_order` hint). If the controller should act as the machine, teach the scheduler to resolve automation ids as irrigation units.
- Positive regression: with auto-activation enabled the order is active on a real pivot machine (or proposed), completes, and `zoneSoils[zoneId].waterMm` rises by the requested mm.
- Negative regression: a field with no pivot machine is not auto-activated and the order stays proposed without holding `W-owner`.

## IC-M1 (Medium) - Service re-bills the full annual maintenance per wear cycle

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (530-571), cost 539-540; annual charge (469-527).
- Why: ~100 wear nights per cycle -> ~3.65 repairs/yr at 90,000 plus the 90,000 annual charge, against the advertised 90,000/yr.
- Fix: pro-rate the repair to condition restored or fold one repair into the annual fee.
- Positive regression: two repairs in one year cost less than 2x the annual fee while the annual charge posts once.
- Negative regression: a worn controller repaired once is at 100 and the year stamp blocks a second annual charge.

## IC-M2 (Medium) - Labour saving credited and upkeep charged for worn or unbound assets

- Evidence class: source-verified.
- Where: `automation-assets.ts#automationLabourHoursForState` (431-459); `automation.ts#chargeAutomationLabourNight` (231-274); `scheduler/capacity.ts#overheadReserveHoursForState` (533-565).
- Why: a worn or unbound controller still yields 0.5 h saved / 0.25 h required, reducing the reserve while charging 450 c/night.
- Fix: filter to `conditionPct > 0` and `boundAssetIdsForRules(state)` for both credit and charge.
- Positive regression: worn/unbound -> `netHoursSavedPerDay: 0`, no upkeep posting, reserve unchanged.
- Negative regression: serviced, bound controller -> 0.5/0.25 h and reserve reduced by 0.25 h.

## IC-M3 (Medium) - Provider schemas hide handler arguments

- Evidence class: source-verified.
- Where: `buy_automation` reads `linkedId` (`tools/registry/operations.ts:688`); `set_automation` reads `assetId` (462); `mutationToolArgKeys` (`tools/registry.ts:347-368`) drops both.
- Why: linking the controller to a pivot field and binding a rule to a specific asset are not discoverable; both are only accepted by the broad validation schema.
- Fix: name the keys in the descriptions or hand-write the schemas; add `reason`/`enablingTool` to the purchase rejection.
- Positive regression: `exportToolSchemas()` contains `linkedId` for `buy_automation` and `assetId` for `set_automation`.
- Negative regression: an invalid purchase still posts nothing.

## IC-M4 (Medium) - `report_grid_outage` advertises/reads arguments the boundary rejects

- Evidence class: source-verified.
- Where: `operations.ts:834-871`; `power-system.ts#reportGridOutage` (248-327); `registry.ts#validationSchemaFor` (242-261).
- Why: `cause`/`extend` are not in the closed validation key set and `days` is filtered from the provider schema, so `extend=true` is unreachable.
- Fix: declare the keys (or an explicit schema) or delete the dead reads and the advertised sentence.
- Positive regression: `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger count.
- Negative regression: `{days:0}` is refused without state change.

## Low findings

| ID | Finding | Where | Fix | Positive / negative regression |
|---|---|---|---|---|
| IC-L1 | Advisory has no `enablingTool` and conflates buy/service | `automation.ts:702-710` | Attach the tool, distinguish worn from mismatch | Advisory names a tool / valid binding executes |
| IC-L2 | `get_automation_status` omits last execution | `operations.ts:779-829` vs 929-930 | Publish `lastAutomationNight` | Advisory Night visible / successful Night shows wear |
| IC-L3 | Worn-out notice maps to `buy_automation` (refused as duplicate) | `observe-alerts.ts:3811` | Map to `service_automation` | Worn notice resolves to service |
| IC-L4 | Sale leaves the bound rule pointing at a removed asset | `automation-assets.ts:573-640` | Cancel/disable rules on sale | No repeated advisory after sale |
| IC-L5 | Engine service lacks the 100%-condition guard | `automation-assets.ts:530-571` vs `operations.ts:758-764` | Move the guard into the engine | Direct call at 100% refuses / worn repairs |
| IC-L6 | `AUTOMATION_NO_PIVOT` has no enabling tool; no execution row for the tuning asset; `applied:true` for a merely proposed order | `automation-effects.ts:424-434`; `automation.ts:526-535,671-682` | Add tool hints, log the asset outcome, set `applied` from `activated !== undefined` | Tuning outcome and proposal status visible / successful activation unchanged |

## Previously noted items checked

- **I-F1** (Critical, tuning unreachable): **resolved**. `applyAutomationEffect` dispatches `irrigation_controller` to `autoIrrigationTuning` (`automation-effects.ts:818-819`) and the Night pass executes it for a bound, serviced, powered asset (`automation.ts:518-535`).
- **I-F2** (`irrigation_timer` `assetId`): the rule path reads `rule.assetId` (`automation.ts:518-523`), but `assetId` is not in the provider schema (IC-M3).
- A-F1 (`generatedKwh`): resolved by the explicit `get_power_status` schema (`operations.ts:883-885`).
- A-F2 (worn-out alert tool): the condition alert names `service_automation`; the notice-code map still says `buy_automation` (IC-L3).
- A-F3 (no resale): resolved by `sell_automation` (`operations.ts:721-741`).
- The "test-only callers" suspicion is refuted (stage 9).
