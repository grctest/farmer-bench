# Automation, infrastructure, inputs and logistics reports - verification walkthrough

> Verification of the 33 assigned `gameplay_ux_reports/plan-prompt/` acceptance criteria against the current Guided Farm UI, server projection and engine tests. Evidence is cited by file and, where possible, symbol. `met` needs concrete evidence; `partial` names what exists and what is missing; `unmet` means nothing exists.

Shared surfaces referenced below: `src/_astro/src/components/game/tool-index-dialog.tsx` (ToolIndexDialog, More tools with raw tool names), `src/_astro/src/components/game/action-dialog.tsx` (ActionDialog Details -> Review -> Do it), `src/_astro/src/components/forms/schema-form.tsx` (SchemaForm), `src/_astro/src/components/play/preview-results.tsx` (PreviewResults), `src/_elysia/app/src/sessions/manager.ts#preview` (dry-run preview), `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS`, `src/_astro/src/components/game/journal-panel.tsx` (JournalPanel), `src/_astro/src/components/play/inbox-card.tsx` (InboxCard), `src/_astro/src/game/language.ts#explainCode`, `src/_astro/src/components/game/equipment-desk.tsx` (EquipmentDesk: Automation card, Power summary, Service queue, Backup assets), `src/_astro/src/game/automation-plan.ts` (automationChoices/automationPlan/powerSummary/serviceQueue/backupAssets), `src/_astro/src/components/play/holdings-card.tsx` (HoldingsCard), `src/_astro/src/components/game/farm-summary.tsx#Hud`, `src/_astro/src/game/view-model.ts#buildFarmView`, `src/_astro/src/components/game/water-desk.tsx` (WaterDesk Drainage card), `src/_astro/src/components/game/records-dialog.tsx` (RecordsDialog), `src/_astro/src/components/play/evidence-lists.tsx#AlertList`.

## automation-01-auto-feeder.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `tool-index-dialog.tsx` shows the raw `toolName`; `action-catalog.ts#buildGameActions` exposes `buy_automation`/`set_automation` only as specialists; `schema-form.tsx` renders `ruleType`/`herdId`/`triggerPct`/`amount` raw / no guided feeder flow or rule explainer |
| 2 | Expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog` Review step calls `preview` (`manager.ts#preview`); `operations` accepts `dry_run` (`registry.ts#DRY_RUN_DOMAINS`); preview is generic (`preview-results.tsx`) |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel` Turns/Inbox tabs; `inbox-card.tsx#InboxCard`; `language.ts#appendJournal` |
| 4 | Unbound feeder visibly does nothing | partial | Engine refuses `auto_feeder` without a herd (`operations.ts#set_automation`) and idles it (`automation-effects.ts`); warning "No rule bound - nothing will run" (`automation-plan.ts#automationPlan`) / no feeder card with bound/unbound state |
| 5 | No-op night labelled a no-op | unmet | No nightly log projection; `journal-panel.tsx` records only submitted turns |
| 6 | Power loss stops it and names the next action | partial | Engine power gate with refuel/buy message (`automation.ts`); UI shows only alert text (`journal-panel.tsx#AlertsTab`) / no power card |
| 7 | Condition decay and 10% service alert visible | partial | `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` (10) and `#automationAssetConditionAlerts`; alert text in journal; `equipment-desk.tsx` Service queue / no 10% marker or condition bar |
| 8 | 40-head minimum and 20-asset cap enforced clearly | partial | `automation-assets.ts#buyAutomationAsset` returns `SCALE_NOT_MET`/`RECORD_CAP_EXCEEDED` (`MAX_AUTOMATION_ASSETS=20`); `language.ts#explainCode` has no specific copy / no pre-purchase gate display |
| 9 | Resale removes from NAV and returns cash once | partial | `operations.ts#sell_automation` -> `sellAutomationAsset`; `holdings-card.tsx#HoldingsCard` has no automation list / NAV delta not shown in UI |
Notes: The engine layer is mature (scale gate, cap, duplicate refusal, maintenance, condition alerts), but the only front-end automation surface is the Equipment desk Automation card fed by generic records.

## automation-02-robotic-milker.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialists `buy_automation`/`set_automation` with raw `toolName` (`tool-index-dialog.tsx`); `ruleType`/`herdId` raw fields (`schema-form.tsx`) / no milker flow |
| 2 | Expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog` Review -> Do it; `manager.ts#preview`; operations dry-run (`registry.ts#DRY_RUN_DOMAINS`); no payback panel |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | UI never claims the robot creates milk | partial | `operations.ts#get_automation_status` returns the `milkingEffect` stamp-only note; nothing in `_astro` reads it (`milkingEffect` has no frontend consumer) / no milker card |
| 5 | Power cut or wear stops it and offers manual milking | partial | Engine power gate (`automation.ts`); manual milking tools exist (`manage_livestock` collect, `manage_dairy`) / no linked fallback from a robot failure |
| 6 | 40-head minimum and cap enforced clearly | partial | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` minScale 40 + `automation-assets.ts#buyAutomationAsset`; no UI gate or specific message |
| 7 | Herd shows a clear "not milked" state when both paths fail | unmet | `view-model.ts#herdTiles` keeps only id/label/species/head; `animals-desk.tsx#HerdPage` production card has no milking-day state |
Notes: Milking effects are engine-honest (stamp-only) but no UI exposes the herd milking state, the honesty note or a manual fallback.

