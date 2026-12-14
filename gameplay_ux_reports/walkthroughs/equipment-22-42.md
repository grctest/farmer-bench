# Equipment reports 22-42 - verification walkthrough

> Verification of the acceptance criteria in `gameplay_ux_reports/plan-prompt/equipment-22-*.md` through `equipment-42-*.md` against the current Guided Farm UI, the server projection and the engine tests. Evidence is cited by file and, where possible, symbol. `met` needs concrete evidence; `partial` names what exists and what is missing; `unmet` means nothing exists. A report is `supported` only when every criterion is `met`.

Shared surfaces referenced below: `src/_astro/src/components/game/action-dialog.tsx` (ActionDialog: Details -> Review -> "Do it", optional Expert JSON panel only), `src/_elysia/app/src/sessions/manager.ts#preview` (dry-run preview) and `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS`, `src/_astro/src/components/game/journal-panel.tsx` (receipt, details disclosure, inbox, alerts), `src/_astro/src/components/game/equipment-desk.tsx` (fleet, dossier, repair quote, parts, booking board, workshop, service queue), `src/_astro/src/game/machine-dossier.ts#machineDossier`, `src/_astro/src/components/game/storage-desk.tsx`, `src/_astro/src/components/game/field-desk.tsx#agronomyHints`, `src/_astro/src/components/game/shop-dialog.tsx`, `src/_astro/src/game/action-catalog.ts#fieldTargets`, `src/_elysia/app/src/sessions/observation.ts#buildTurnContext` (machines, housings, inventory, desks), `src/_elysia/app/src/protocol.ts` (TurnContext, StorageDeskView), `src/_astro/src/components/play/holdings-card.tsx`, `src/_astro/src/game/view-model.ts#fieldTiles`, `src/farmbench/engine/observe-views.ts#projectFieldBlocks`.

## equipment-22-mulcher.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | `action-catalog.ts` terminate maps `terminate_crop`; no Guided mulch/terminate-cover action, so the work-order form in `tool-index-dialog.tsx` is the only path (JSON only in the optional Expert panel of `action-dialog.tsx`) |
| 2 | Expensive/irreversible preview + confirm | met | `action-dialog.tsx` Review + "Do it"; `manager.ts#preview` dry-runs `start_work_order` (scheduler in `registry.ts#DRY_RUN_DOMAINS`) |
| 3 | Result in journal/inbox, inspectable | met | `journal-panel.tsx` TurnsTab receipt + details disclosure, InboxTab; `records-dialog.tsx` |
| 4 | mulch vs terminate_cover distinct | unmet | `equipment.ts#EQUIPMENT_OPERATIONS` lists both raw operations but the UI has one generic Terminate button and no mulch action or explanation |
| 5 | Establishment bonus previewed/missed explained | partial | `crop-completion.ts` mulch-before-till bonus and `observe-alerts.ts` mulch-carry alert exist; only the generic AlertsTab summary shows, no preview or missed-bonus lesson |
| 6 | Immature-cover low-N warning + wait | unmet | `observe-views.ts#projectFieldBlocks` observes coverMix stage/termination window but nothing renders it; no warning or wait option |
| 7 | Fuel/hours/condition/cash once | partial | `equipment-mulcher.test.ts` refuses a second schedule and `tests/unit/engine/enh-once-key-convergence.test.ts` covers once-key settlement; the journal receipt has no per-line fuel/hours/condition/cash reconciliation |
| 8 | Calibration only if live | partial | `calibration.ts#mulcherCalibrationLossPct` is a real consumer, yet the UI only offers the generic `calibrate_equipment` form - no mulcher calibration status anywhere |
| 9 | Termination log persists/inspectable | partial | `records.ts#collectEntityRecords` + journal persist; no cover-specific log (N credit/residue are not in `DETAIL_KEYS`) |
| 10 | Retry no double-charge/terminate | partial | Engine refuses the second schedule (`equipment-mulcher.test.ts`) and settles once; the UI only shows the error |
Notes: The cover/mulch engine behavior is rich (N banking, establishment bonus, calibration loss, alerts) but has no dedicated surface - only generic work-order, alert and record views.