## automation-03-auto-scraper.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialist tools only (`action-catalog.ts#buildGameActions`); raw `assetKind`/`ruleType` fields (`schema-form.tsx`) |
| 2 | Expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog` Review -> Do it; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Manure-stream reduction visible and attributed | unmet | No manure-stream projection in `view-model.ts`; `manure-desk.tsx` shows structures/capacity only; no scraper attribution anywhere |
| 5 | Power loss or wear stops it with a next action | partial | Engine power gate (`automation.ts`); alert text only (`journal-panel.tsx#AlertsTab`) / no power card |
| 6 | 60-head minimum and cap enforced clearly | partial | `AUTOMATION_ASSET_PROFILES` minScale 60 + `buyAutomationAsset`; no UI gate or specific message |
| 7 | Resale updates cash and NAV once | partial | `sell_automation` tool; no asset list to sell from; NAV delta not shown |
Notes: The engine hides nothing; the manure reduction is simply never projected into the dashboard.

## automation-04-ventilation-controller.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialists with raw `toolName` (`tool-index-dialog.tsx`); raw rule fields (`schema-form.tsx`) |
| 2 | Expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog` Review -> Do it; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Rule-bound state visible; unbound controller does nothing | partial | Rule line + unbound warning (`automation-plan.ts#automationPlan`); engine treats unbound rules as advisory/no-op (`automation.ts`); `view-model.ts` drops `thi`/`windChillC`/`heatDanger`/`coldDanger` / no controller card or barn-climate widget |
| 5 | Power loss stops it and names the next action | partial | Engine power gate; alert text only / no power card |
| 6 | Condition decay and service alert visible | partial | `automationAssetConditionAlerts` text in journal; `equipment-desk.tsx` Service queue / no condition bar or 10% marker |
| 7 | 40-head minimum and cap enforced clearly | partial | Engine minScale 40 and cap; no UI gate or specific message |
Notes: No barn-climate or frost-night surface exists; the only rule visibility is the Equipment desk rule drawer.

## automation-05-irrigation-controller.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `irrigate_field` is a guided chore, but the controller is a specialist (`buy_automation`/`set_automation`) with raw `triggerPct`/`amount` (`schema-form.tsx`) |
| 2 | Expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog` Review -> Do it; `manager.ts#preview`; operations and field_work dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Pivot tuning and timer work order shown separately | partial | Engine keeps separate seams (`automation-effects.ts`; `tests/unit/automation-fixes-effects.test.ts` "irrigation tuning and the timer work order are named as separate seams") / no sub-cards in the UI |
| 5 | Missing pivot surfaced | partial | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` `needsPivot` + `scaleForAsset` refusal; surfaces only as `SCALE_NOT_MET` / no "no pivot" warning |
| 6 | Threshold and amount defaults visible and editable | partial | `schema-form.tsx` renders `triggerPct`/`amount` as generic optional fields (from `registry.ts#VALIDATION_ARG_KEYS`) / no defaults or plain hints |
| 7 | Water unavailability blocks with reason and enabling action | partial | Engine water gates on irrigation orders (`final-assets-water.test.ts` shared gates); UI shows error text via `language.ts#explainCode` / no work-order card or water note |
Notes: The irrigation pass wizard (`irrigation-pass-wizard.tsx`) covers a watering pass, not the controller's two effects.

## automation-06-grain-dryer-controller.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `dry-grain` guided action exists, but controller buy/bind are specialists with raw fields (`schema-form.tsx`, `tool-index-dialog.tsx`) |
| 2 | Expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog` Review -> Do it; `manager.ts#preview`; storage and operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | 15% target visible on the gauge | partial | The equipment desk now shows the dryer asset (throughput, fuel rate, condition, fuel on hand, service state) from `desks.equipment.dryer`; a 15% target gauge on the lot being dried is still missing |
| 5 | Per-call bushel cap enforced and explained | partial | Engine cap enforced; `schema-form.tsx` number input bounded only by schema min/max / no cap display or explanation |
| 6 | Temperature safety limit enforced with explanation | partial | Engine derives drying temperature from persisted dryer state; no heat-note UI or explanation |
| 7 | Fuel and delivery costs from published values, never invented | partial | No dedicated fuel/delivery panel; `preview-results.tsx` shows only returned details (no invented rates) / missing the cost preview |
| 8 | Wet grain warned before spoilage | partial | `storage-desk.tsx#StorageHints` and the storage alerts list show wet/heating risk; no "Dry this lot" action linking the planner |
Notes: Storage desk shows moisture and risk but has no gauge, target line, cap or drying cost preview.

## automation-07-egg-collector.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialists only (`action-catalog.ts#buildGameActions`); raw `ruleType`/`herdId` fields |
| 2 | Expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog` Review -> Do it; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Egg price matches catalog/market value | partial | `market-desk.tsx` price board/input prices show reported market prices / no egg-lot card, grade or per-dozen display |
| 5 | Withdrawal blocks sale with days remaining | partial | Engine blocks; `language.ts#explainCode` `WITHDRAWAL_ACTIVE`; `animals-desk.tsx#HerdPage` withdrawal clocks show days on the herd / no egg sale dialog block |
| 6 | Power loss or wear stops collection with a next action | partial | Engine power gate; alert text only / no collector card |
| 7 | 200-head minimum and cap enforced clearly | partial | `AUTOMATION_ASSET_PROFILES` minScale 200 + `buyAutomationAsset`; no UI gate or specific message |
Notes: No egg lot, morning card or flock link exists; withdrawal days are visible only on the herd page.

## automation-08-generator-auto-transfer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialists `buy_automation`/`report_grid_outage`/`refuel_generator` with raw names (`tool-index-dialog.tsx`) |
| 2 | Expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog` Review -> Do it; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Two-night reserve line visible on the fuel gauge | partial | `equipment-desk.tsx` Power summary shows Power kW, Fuel L and "Nights left (est.)"; `get_power_status` returns `lowReserveNights` only as inbox text / no gauge or reserve line |
| 5 | Backup machines listed; stopped machines with manual fallbacks | partial | `equipment-desk.tsx` Backup assets list (`automation-plan.ts#backupAssets`) / no stopped-machines list or fallback links |
| 6 | Transfer switch distinguished from the generator asset | partial | Separate tools and records (`buy_automation` generator_auto_transfer vs `refuel_generator`); `operations.ts#get_power_status` note / no distinction card in the UI |
| 7 | Notice-only nature stated; benefit attributed to powered machines | partial | `operations.ts#get_power_status` note says the switch is standby-only; rendered only in the inbox / no power card |
| 8 | Resale updates cash and NAV once | partial | `sell_automation` tool; no asset list or resale preview |
Notes: Power data is partly reachable through the Equipment desk summary, but there is no outage banner, drill or backup badges.

## automation-09-security-camera.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `install_security_control` specialist only (`tool-index-dialog.tsx`); `action-catalog.ts` has no security verb |
| 2 | Expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog` Review -> Do it; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Camera card shows condition, power, rule and next action | unmet | No camera card; `holdings-card.tsx#HoldingsCard` has only Animals, Equipment, Workers, Buildings, Inventory |
| 5 | Purchase preview includes capital, yearly service and power load | partial | Dry-run returns `costCents` only; `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` holds `annualMaintenanceCents`/`powerKw`, but `preview-results.tsx` never shows them |
| 6 | Deterrence copy is shared and never guarantees zero theft | partial | Engine `farm-security.ts#theftDeterrenceFactor` (capped) and `get_automation_status` security note / no UI renders the copy |
| 7 | Service-due warning at 10% with one-click service | partial | `automation-assets.ts#automationAssetConditionAlerts` at 10%; enabling-tool chip only in Manual `evidence-lists.tsx#AlertList`; Guided `journal-panel.tsx#AlertsTab` is text only / no camera card |
| 8 | Night report explains every skipped execution | unmet | No night-report component; `farm-summary.tsx#Hud` shows only the phase banner |
| 9 | Selling previews resale and unbinds the rule | partial | `sell_automation` tool exists; no resale preview or rule-unbind surface |
Notes: Security is entirely a More tools + inbox experience; the deterrence model is engine-side and invisible.

## infra-01-ditch.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Ditch tools are specialists (`tool-index-dialog.tsx`); raw form fields (`schema-form.tsx`) |
| 2 | Irreversible/expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog` Review -> Do it; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain the 90-day rhythm and why overdue is risky | partial | Due day on `water-desk.tsx#WaterDesk` Drainage card; overdue risk only in `infrastructure.ts#get_infrastructure_status`/inspect data / no teaching copy |
| 5 | Condition, due day and failed state visible without a report | met | `water-desk.tsx#WaterDesk` Drainage card renders condition gauge, due day and failed badge from `desks.infrastructure.assets` (`observation.ts#buildTurnContext`); `tests/infrastructure-observation.test.ts` "publishes each asset with id, kind, conditionPct, dueDay and failed" |
| 6 | Failed ditch blocks the named field with reason and repair path | partial | `INFRASTRUCTURE_FAILED` alert text in `journal-panel.tsx#AlertsTab`; Manual `AlertList` adds the repair chip / no blocked-field banner naming the ditch |
| 7 | Repair restores condition and visibly reopens the field | partial | Engine `infrastructure-assets.ts#repairInfrastructureAsset` (`tests/unit/asset-fixes-infrastructure.test.ts`); condition returns in the Water desk after refresh / field reopen not surfaced |
| 8 | Storm damage capped, explained and reflected once in NAV | partial | Engine cap (`tests/unit/asset-fixes-infrastructure.test.ts` "storm damage reaches a targeted asset at most once per event"); UI shows `FLOOD_ASSET_DAMAGE` text only / no NAV delta line |
| 9 | Rejected action never changes condition, cash or access | met | `tests/unit/asset-fixes-infrastructure.test.ts` "a second cash repair on a healthy asset is a no-op"; refusals return the original state |
Notes: The Water desk Drainage card is the one real infrastructure surface; it shows condition/due/failed but no service effects, NAV or blocked-work banner.

## infra-02-culvert.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialist tools only; raw fields |
| 2 | Irreversible/expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain what a culvert does and why 120 days matter | partial | `get_infrastructure_status` text and the Water desk condition/due row / no explanation UI |
| 5 | Card shows both lane and drainage effects | partial | Water desk card shows condition/due only; service factors stay in the status tool; engine `tests/unit/final-assets-infrastructure.test.ts` "culvert, lane and field-entrance failures also derate drainage" |
| 6 | Flood protection is a real priced choice before the storm | partial | `protect_flood_assets` tool and `FLOOD_ASSET_DAMAGE` alert / no priced warning card before the event |
| 7 | Damage capped and explained; NAV moves once | partial | Engine cap and single event stamp (`asset-fixes-infrastructure.test.ts`); no NAV line in the UI |
| 8 | Repair reopens the lane and restores service | partial | Engine repair/service restore (`final-assets-infrastructure.test.ts`); no visible lane/service state |
| 9 | Failed asset never silently blocks work | partial | Failure alerts are emitted; no blocked-work banner or field gate display |
Notes: The invisible asset has one generic card; lane/drainage services and storm protection pricing are not surfaced.

## infra-03-lane.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialist tools only; raw fields |
| 2 | Irreversible/expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain why a failed lane stops field work | partial | Engine field-access gate; no UI explanation |
| 5 | Lane card shows condition, due day and served fields | partial | Water desk Drainage card shows lane condition/due (`drainageAssets` filter includes lane) / served fields missing |
| 6 | Repair visibly reopens access and resumes queued work | partial | Engine work-order pause/resume; UI shows raw `workOrders` only in Manual (`EntityList`) / no resume transition |
| 7 | Blocked banner always names the lane and offers a next action | unmet | No blocked-work banner in `GameScreen.tsx` |
| 8 | NAV reflects condition once and recovers on repair | partial | Engine NAV; no UI line |
| 9 | Rejected action changes nothing | met | Shared infrastructure repair path (`tests/unit/asset-fixes-infrastructure.test.ts` no-op repair) |
Notes: Access gating and queue resume are engine-owned but invisible; no lane row, banner or service panel exists.