## equipment-23-stone-picker.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | Guided `stone-pick` action (`action-catalog.ts#DEFINITIONS`, `operation: stone_pick`) opened from the planner button in `field-pass-planner.tsx#StoneRow` |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; dry-run `start_work_order` |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` receipt/details and inbox |
| 4 | Stone load/tolerance meter | met | `field-ops-plan.ts#stoneSurvey` reads stoneLoad/stoneCeiling/stoneBruiseRiskPct/stoneAfterPick; `field-pass-planner.tsx#Meter` renders load against the ceiling with a verdict; tested in `tests/field-ops-plan.test.ts` |
| 5 | Below-ceiling warning, small result | met | The planner shows the skip verdict and why ("skip - the pass costs time and tramples the stand"), and the engine still refuses a below-ceiling pass (`equipment-stone-picker.test.ts`) |
| 6 | 3 ac/h prominent pre-confirm | met | Every survey row shows "N h · 3 ac/h" computed from acres at the catalog rate (`field-ops-plan.ts#STONE_PICKER_ACRES_PER_HOUR`) |
| 7 | Harvest consequence after pass | partial | Stone dockage is consumed at harvest (`harvest.ts`); the journal shows harvest details but no stone-attributed dockage forecast |
| 8 | Fuel/hours/condition/cash once | partial | Engine once-posting tests; the receipt does not reconcile the four lines |
| 9 | Picking log persists | partial | Generic records/journal only - no picking log with before/after |
| 10 | Retry no double | partial | Engine refuses and settles once; no retry feedback in the UI |
Notes: Stone load, ceiling and bruise risk already ride in `context.fields` yet no component reads them; picking runs only as a raw work order.

## equipment-24-lime-capable-spreader.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | Apply lime is a Guided crop action (`action-catalog.ts` lime -> `apply_lime`) with a structured field/rate/spreader form |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; `apply_lime` is field_work and dry-runs |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` receipt/details and inbox |
| 4 | Kit explained + one-click fix | partial | `machinery.ts` sells/configures lime_spreader_kit and `registry-work-order-lime.ts` refuses with a hint, but there is no explanation card or one-click Add kit |
| 5 | Expected pH delta before spend | met | `registry-work-order-lime.ts` returns `expectedPhDelta`; it appears as a raw preview detail via `preview-results.tsx` (no labelled line or target band) |
| 6 | Stale/sufficient plain warnings | partial | `soil-grading.ts` lime staleness math; the booking `warnings` array is dropped by `manager.ts#primitiveDetails` and no warning UI exists |
| 7 | 7-day lead visible/tracked | unmet | `equipment.json` carries lead_time_days but `shop-dialog.tsx` and `observation.ts` machines show no lead time or delivery date |
| 8 | Tons/hours/diesel/cash once | partial | `equipment-lime-capable-spreader.test.ts` posts once; journal details only |
| 9 | Lime log + pH response | partial | Generic records persist; pH is not in `TurnContext` and there is no next-season response card |
| 10 | Retry no double | partial | Engine refuses without mutation; the UI shows the error only |
Notes: Apply lime is Guided and the preview echoes expectedPhDelta; pH itself, kit state, lime freshness and lead time are absent from the UI.

## equipment-25-mechanical-weeder.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | Guided `weed-weeder` action (`action-catalog.ts`, `operation: weed`, `tool: mechanical_weeder`) opened from `field-pass-planner.tsx#WeedRow` |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; dry-run `start_work_order` |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Weed-stage window pre-confirm | met | `field-ops-plan.ts#weedPassPlan` derives the window band from weedStage; the planner row shows stage, pressure and row spacing before the action opens (`tests/field-ops-plan.test.ts`) |
| 5 | Non-row/clean/oversized refusals + next step | met | The planner renders plain refusals for broadcast crops, a clean field and late-stage weeds with a next step (engine next tool when published); engine gates unchanged (`pest-weed-gates.test.ts`) |
| 6 | Crop-injury warning | met | `hoeInjuryRisk` is rendered as marginal (<30%) or high (>=30%) warnings in the planner row (`field-ops-plan.ts#weedPassPlan`) |
| 7 | Fuel/hours/condition/cash once | partial | `equipment-mechanical-weeder.test.ts` zero-burn and wear-posting cases; receipt only |
| 8 | Weeding log + seedbank trend | partial | Records/journal persist; no seedbank history or trend projection |
| 9 | Retry no double | partial | Engine refuses; no retry surface |
Notes: The agronomy is observed but only appears as generic field hints; no weed-stage strip, refusal cards or seedbank trend.

## equipment-26-row-hoe.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | Guided `weed-hoe` action (`action-catalog.ts`, `tool: row_hoe`), disabled in the planner for broadcast crops |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Row spacing/stage/canopy visible | partial | Row spacing, stage and injury risk now render in the planner; canopy is still not projected by the engine, so it is not shown |
| 5 | Closed canopy/non-row refusal + next step | partial | `equipment-row-hoe.test.ts` books injury for late canopy and rejects broadcast wheat; no plain refusal card or alternative |
| 6 | Operator skill affects injury warning | partial | `context.workers` skill is in `workforce-panel.tsx`, but the hoe form does not match skill to spacing or warn |
| 7 | Fuel/hours/condition/cash once | partial | Engine posts once; receipt only |
| 8 | Hoeing log records injury | partial | Journal/records show the result; injury is not in `DETAIL_KEYS`, so no injury log |
| 9 | Retry no double | partial | Engine refuses; no retry surface |
Notes: Row spacing, operator skill and injury risk exist in the engine and context but not as a planner; canopy is not projected.

## equipment-27-forage-cutter.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Harvest a field is Guided (`action-catalog.ts` harvest); mow/rake/terminate-cover are raw work orders |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; field_work dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Early-cut premium/rain haircut pre-confirm | partial | `equipment-forage-cutter.test.ts` proves premium/haircut and observation disclosure; no quality gauge, only dry-run details |
| 5 | Crop scope explicit, refused with suggestion | partial | `equipment.json` crop_scope and the scoped-refusal test exist; `action-catalog.ts#fieldTargets` lists every field and no scope chips are shown |
| 6 | Rain on curing windrow alert | unmet | No windrow state in `TurnContext`; `weather-card.tsx` shows a generic forecast only |
| 7 | Storage capacity/lot quality inspectable | partial | `storage-desk.tsx` structure capacity and lot hints; forage/hay quality by lot is not projected |
| 8 | Fuel/hours/condition/cash once | partial | Engine settlement once; receipt only |
| 9 | Cover termination books N and residue | partial | `crop-care-expansion.test.ts` proves N banking on termination; no residue display and termination is a separate order |
| 10 | Retry no double | partial | Engine refuses; no retry surface |
Notes: Harvest is Guided; mow/rake/terminate and the quality, windrow and storage panels are missing.

## equipment-28-potato-planter-4row.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Plant a crop is Guided; delivery, calibration and attach flows are specialist forms |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; `manager.ts#preview` dry-runs `plant_field` (field_work) - the report's DRY_RUN_UNSUPPORTED note is outdated |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Three prices labelled distinctly | unmet | `shop-dialog.tsx` equipment tab has a single "Buy machinery" button |
| 5 | 28-day lead before, arrival after | partial | `equipment.json` lead_time_days and the `buy_machine` description; no pre-order display and `observation.ts` machines carry no delivery/arrival |
| 6 | Potato-only scope enforced + explained | partial | `equipment-potato-planter-4row.test.ts` refuses corn; `action-catalog.ts#fieldTargets` lists every field, so scope is learned from the refusal |
| 7 | Seed rate + N recommendation shown | partial | `action-catalog.ts#suggestedInputValue` suggests seed_units; the 200 lb/ac N target is engine-only (`equipment-potato-planter-4row.test.ts`) |
| 8 | Calibration status + population error | partial | `calibrate_equipment` form and the never-calibrated notice test; no meter or status before/after |
| 9 | Refused planting changes nothing + next action | partial | Engine refuses without mutation (`crops-potato.test.ts`); UI error only, next action only if the refusal detail names a tool |
| 10 | Estimates labelled, settle in journal | partial | Journal details show settled numbers; no estimate labels in the UI |
Notes: Plant is Guided and previewable, but the planter has no price triad, delivery tracker, calibration meter or N recommendation in the UI.