## infra-04-field-entrance.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialist tools only; raw fields |
| 2 | Irreversible/expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain what an entrance is and why it blocks work orders | partial | Engine per-field gating; no UI explanation |
| 5 | Repair preview names the work orders that will resume | unmet | `preview-results.tsx` shows only generic details; no access projection or resume list |
| 6 | Paused work order never disappears or silently fails | partial | Raw `workOrders` list in Manual `EntityList` / no paused marker or resume action |
| 7 | Entrance inspectable on its 180-day clock with condition and due day | partial | Water desk Drainage card covers `field_entrance` assets (condition/due/failed); `inspect_infrastructure_asset` is in More tools / no entrance-specific view |
| 8 | NAV reflects condition once and recovers on repair | partial | Engine NAV; no UI line |
| 9 | Rejected action changes nothing | met | Shared infrastructure repair path (`tests/unit/asset-fixes-infrastructure.test.ts` no-op repair) |
Notes: The entrance appears only as one row in the generic Drainage card; paused work and resume are not surfaced.

## infra-05-fence.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialist tools only; raw fields |
| 2 | Irreversible/expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain how a failed fence affects animals and theft risk | partial | Engine pasture refusal plus theft factor (`farm-security.ts`); no UI explanation |
| 5 | Pasture refusal names the fence and offers a fix | partial | `manage_pasture` is a guided chore (`action-catalog.ts`) but a refusal returns code/message only / no fence id or `Fix fence` link |
| 6 | Repair visibly restores containment and improves exposure | partial | Engine repair; no theft-exposure chip or pasture state |
| 7 | 140-day inspection clock and condition visible | unmet | No fence row or card; Water desk drainage filter excludes fences; records show id only |
| 8 | NAV reflects condition once and recovers on repair | partial | Engine NAV; no UI line |
| 9 | Rejected action changes nothing | met | Shared infrastructure repair path (`tests/unit/asset-fixes-infrastructure.test.ts` no-op repair) |
Notes: Fence condition drives pasture assignment and theft exposure in the engine but has no dashboard presence.

## infra-06-gate.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialist tools only; raw fields |
| 2 | Irreversible/expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain how a gate affects access and theft risk | partial | Engine access gating and theft factor; no UI explanation |
| 5 | Gate card shows condition, due day and what it serves | partial | `get_infrastructure_status` returns condition/due as inbox text; records list the id / no card and no served entries |
| 6 | Repair restores access and reduces exposure visibly | partial | Engine repair; no access list or exposure chip |
| 7 | Theft losses show the gate's contribution, not a bare number | partial | `farm-security.ts` computes factors; no theft receipt in the UI |
| 8 | NAV reflects condition once and recovers | partial | Engine NAV; no UI line |
| 9 | Rejected action changes nothing | met | Shared infrastructure repair path (`tests/unit/asset-fixes-infrastructure.test.ts` no-op repair) |
Notes: Gates are engine assets with theft/access effects; the dashboard shows neither the access list nor the security contribution.

## infra-07-pump.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialist tools only; raw fields |
| 2 | Irreversible/expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain what a pump failure stops | partial | `get_infrastructure_status` water-service fields; no UI |
| 5 | Blocked irrigation order names the pump and offers a fix | partial | `irrigate_field` guided chore; failure returns generic error text / no banner with pump id and fix |
| 6 | Repair restores irrigation and stock water visibly | partial | Engine (`tests/unit/final-assets-infrastructure.test.ts` "a failed pump removes stock water and names the pump in the tool view") / no UI water-service state |
| 7 | Post-dispatch failure is reported, not silently dry | partial | Engine emits a blocked notice; UI shows it only as journal/inbox text |
| 8 | 110-day inspection clock and condition visible | partial | Pump asset appears at most as a generic water source (no condition); status tool text only |
| 9 | Rejected action changes nothing | met | Shared infrastructure repair path (`tests/unit/asset-fixes-infrastructure.test.ts` no-op repair) |
Notes: Pump water service is engine-authoritative; the dashboard has no pressure gauge, blocked-order banner or stock-water card.

## infra-08-generator.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `refuel_generator`/`report_grid_outage` are specialists (`tool-index-dialog.tsx`) |
| 2 | Irreversible/expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain the generator vs the auto-transfer automation | partial | Separate tools/records (`refuel_generator` vs `buy_automation` generator_auto_transfer); no explanatory card |
| 5 | Fuel gauge and night reserve visible during an outage | partial | `equipment-desk.tsx` Power summary (kW, fuel L, nights est.) and `get_power_status` payload / no outage banner or gauge |
| 6 | Low reserve warns before exhaustion; exhaustion lists stopped systems | partial | Engine `lowGeneratorReserveAlert` plus alert text / no stopped-systems list or exhaustion card |
| 7 | Refuelling and load shedding visibly change the reserve | partial | `refuel_generator` updates fuel shown in Power summary / no shed-load action or UI |
| 8 | Grid return shows which automation resumed | unmet | `get_power_status` exposes `lastNightExecutions`, but no grid-return receipt exists in the UI |
| 9 | Rejected action changes nothing | met | `tests/fuel-pricing.test.ts` overfill is an explicit refusal, never a silent clamp; refusals return unchanged state |
Notes: Fuel and outage data exist in the observation/power summary, but there is no outage banner, load list or load-shedding control.