## equipment-29-potato-harvester-2row.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Harvest a field is Guided; no pre-lift dialog or storage handoff |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; field_work dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Compare owning vs hiring | partial | `hire-contractor.ts`/`contractor-desk.tsx` exist for combine_harvest and others; no own-vs-lease-vs-hire comparison for the potato lift and no honest unavailable card |
| 5 | 35-day lead and price/residual/lease distinct | partial | Catalog figures exist (`equipment.json`); `shop-dialog.tsx` shows none of them |
| 6 | Storage capacity pre-lift, full store blocks | partial | `storage-desk.tsx` capacity bar and the engine full-bin refusal (`equipment-potato-harvester-2row.test.ts`); no pre-lift capacity check or next-step handoff |
| 7 | Stone/frost/mud/bruise risk pre-commit | partial | `observe-views.ts` cureForecast/stoneBruiseRiskPct are dropped by `view-model.ts#fieldTiles`; frostOverride is a hidden optional input - no risk surface |
| 8 | Cure/grade outcome + damage reasons | partial | Journal details and `storage-desk.tsx` lot grade; no cure/grade panel with damage reasons |
| 9 | Bad lift worth less at sale | partial | Engine grade feeds lot value; the UI shows only aggregate inventory value, no attribution |
| 10 | Units always, estimates labelled | partial | Units appear in storage/form; no estimate labels |
Notes: Harvest and storage tools exist; the storage bottleneck, pre-lift risks and cure/grade attribution are not surfaced.

## equipment-30-beet-defoliator-lifter.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Harvest and Deliver to the co-op are Guided; contract and clamp tools are specialist forms |
| 2 | Preview + confirm | partial | `action-dialog.tsx` Review + "Do it"; dry-run works for machinery/field_work/storage, but `deliver_to_coop` is community domain (`registry.ts#DRY_RUN_DOMAINS`) so its preview is DRY_RUN_UNSUPPORTED |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Contract to delivered roots without JSON | partial | Co-op delivery is Guided (`action-catalog.ts` coop-deliver); `sign_specialty_contract`/`get_specialty_terms` are raw forms in the tool index |
| 5 | 42-day lead before buy/lease | partial | `equipment-beet-defoliator-lifter.test.ts` proves the 42-day catalog lead; no UI shows it before purchase |
| 6 | Beet-only scope + 200 hp enforced/explained | partial | Engine refuses the wrong crop; the picker is unfiltered and no scope/hp explanation is shown |
| 7 | No-contract state visible, consequence real | unmet | No contract card or red state; the consequence arrives only as a generic alert/inbox line (`evidence-lists.tsx`), with the engine gate in `tests/contract-sale-gate.test.ts` |
| 8 | Clamp days/frost visibly change sugar/tare | partial | `equipment-beet-defoliator-lifter.test.ts` persists clamp days and frost protection; no clamp panel and sugar/tare are not rendered |
| 9 | Settlement sheet explains sugar/tare dollars | unmet | No settlement sheet; `settlement-desk.tsx` reconciles grain elevator tickets, not sugar/tare |
| 10 | Bands estimates; settlement settled | partial | No estimate labels anywhere; settlement through the ticket is settled |
Notes: Most tools exist but the contract -> clamp -> settlement chain has no card, panel or sheet.