## infra-10-farm-security-controls.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Security tools are specialists (`tool-index-dialog.tsx`); `action-catalog.ts` has no security verbs |
| 2 | Irreversible/expensive action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `manager.ts#preview`; operations dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain what each control does and costs | partial | `install_security_control` generic form; `get_security_status` output / no control catalogue |
| 5 | Deterrence meter with readable breakdown before/after | partial | Engine `farm-security.ts#theftDeterrenceFactor` and status breakdown; no meter UI |
| 6 | Patrol renews deterrence and expires after its window | partial | Engine (`tests/unit/engine/farm-security.test.ts` "a fresh patrol lowers the deterrence factor"); no patrol clock |
| 7 | Alarm has a real investigation outcome | partial | Engine alarm/investigate tools (`farm-security.test.ts` "alarms raise alerts and investigation clears them at a cost"); inbox notice only, no alarm object |
| 8 | Theft receipt credits the controls that reduced the loss | partial | Engine loss path (`farm-security.test.ts` "theft night charges a smaller loss on a secured farm"); no receipt UI |
| 9 | Same control cannot install twice or stack beyond the cap | partial | Engine refusal (`tests/duplicate-installs.test.ts` "a duplicate (site, control) is refused with no cash posting or coverage stacking"); UI shows a generic code, no existing-control card |
| 10 | Rejected action changes nothing | met | `tests/duplicate-installs.test.ts` duplicate install posts no cash |
Notes: The security model is tested engine-side; the dashboard has no deterrence meter, patrol panel, alarm inbox or theft receipt.

## infra-12-controlled-drainage-outlet.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `manage_water_ops` specialist with a raw `action` enum (`water-operations.ts`) |
| 2 | Expensive/irreversible action previewed and confirmed | partial | `action-dialog.tsx#ActionDialog` confirmation exists; `water` domain is not in `registry.ts#DRY_RUN_DOMAINS`, so Review returns `DRY_RUN_UNSUPPORTED` (`manager.ts#preview`) |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` (`get_drainage_status`) |
| 4 | Block/release and explain water, trafficability, work windows | partial | `manage_water_ops` outlet/block/unblock and `get_drainage_status` (`infrastructure.ts`) as inbox text; `tests/unit/final-assets-water.test.ts` "block and unblock reach the pure tile outlet helper" / no outlet card |
| 5 | Outlet card shows retention, drainage and next-operation effect before commit | unmet | No outlet card; `selected-entity.tsx` shows one summary line only; `view-model.ts#fieldTiles` drops `trafficable`/`soilWaterMm` |
| 6 | Blocked outlet warns when the field is too wet to work | unmet | No trafficability/retention projection or warning in the UI |
| 7 | Release reminder can be set and acted on from the Inbox | unmet | `inbox-card.tsx` is a read-only tool log; no reminder model |
| 8 | Rejections are specific and non-destructive | met | `tests/unit/engine/water-operations.test.ts` "drainage outlet requires a tiled field" (refusal without mutation) |
| 9 | Every outlet change appears in the journal and can be inspected later | met | `language.ts#appendJournal`/`readJournal` persist turn results; `journal-panel.tsx#JournalPanel` shows them (no field/season grouping) |
| 10 | AI cockpit shows the model's outlet decisions and stated reason | partial | `AIScreen.tsx` raw logs; `RunDetail.tsx` transcript tool names/codes only / no stated reason |
Notes: The engine supports block/release and retention math, but the dashboard has no outlet card, field badge, work-window ribbon or reminder.

## infrastructure-09-flower-cooler.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `build_structure`/`hold_flowers` are specialists (`tool-index-dialog.tsx`); no Buildings shelf in `shop-dialog.tsx` |
| 2 | Expensive/irreversible action previewed and confirmed | met | `action-dialog.tsx#ActionDialog` Review -> Do it; `manager.ts#preview`; machinery and storage dry-run |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Build a cooler, store a lot and explain its grade | partial | Build/hold tools exist; `observation.ts` aggregates inventory by product and drops grade/nights/storage / no grade explanation UI |
| 5 | Capacity in bunches enforced; full cooler refuses with next step | partial | Engine enforces capacity (`storage.ts` `hold_flowers`); refusal appears as a generic code / no capacity bar or specific next step |
| 6 | Changing temperature or humidity visibly changes the grade forecast | unmet | `hold_flowers` derives setpoints from the cooler and ignores caller values (`storage.ts`); no setpoint control or forecast |
| 7 | Failed cooler blocks selling and speeds spoilage; repair restores | partial | Engine (`tests/flower-cooler.test.ts` night decay, cooling gate) and `repair_structure` tool; failure alerts are journal text only |
| 8 | Sale price reflects stored grade and is shown before the sale | partial | Generic `sell_product` form; no grade/discount preview (`preview-results.tsx` shows only returned details) |
| 9 | Energy cost appears in journal and season summary | partial | Journal records the tool result; `RunDetail.tsx` shows only the final score / no season summary line |
| 10 | No path silently discards bunches or mints a cooler for free | met | `tests/flower-cooler.test.ts` "harvest without a cooler queues the order and leaves the stand intact", "hold and sale tools refuse flower lots without a cooler", "operating cost is once-keyed" |
Notes: Cooler mechanics (capacity, decay, once-keyed cost, sell gate) are tested engine-side; the UI has no cooler card, lot table, forecast or capacity display.