## equipment-31-grain-header-20ft.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Harvest a field is Guided; header mount/settings are generic form inputs |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; field_work dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Three prices labelled | unmet | `shop-dialog.tsx` shows no price rows |
| 5 | 7-day lead + 1-hour switch visible | partial | `equipment-grain-header-20ft.test.ts` charges one hour on a switch; no lead time, switch cost or receipt is displayed |
| 6 | Crop scope enforced, mismatch real loss | partial | Scope is enforced (`crop-protection-harvest-mistakes.test.ts`) and mismatch loss is priced (`harvest.ts#HEADER_MISMATCH_LOSS_PCT`); the picker is unfiltered and no mismatch estimate or modal exists |
| 7 | Settings ranges + loss preview | partial | `harvest_field` schema min/max render as number bounds in `action-dialog.tsx`; no window hints or loss preview |
| 8 | Wet grain/full bins blocked + next step | partial | `storage-desk.tsx` capacity/moisture hints and engine gates; the harvest flow has no unload/dry gate |
| 9 | Lot card bushels/moisture/grade | partial | `storage-desk.tsx` lots show moisture/grade; no post-pass lot card (inventory is aggregated) |
| 10 | Loss preview estimate; lot card settled | partial | No loss preview; journal details show the settled result |
Notes: Harvest is Guided and the engine prices header mismatch loss, but the header has no identity, price rows or loss preview in the UI.

## equipment-32-corn-header-8row.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Harvest a field is Guided; header mount/settings are generic inputs |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; field_work dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | New/used/lease prices distinct | unmet | `shop-dialog.tsx` has only the Buy machinery button |
| 5 | Four-crop scope clear, corn_early explained | partial | `equipment.json` crop_scope includes corn_early; no coverage strip and the alias is never explained |
| 6 | Soybeans run causes visible 18% loss | partial | `harvest.ts#headerMismatchOutcome` prices the 18% loss and dockage; no UI estimate and lot/sale attribution is only through aggregate value |
| 7 | Settings windows + loss preview | partial | Schema min/max only (`action-dialog.tsx`); no windows or preview |
| 8 | Wet grain/full bins gated + next steps | partial | `storage-desk.tsx` + engine gates; no harvest-flow gate |
| 9 | Mismatch loss estimate before, settled after | partial | No mismatch estimate before the cut; settled loss appears in journal details/aggregate value |
Notes: Same header gaps as 31; the corn_early alias and the 18% mismatch cost are unexplained and unshown.

## equipment-33-grain-bin-and-silo.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Storage desk + Guided Store grain; prep/aerate/entry are specialist forms |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; storage/operations dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Prep/fill/aerate/sell without JSON | partial | `storage-desk.tsx` quick actions expose manage_storage/store_grain/sell; prep and aeration are forms, not a flow |
| 5 | Capacity/moisture/mixing checked before move | partial | Structure capacity bar and lot moisture hints in `storage-desk.tsx`; the fill form has no moisture-compatibility or mixing warning |
| 6 | Prep freshness + spoilage multipliers visible | partial | `prepFreshDaysRemaining` is projected in `protocol.ts#StorageStructureView` but not rendered in `storage-desk.tsx`; the multiplier is not shown |
| 7 | Unsafe entry refused with gates + fix | partial | `bin_entry` form and engine enforcement; no oxygen/crust/harness/observer checklist |
| 8 | Stored grade reaches sale price | partial | Grade shown on lots in `storage-desk.tsx#StorageHints`; no grade-to-price card (settlement desk is separate) |
| 9 | Heating temp estimate labelled, grade settled | partial | `siloHeatingRisk` is a boolean chip, no temperature estimate label; sale grade is settled |
Notes: The storage desk shows capacity, condition, moisture and risk chips, but prep freshness, safety gates and grade-to-price are missing.