## input-01-nitrogen-fertilizer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Guided `order-input` and `fertilize` chores exist (`action-catalog.ts`), but `shop-dialog.tsx` shows no price/unit/N content and `get_field_status` is a raw specialist |
| 2 | Expensive/irreversible action previewed and confirmed | partial | `fertilise_field` is field_work (dry-run + `ActionDialog` Review); `order_input` is `inputs` domain, not dry-runnable (`registry.ts#DRY_RUN_DOMAINS`) so the purchase has only confirmation |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Buy, apply and explain why rate/timing were good or bad | partial | Actions exist; `schema-form.tsx` shows raw rate/stage fields with no guidance / no explanation surface |
| 5 | Preview shows retention and leaching risk | unmet | No split/leaching comparison anywhere (`preview-results.tsx` is a dry-run summary only) |
| 6 | Split application visibly retains more than one pass | unmet | No split comparison in the preview |
| 7 | Over-application and out-of-window warned or refused with a reason | partial | Engine ceilings block excessive rates (`tests/precision-inputs.test.ts` "published per-product ceilings block excessive rates"); UI shows the error only after submit |
| 8 | Harvest report connects the season's nitrogen to yield | unmet | No season report in Guided Farm; `RunDetail.tsx` shows only the final score |
| 9 | Inventory and cash move once; rejected action consumes nothing | met | Ledger is the cash authority; `tests/precision-inputs.test.ts` "inventory-consuming amendment refuses a missing lot" and ignored caller price/expiry args |
Notes: Nutrient gauges (`crop-desk.tsx#CropInputsCard` via `input-plan.ts#nutrientGauges`) show field N with a target band, but there is no rate guidance, retention preview or harvest attribution.

## input-02-phosphate-potash-fertilizer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Guided `fertilize`/`order-input`; shop shows no P2O5/K2O content, unit or price; `soil_test` is a specialist |
| 2 | Expensive/irreversible action previewed and confirmed | partial | `fertilise_field` dry-run + confirm; `order_input` has no dry-run preview |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain build-up vs maintenance after one application | partial | P/K gauges with target band (`input-plan.ts#nutrientGauges`, `crop-desk.tsx#CropInputsCard`) / no rate choice or explanation |
| 5 | Runoff risk and expected cost visible before spreading | unmet | `runoffPKgHa` is in the observation but not projected; no risk panel |
| 6 | Harvest removal receipt reusable as next season's rate | unmet | No season report or removal receipt |
| 7 | Soil P/K visibly rise and crop response appears in the season report | partial | Gauges would reflect the next observation; no season report |
| 8 | Cash and inventory move once; rejections specific and non-destructive | met | Ledger authority; `tests/precision-inputs.test.ts` (ceilings, missing-lot refusal, ignored caller args) |
Notes: The Crop inputs card shows P/K soil values and band status, but no build-up/maintenance guidance or runoff risk.

## input-03-lime.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `apply_lime` is a Guided chore; `recommend_lime`/`get_field_status` are specialists |
| 2 | Expensive/irreversible action previewed and confirmed | partial | `apply_lime` is field_work (dry-run + confirm); `order_input` purchase has no preview |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain why lime is applied now but helps later | partial | `input-plan.ts#phStatus` surfaces a lime lag note (`Lime applied pending incorporation`, `Lime stale`) in `crop-desk.tsx#CropInputsCard` / no full explanation |
| 5 | pH band, recommendation, ceiling and lag visible before commit | partial | pH gauge + target + lag note in the Crop inputs card; recommendation/ceiling only from the `recommend_lime` specialist |
| 6 | Missing spreader caught before the application is queued | partial | Engine refuses without a lime spreader; UI does not check readiness before the form |
| 7 | Over-application past the ceiling capped or warned with a reason | partial | Engine enforces the ceiling; error appears after submit |
| 8 | pH visibly moves after the lag and the nutrient panel reflects it | partial | pH gauge reads the observation; no lag timeline and the nutrient gauges are separate |
| 9 | Cash and ton inventory move once; rejections leave form and inventory intact | met | Ledger authority; `tests/precision-inputs.test.ts` (missing-lot refusal, ignored caller price/expiry) |
Notes: The pH gauge with target and lag note is real; the recommendation, ceiling and spreader readiness are not surfaced.

## input-04-compost.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Guided `apply soil amendment` chore, but the amendment is a raw select (`schema-form.tsx`) |
| 2 | Expensive/irreversible action previewed and confirmed | met | `apply_soil_amendment` is field_work; `action-dialog.tsx#ActionDialog` Review -> Do it; `manager.ts#preview` |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain what compost does, how long it lasts and its cost | partial | `crop-desk.tsx` amendments list shows id and `until day`; no profile, duration or price explanation |
| 5 | Applied amendment appears with running duration and is findable later | partial | Amendments list with until day / no running duration bar; findable in the Crop desk |
| 6 | Stacking meter shows slots and uptake cap before commit | partial | `input-plan.ts#amendmentSlots` -> "N of M slots" in Crop inputs; uptake cap not shown; not in the commit dialog |
| 7 | Expiry produces an actionable notice | partial | `until day` is listed; no expiry notice or action |
| 8 | Harvest report compares the treated field with its history | unmet | No season report |
| 9 | Rejections specific and non-destructive | met | `tests/precision-inputs.test.ts` (missing-lot refusal, ignored caller price labels) |
Notes: Slot use is visible after the fact; there is no duration/expiry workflow or harvest comparison.

## input-05-biochar.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Guided `apply soil amendment` chore; raw amendment select |
| 2 | Expensive/irreversible action previewed and confirmed | met | `apply_soil_amendment` field_work dry-run + `action-dialog.tsx#ActionDialog` confirm |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain why biochar costs more than compost and why it is worth it | partial | Amendments list shows id and until day / no cost comparison or profile |
| 5 | Two-season duration visible before purchase and after | partial | `until day` after application; no pre-purchase profile |
| 6 | Stacking cap shown before commit | partial | Slot text only (`input-plan.ts#amendmentSlots`); no cap in the commit dialog |
| 7 | Effect persists across the year boundary and the chip shows remaining days | partial | Absolute `until day` on the record; no chip or remaining-days display |
| 8 | Expiry reminder appears before it lapses | unmet | No reminder surface; the Inbox is a read-only tool log |
| 9 | Rejections specific and non-destructive | met | `tests/precision-inputs.test.ts` |
Notes: Biochar is treated exactly like compost in the UI; its two-season persistence is not communicated.

## input-06-biologicals.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Guided amendment chore; raw select |
| 2 | Expensive/irreversible action previewed and confirmed | met | field_work dry-run + confirm (`action-dialog.tsx#ActionDialog`) |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain seed treatment vs inoculant | partial | Inoculant is an amendment; `plant_field` has no seed-treatment input / no copy explaining the difference |
| 5 | Stacking meter shows slots and uptake cap before applying | partial | Slot text in Crop inputs (`input-plan.ts#amendmentSlots`); no uptake cap; not in the dialog |
| 6 | Active boosts visible on the field and expire with a notice | partial | Amendments list with until day / no expiry notice |
| 7 | Reapplication is one action from the expiry suggestion | unmet | `suggestions.ts` has no amendment rule; no reminder surface |
| 8 | Cash and inventory move once; rejections specific and non-destructive | met | Ledger authority; `tests/precision-inputs.test.ts` |
Notes: Only the inoculant path exists; seed treatment and expiry-driven reapplication are absent.

## input-07-seed-and-varieties.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `plant` is a Guided chore; `shop-dialog.tsx` lists seeds by name only; `get_variety_ranking` is a specialist |
| 2 | Expensive/irreversible action previewed and confirmed | met | `plant_field` field_work dry-run + `action-dialog.tsx#ActionDialog` confirm |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Compare varieties on price and traits and explain the choice | partial | Shop shows name/category/id; `input-plan.ts#seedLots` lists product, quantity, value and expiry in Crop inputs / no trait comparison |
| 5 | Population changes visibly affect seed cost and expected stand | partial | Seed-rate/population gauge in `crop-desk.tsx#CropInputsCard` / no cost or expected stand |
| 6 | Wrong-crop lot cannot be planted with a reason | partial | Engine refuses; lot picker (`entity-options.ts`) has no crop badge or disabled reason |
| 7 | Planting order names the exact lot it consumed | partial | Lot id is a form field; no review card |
| 8 | Variety report compares the result with field history | unmet | No season report |
| 9 | Cash and seed inventory move once | met | Ledger authority; `tests/precision-inputs.test.ts` "flower plug SKUs load with a validated cell unit" |
Notes: Seed lots and population are shown; variety traits, wrong-crop reasons and history are not.

## input-08-crop-protection.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `scout`/`spray` are Guided chores; shop has no label data |
| 2 | Expensive/irreversible action previewed and confirmed | met | `spray_field` field_work dry-run + confirm |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Read a label and explain rate, PHI, REI and buffer | partial | `input-plan.ts#labelChecks` -> PHI/REI/buffer/resistance in Crop inputs (`crop-desk.tsx`); no label card in the shop or spray flow |
| 5 | Failed condition blocked or clearly priced with the next valid action | partial | Engine enforces gates; UI shows error text only |
| 6 | Rate can never exceed the label maximum through the UI | partial | Engine caps the rate; the form (`schema-form.tsx`) does not display the label maximum |
| 7 | Wind, buffer and pollinator risks visible before commit | partial | Weather wind in `TurnContext.weather.days`; `set_field_setbacks` and pest-triage bloom warning exist / no spray checklist |
| 8 | Residues and plant-back date visible after spraying and at harvest | unmet | No residue projection in the UI; harvest lot is a generic inventory row |
| 9 | Inventory/cash once; every spray recorded with conditions and reviewable | partial | `language.ts` journal keeps the tool result; not a structured spray record with conditions |

Notes: The label check card is the strongest input surface, but it is read-only and disconnected from the spray dialog.

## input-10-tmr-ration.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `feed` is a Guided chore; `mix_tmr` is a specialist with raw component fields |
| 2 | Expensive/irreversible action previewed and confirmed | partial | `manage_livestock` feed is dry-runnable + confirm; `mix_tmr` is `inputs` domain, not dry-runnable (`registry.ts#DRY_RUN_DOMAINS`) |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain what makes a ration complete and fix one | partial | Engine names missing components on refusal (`tests/unit/engine/enh-slice-01b.test.ts`); `animals-desk.tsx#HerdPage` Ration summary lists records / no completeness ring or fix flow |
| 5 | Missing components named before feeding | partial | Engine refusal text after the attempt; no pre-check |
| 6 | Expected and actual performance shown together with explanation | unmet | No response card; `action-dialog.tsx` shows only a dry-run summary |
| 7 | Ration switch shows the transition penalty and dates before confirm | partial | Engine may apply the penalty; no pre-confirmation warning |
| 8 | Feed lots consumed once, cost once; rejections leave ration and lot intact | met | `tests/unit/engine/enh-slice-01b.test.ts` "a mixed TMR lot is the single debited lot"; TMR completeness from persisted mix evidence |
Notes: Mixing is a raw specialist form; only the herd page's ration summary gives any read-back.

## input-11-mineral-mix-species-safety.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `feed` is a Guided chore; `order-input` shop has no species/copper content |
| 2 | Expensive/irreversible action previewed and confirmed | partial | `manage_livestock` feed dry-run + confirm; `order_input` purchase not dry-runnable |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain why sheep cannot have cattle mineral | partial | Engine enforces species scope on mineral lots / no UI copy; `view-model.ts#herdTiles` drops `mineral.copperBand` |
| 5 | Species mismatch refused or warned before feed is consumed | partial | Engine refuses; UI shows it only after the attempt |
| 6 | Toxicity produces a visible health effect and a withdrawal that blocks sales | partial | Engine health/withdrawal; `animals-desk.tsx#HerdPage` withdrawal clocks show it on the herd / no toxicity warning card |
| 7 | Withdrawal countdown visible on both the herd and the sale dialog | partial | Herd page clocks (`herd-plan.ts#withdrawalClocks`) / sale dialog has no countdown |
| 8 | Sheep mineral recovers the deficiency without a second toxicity charge | partial | Engine behavior only; no recovery card |
| 9 | Rejections specific and non-destructive | met | Ledger authority; `tests/precision-inputs.test.ts` (missing-lot refusal, ignored caller args) |
Notes: Copper safety is engine-enforced but not explained; the herd page is the only place withdrawal days appear.