## equipment-34-root-storage-cellar.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Specialist forms only (`store_root_crop`, `configure_root_store`, `build_root_storage`) through the tool index |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; storage-domain dry run covers the root-store tools |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Build/load/cure/hold/sell without JSON | partial | The forms exist, but there is no cellar card or detail view |
| 5 | cwt/t/short ton consistent, labelled | partial | Units are schema fields; `storageView` publishes usedCwt/freeCwt/capacityCwt but `protocol.ts#StorageStructureView` drops them - no converter |
| 6 | Capacity enforced before loading | partial | Engine overfill refusal (`equipment-root-storage-cellar.test.ts`); no pre-load capacity in a root flow (`storage-desk.tsx` shows capacity after the fact) |
| 7 | Cure/hold bands + day counters visible | partial | Engine publishes curingDays and holding bands; the protocol drops curingDays and the desk shows holding days only for risk lots - no band panel |
| 8 | Clamp days + frost protection real | partial | Engine clamp hold/frost tests; no clamp panel or frost alert |
| 9 | Loss per 30 days in weight and dollars | partial | Night loss is tested (`equipment-root-storage-cellar.test.ts`) but appears only as inbox prose - no weight/dollar card |
| 10 | Projected value estimate; sale settled | partial | No projected-value surface; the sale price settles at the outlet/ticket |
Notes: Root-storage tools exist and the engine publishes cwt/cure/holding data, but the protocol drops most of it and no cellar card exists.

## equipment-35-grain-dryer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Dry stored grain is Guided (`action-catalog.ts` dry-grain -> `manage_storage`); no dryer card or batch runner |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; storage dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Plan/run/store a batch without JSON | partial | Guided dry-grain form and manage_storage; no plan/run/stop batch lifecycle (automation only via buy_automation/set_automation forms) |
| 5 | Provisional vs calibrated fuel rates | partial | `equipment-grain-dryer.test.ts` proves the calibrated band midpoint; no provisional/calibrated badge in the UI |
| 6 | Planner shows hours/fuel/cost pre-start | partial | Dry-run details report the estimates through `manager.ts#preview`; no planner calculator layout |
| 7 | Heat-damage risk before/after | partial | Temperature input min/max in the form and engine damage tests; no risk meter |
| 8 | Commercial drying real comparison | unmet | No commercial fee in `TurnContext` and no comparison panel |
| 9 | Planned values estimates; report settled | partial | No estimate labels; journal details show settled fuel/cost |
Notes: Only a Guided dry-grain form exists; there is no dryer card, batch lifecycle, calibration badge or commercial comparison.

## equipment-36-barn-and-machine-shed.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Build housing is Guided; build/repair/sell/lay-up go through the equipment desk and tool index |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; operations/machinery dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Build/house/lay up/repair/sell without JSON | partial | `create_housing` Guided; `build_structure`/`repair_structure`/`sell_structure`/`lay_up_machine` are reachable via `equipment-desk.tsx` and the tool index, not a structure flow |
| 5 | Barn and shed distinct assets/roles | partial | Housings projection vs structure records; the farm board building tile shows capacity only (`view-model.ts#buildingTiles`) - no distinct cards |
| 6 | 20-head failure loss visible | partial | `equipment-barn-and-machine-shed.test.ts` removes 20 head on failure; no UI shows the consequence before it happens |
| 7 | Storm 40% cap, flood 15% | partial | Engine caps tested; stormDamagePct/floodProtected are projected for storage structures but not rendered in `storage-desk.tsx` |
| 8 | Partial repair honest, storm clears at 100% | partial | `equipment-barn-and-machine-shed.test.ts` repair pricing; no repair dialog comparing partial vs full |
| 9 | Storm estimate, receipt settled | partial | No storm panel; the journal receipt is settled |
Notes: Housing and structure tools are reachable, but there are no barn/shed cards, storm panel or repair comparison.

## equipment-37-fuel-tank-and-water-system.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Refuel is a specialist form; Water a herd is Guided; no diesel or water card |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; machinery dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Order diesel/refuel/protect water without JSON | partial | Refuel via the tool index, manage_water/heat_paddock_water forms; no order-diesel dialog |
| 5 | Quote breaks out base/delivery/discount | partial | The engine refuel quote carries the lines (`fuel-pricing.ts`, `tests/fuel-pricing.test.ts`); no quote UI, only the raw form |
| 6 | 2%/5% tiers + elevator premium visible | partial | `tests/fuel-pricing.test.ts` proves the tiers; the base quote is observed but no tier ladder or elevator comparison is rendered |
| 7 | 5 L reserve enforced + explained | partial | `equipment-fuel-tank-and-water-system.test.ts` reserve states; the yard tank level is not in `TurnContext`, so no gauge or reserve band |
| 8 | Freeze fraction + refusal visible/fixable | partial | `water-desk.tsx` frost watch and heat/rotate forms; freeze fraction and herd refusal are not shown as a water card |
| 9 | Quote estimate, paid price settled | partial | No quote surface; next-morning delivery settles into journal details |
Notes: Refuel and water tools exist; the tank gauge, tier ladder, reserve band and freeze/refusal card are not in the UI.

## equipment-38-greenhouse.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Scout a field is Guided; manage_greenhouse/release_beneficials are specialist forms; no greenhouse panel |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; field_work dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Enable/set/scout/release/advance without JSON | partial | `manage_greenhouse` form, Guided scout, `release_beneficials` form, Guided phase advance - no single greenhouse flow |
| 5 | Setpoints range-checked + costed | partial | Schema min/max render in `action-dialog.tsx`; no energy/water cost preview |
| 6 | Disease responds to climate, affects yield/grade | partial | `equipment-greenhouse.test.ts` and `tests/beneficial-release.test.ts`; disease pressure is not projected to the UI (`protocol.ts` has no greenhouse view) |
| 7 | Beneficial releases validated crop/pest | partial | Engine validation tests; the release form only reports the failure after submit |
| 8 | Field seam distinct from structure asset | partial | No seam marker; the farm board shows generic building tiles (`view-model.ts#buildingTiles`) |
| 9 | Energy/water cost estimate, ledger settled | partial | No cost surface; the ledger line appears in journal details |
Notes: All the greenhouse verbs exist as forms but there is no greenhouse panel, setpoint costing, pest list or nightly line.

## equipment-39-skid-loader-bucket.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Buy equipment is Guided; mount/construct are `configure_machine`/`start_work_order` specialist forms; no loader bay |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; machinery/scheduler dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Buy/mount/work/sell without JSON | partial | Buy and sell are Guided; mount and construct are raw forms - no attachment flow |
| 5 | Bucket distinct from loader, separate NAV | partial | Each attachment is its own machine row in `holdings-card.tsx#machineRows`; no parent-loader link and NAV is one aggregate (`finance.navCents`) |
| 6 | Three prices new/used/lease | unmet | `shop-dialog.tsx` shows no prices |
| 7 | Switch time + travel shown | partial | `equipment-skid-loader.test.ts` proves the 0.5 h / 4 km switch; no UI displays it |
| 8 | Construct +10% exactly once | partial | `equipment-skid-loader.test.ts` raises condition/resale once; no job card or once-per-order note |
| 9 | Fuel from loader tank, reserve respected | partial | Engine `refuel` and loader tank; `observation.ts` machines have no fuel/attachment, so the reserve is not shown |
| 10 | +10% preview estimate, receipt settled | partial | Dry-run may report the condition change; no estimate label and no settled job receipt |
Notes: The bucket is a machine row among many; there is no loader bay, price triad, switch display or +10% job card.

## equipment-40-skid-loader-blade.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Buy equipment is Guided; mount/construct are specialist forms |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Buy/mount/work/sell without JSON | partial | Buy/sell Guided; mount/construct raw forms; no grading/snow verb |
| 5 | Distinct from loader in Holdings and NAV | partial | Separate machine rows in `holdings-card.tsx`; no parent link, NAV aggregate |
| 6 | New/used/lease prices labelled | unmet | `shop-dialog.tsx` shows no prices |
| 7 | Switch time visible | partial | Engine switch cost is tested (`equipment-skid-loader.test.ts`); no UI |
| 8 | Construct +10% exactly once | partial | Engine once-test; no job card |
| 9 | Fuel from loader tank, reserve respected | partial | Engine fuel; loader tank not projected |
| 10 | +10% preview estimate, receipt settled | partial | Dry-run only; no estimate label or receipt |
Notes: Same as 39 for the blade; the width comparison and grading/snow verbs are absent.