## input-12-diesel.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `refuel` is a specialist (`tool-index-dialog.tsx`); raw litres/source fields |
| 2 | Expensive/irreversible action previewed and confirmed | met | `refuel` is machinery domain (dry-run + `action-dialog.tsx#ActionDialog` Review -> Do it) |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Explain why a larger delivery is cheaper per litre and when not to buy one | partial | Bulk tiers are engine rules in the tool description (`machinery-logistics.ts#refuelToolEntry`) / no UI ladder explanation |
| 5 | Price ladder, fee and total visible before confirming | partial | `input-plan.ts#fuelLadder` exists and is tested (`src/_astro/tests/input-plan.test.ts` "maps reported diesel prices without inventing steps") but no component uses it; `market-desk.tsx#inputPrices` shows the fuel price only |
| 6 | Overfilling refused with the maximum shown, never silently clamped | partial | `tests/fuel-pricing.test.ts` "the detailed helper reports an overfill instead of silently clamping"; the form has no max button or tank-after display |
| 7 | Machine operations draw from the tank and show their burn | partial | Engine burn path; `observation.ts` machine projection keeps only id/name/condition/outOfService/repair days, dropping fuel |
| 8 | A shock changes the quote while active and stops after its end date | partial | `market-desk.tsx` shows price change vs base / no shock banner or expiry display |
| 9 | Litres and cash move exactly once per delivery | met | `tests/fuel-pricing.test.ts` reserve/burn invariants; `tests/unit/engine/p1-fuel-refuel.test.ts` book-cost settlement |
Notes: Fuel is priced and settled engine-side; the front end shows no tank level, price ladder or burn.

## inputs-09-flower-seed-and-plugs.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `plant` is a Guided chore; shop filters seeds by name only (`shop-dialog.tsx`) |
| 2 | Expensive/irreversible action previewed and confirmed | met | `plant_field`/`plant_transplants` field_work dry-run + confirm |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard` |
| 4 | Tell the three sunflower-ish SKUs apart and which field each plants | partial | Shop shows id/name/category only / no crop identity badge |
| 5 | Wrong-crop lot cannot be planted with a reason shown | partial | Engine refuses; entity picker (`entity-options.ts`) has no crop badge or disabled reason |
| 6 | Order shows deposit, balance, lead time and acres before paying | partial | `order_input` form has raw order fields (`schema-form.tsx`) / no deposit/ETA review card |
| 7 | Delivery creates exactly one lot with crop identity | partial | Engine lot with crop identity; `observation.ts` aggregates inventory by product, hiding lot identity; `tests/precision-inputs.test.ts` "flower plug SKUs load with a validated cell unit" |
| 8 | Seed expense appears once in the season report | unmet | No season report in Guided Farm; `RunDetail.tsx` shows the final score only |
| 9 | Rejections specific and non-destructive | met | `tests/precision-inputs.test.ts` |
Notes: Flower SKUs are indistinguishable in the shop; crop identity and lot-level delivery are hidden by the inventory aggregation.

## logistics-01-feed-mill-receiver.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `haul-settle-wizard.tsx#HaulSettleWizard` is a real flow, but `get_elevator_matrix` is a raw specialist and the final form is generic (`action-dialog.tsx`) |
| 2 | Expensive/irreversible action previewed and confirmed | met | Wizard `SettlementTicket` estimate plus `action-dialog.tsx#ActionDialog` Review -> Do it; logistics itself is not dry-runnable, so the estimate is the preview |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; `settlement-desk.tsx` |
| 4 | Each buyer's free capacity visible and matches enforcement | partial | Wizard shows elevator queue and booked/capacity units; the per-buyer board is only `get_elevator_matrix` text / no destination board |
| 5 | A full receiver is skipped or rerouted, never silently rejected | partial | Engine returns `SLOT_FULL` with a next available day (`tests/unit/contractmarket-fixes-elevator-slots.test.ts`); UI shows the refusal, no reroute |
| 6 | A stale booking cannot reserve the same capacity twice | partial | Engine slot authority is tested (`tests/haul-capacity.test.ts`, `contractmarket-fixes-elevator-slots.test.ts` "a farm reservation survives the daily arena refresh") / no stale-booking view or refresh action |
| 7 | Settlement ticket readable and appears in inbox and ledger | met | `haul-settle-wizard.tsx#HaulSettleWizard` SettlementTicket; inbox entry (`inbox-card.tsx`); cash posts via the engine ledger |
Notes: The wizard is the strongest UI in this batch, but the destination board and reroute path are missing.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`, `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`): power & backup card; automation asset cards; nightly log; infrastructure watch; energy site card; rule-bound state; amendment profile drawer/picker; diesel depot; variety chooser; irrigation receipts; nutrient advice; water service in the wizard.
- **Still open:**
  - all 33 sub-reports remain open (33 in-progress); the walkthrough's own tables count 84 met, 174 partial and 25 unmet criteria.
  - Milking effects are engine-honest (stamp-only) but no UI exposes the herd milking state, the honesty note or a manual fallback.
  - No barn-climate or frost-night surface exists; the only rule visibility is the Equipment desk rule drawer.
  - The irrigation pass wizard (`irrigation-pass-wizard.tsx`) covers a watering pass, not the controller's two effects.
  - Storage desk shows moisture and risk but has no gauge, target line, cap or drying cost preview.
  - No egg lot, morning card or flock link exists; withdrawal days are visible only on the herd page.
  - Power data is partly reachable through the Equipment desk summary, but there is no outage banner, drill or backup badges.
  - ...and 27 more per-report Notes lines in the walkthrough above.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