## equipment-41-skid-loader-forks.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Buy equipment is Guided; mount/construct are specialist forms; material handling has no operation |
| 2 | Preview + confirm | met | `action-dialog.tsx` Review + "Do it"; dry-run |
| 3 | Result in journal/inbox | met | `journal-panel.tsx` |
| 4 | Buy/mount/work/sell without JSON | partial | Buy/sell Guided; mount/construct raw forms - no material-handling verb |
| 5 | Distinct from loader in Holdings/NAV | partial | Separate machine rows; no parent link and NAV is aggregate |
| 6 | New/used/lease prices labelled | unmet | `shop-dialog.tsx` shows no prices |
| 7 | Construct +10% exactly once | partial | `equipment-skid-loader.test.ts` once-test; no job card |
| 8 | Fuel from loader tank, reserve respected | partial | Engine fuel; tank and reserve not projected |
| 9 | +10% preview estimate, receipt settled | partial | Dry-run only; no estimate label or receipt |
Notes: Same as 39 for the forks; material handling has no engine operation to surface.

## equipment-42-flower-cutter.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Harvest a field is Guided, but the crew cut is not a schedulable operation, so the central flow cannot run |
| 2 | Preview + confirm | partial | `action-dialog.tsx` Review + "Do it" for existing actions; the crew cut has no action to preview |
| 3 | Result in journal/inbox | partial | Harvest results land in `journal-panel.tsx`; no cut, wage or grade lines |
| 4 | Two-crop scope enforced + explained | partial | `equipment.json` scope is the two flower crops and the engine enforces it; no UI chips or explanation |
| 5 | No combine/header/mower completes a cut | partial | Capability gate is engine-side (only `flower_cutter` has cut_flowers); the picker does no machine-role validation (`action-catalog.ts#fieldTargets`) |
| 6 | Per-cut hours/wages before/after | unmet | No crew-cut flow and no hours/wages preview or post line |
| 7 | Missing/unqualified crew blocks | unmet | `workforce-panel.tsx` lists skills, but no crew binding or qualification check for a cut order exists |
| 8 | Cooler capacity gates harvest | partial | Cooler is a structure shown in `storage-desk.tsx` and gated in the engine (`tests/flower-cooler.test.ts`); no pre-cut cooler check |
| 9 | Wage/grade forecasts estimates, posted wages/grade settled | partial | No forecast surface; flower grade/vase life are dropped by `StorageLotView`, so no settled lot grade is shown |
Notes: The acquire/mount/service shell exists, but the crew cut is not schedulable, so hours, wages, cooler and grade criteria cannot be met.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`): dealer browser/compare; machine identity page; structure detail; loader bay; work-order receipt.
- **Still open:**
  - all 21 sub-reports remain open (21 in-progress); the walkthrough's own tables count 50 met, 135 partial and 15 unmet criteria.
  - The cover/mulch engine behavior is rich (N banking, establishment bonus, calibration loss, alerts) but has no dedicated surface - only generic work-order, alert and record views.
  - Stone load, ceiling and bruise risk already ride in `context.fields` yet no component reads them; picking runs only as a raw work order.
  - Apply lime is Guided and the preview echoes expectedPhDelta; pH itself, kit state, lime freshness and lead time are absent from the UI.
  - The agronomy is observed but only appears as generic field hints; no weed-stage strip, refusal cards or seedbank trend.
  - Row spacing, operator skill and injury risk exist in the engine and context but not as a planner; canopy is not projected.
  - Harvest is Guided; mow/rake/terminate and the quality, windrow and storage panels are missing.
  - ...and 15 more per-report Notes lines in the walkthrough above.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
