# Loaders and attachments - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/09-loaders-and-attachments.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk lists loader and attachment records with a parts table, the Water desk shows drainage assets and condition, and infrastructure inspect/repair tools exist, but there is no attachment rack with suitable tasks, no construct planner, no overload or tip card, and no field-access view.

## What the prompt asks for

- Loader and attachment baseline: `skid_loader`, `skid_loader_bucket`, `skid_loader_blade`, `skid_loader_forks` condition, hours, service, fuel reserve, configured attachment, target assets, field state and workers.
- Named limits: 5 L/h, 70 L tank, 1.8 m bucket, 2.1 m blade, 1.2 m forks, the rated load and the construct tasks each attachment is suitable for.
- A construct job planner for ditch, culvert, lane, entrance and fence, with expected condition gain, defect risk, fuel and hours.
- An overload and tip card: load versus rated load on the current task and a tip-hazard band with the slope.
- Infrastructure status per asset: condition, due day, defect, blocked drainage and the field access it gates.
- A drainage status view: ditch and culvert flow, blocked flag and upstream fields at risk.
- A worker safety card: qualification, fatigue, PPE and rollover risk.
- Actions: attach implement, construct or grade, inspect asset, repair asset, clear drainage, repair loader, refuel, install predator control or fix fence.
- Warnings for wrong attachment, overload, tip hazard, low fuel, overdue service, defect, storm damage, blocked drainage and livestock escape risk.
- Disclosures of a construct defect, field compaction, neighbour liability from flooding, and the difference between inspecting and repairing.
- Accessibility: keyboard path, icon-plus-text states, load in t, fuel in L, condition %, distance m, $ tabular, reduced motion and tooltips for rated load, tip hazard, defect, culvert and drainage.
- An AI cockpit job view with the construct call, asset condition deltas and any refused attachment or overload with its code.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Loader tile with attachment stamp and rated load | partial | partial | partial | Generic `MachineRow` (`equipment-desk.tsx:233-274`); `attachmentId` in `MachineView` (`protocol.ts:1018-1053`); parts table `equipment-desk.tsx:1076-1143` |
| Attachment rack with suitable tasks | partial | partial | no | Parts and attachments are a table with kind, condition and value (`equipment-desk.tsx:1110-1138`); no suitable-task list |
| Construct planner | no | partial | no | `start_work_order` with `operation: 'construct'` (`registry-work-orders.ts:404-470`); no action-catalog entry |
| Overload and tip card | no | no | no | Engine gate `constructAttachmentGate` (`application-constraints.ts:2021-2060`); hazard `:2081-2100`; no UI |
| Infrastructure status per asset | partial | partial | partial | Water desk drainage card (`water-desk.tsx:1140-1215`); inspect/repair tools (`infrastructure.ts:234-290`) |
| Drainage status with upstream fields | partial | partial | no | Drainage records and assets (`water-desk.tsx:366-374`, `:1140-1215`); no upstream/downstream map |
| Field access gating | no | no | no | Engine `assetWatch` and `field_access` affects (`observe-views.ts:1932-2006`); not projected to the wire or UI |
| Worker safety card | partial | partial | no | Crew and qualification surfaces in `crew-plan.ts`; no rollover/PPE card on the Equipment desk |
| Refuel / repair loader | yes | yes | partial | Workshop groups (`equipment-desk.tsx:1266-1330`); power summary fuel (`:1526-1566`) |
| Warnings with ids and action | partial | partial | partial | Condition and Down badges (`equipment-desk.tsx:242-271`); drainage failed badge (`water-desk.tsx:1188-1190`) |
| Manual loader/attachment/asset/task pickers | n/a | partial | n/a | Generic prefill only; no construct-specific choices in `entity-choices.ts` |

## Gaps

- No construct action in the guided catalog: `start_work_order` accepts `operation: 'construct'` (`registry-work-orders.ts:404-470`), but `action-catalog.ts` has no loader or construct entry, and neither the Equipment nor Water desk filter surfaces one.
- No attachment rack: the parts table (`equipment-desk.tsx:1076-1143`) lists attachments as assets but never says which construct sub-task each is suitable for, though the engine has `ATTACHMENT_CONSTRUCT_SUITABILITY` (`application-constraints.ts:1993-2001`).
- No overload or tip card: `constructAttachmentGate` refuses `WRONG_ATTACHMENT` and `LOADER_OVERLOAD` (`application-constraints.ts:2021-2060`) and `loaderTipHazardPct` prices the hazard (`:2081-2100`), but the dashboard shows neither before dispatch.
- No worker safety card: rollover risk, PPE and qualification are not on the Equipment desk; the worker task wizard only offers `fence_patrol`, `ditch_mowing` and `lane_culvert_check` (`worker-task-wizard.tsx:23-25`).
- No field-access view: the engine groups lane, entrance, ditch and machine pauses into `field_access` (`observe-views.ts:1978-2006`), but no desk shows which field is blocked by which asset.
- The Water desk drainage card (`water-desk.tsx:1140-1215`) shows asset condition and a failed badge but not upstream fields at risk, storm protection or the repair comparison.
- No defect state on a freshly constructed asset and no inspect action beside it; `inspect_infrastructure_asset` exists (`infrastructure.ts:234`) but is All-tools only.
- No storm-damage comparison: the engine has flood protection and storm damage (`StorageStructureView.stormDamagePct`, `protocol.ts:819-836`), but the loader/asset flow never shows it.
- The loader's fuel reserve is a generic fuel gauge (`equipment-desk.tsx:775-787`, `:1526-1566`); the 5 L/h draw and 70 L tank are not framed as a job budget.
- No empty state for a loader with no attachments or no construct target.

## Proposed UX

- **Loader card** on the Equipment desk: condition, hours, service chip, fuel against a reserve line, current attachment and its rated load. Below it, a **rack of four attachment cards** (loader, bucket, blade, forks), each with condition and its suitable tasks; an unsuitable task on the selected card is greyed with the reason.
- **Construct planner**, four steps: Task (grade lane, cut ditch, set culvert, build fence) -> Target asset -> Load check -> Review.
  1. Task cards with an icon and one-line purpose.
  2. Asset picker filtered to compatible kinds, each showing condition, due day and field access it gates.
  3. Load check: a load bar against the attachment rating, a tip-hazard band with the slope if any, and a plain verdict ("Safe: 1.2 of 1.5 t") or ("Overload: wear +18%, tip risk elevated").
  4. Review: expected condition gain, defect risk, fuel, hours and the asset's post-job state - estimates labelled.
- **Infrastructure card** in the Water desk: per asset, condition, due day, defect chip, blocked drainage and a "Gates field X" chip. Inspect is free and quoted; Repair is priced.
- **Drainage view:** ditch and culvert rows with flow state, a blocked flag and the fields upstream and downstream, so a neighbour liability is visible before the storm.
- **Worker safety strip** on the loader card: qualification, fatigue, PPE and a rollover band, with the refusal reason when an operator is not allowed.
- **Refusal recovery** keeps the loader and task selected and offers: Switch attachment, Split the job, Refuel, Inspect, Repair, Hire contractor.

## Data and server needs

- Project attachment suitability and rated load into the equipment view; `MachineView` (`protocol.ts:1018-1053`) has `attachmentId` but no rating or suitable tasks.
- Expose a construct preview: sub-task, asset, expected condition gain, defect risk, load versus rating, tip hazard, fuel and hours.
- Project the engine `assetWatch` rows (`observe-views.ts:2253`) with `field_access` affects into the infrastructure desk view so field blocking is visible.
- Add upstream/downstream field ids and flood liability to the drainage asset projection.
- Add worker qualification, fatigue and PPE state for the loader operator to the equipment or people projection.
- Add construct, inspect, repair and clear-drainage actions to `action-catalog.ts` and loader, attachment, asset and task choices to `entity-choices.ts`.

## Accessibility

- Keyboard path: loader card -> attachment -> task -> asset -> confirm.
- Attachment, overload, defect and drainage are icon plus text with numbers; the tip band carries a word ("steady" / "caution" / "tip risk") not only colour.
- Load in t, fuel in L, condition %, distance in m and $ with tabular figures.
- Reduced motion: the loader does not animate across the map; asset cards update in place.
- Rated load, tip hazard, defect, culvert and drainage have plain-language tooltips.

## Player mental model and learnability

- **Prerequisites:** a loader does different jobs with different attachments; built assets can be defective; drainage protects fields downstream.
- **Likely misconception:** "any attachment can do any job." The rack must show suitable tasks and refuse the rest before dispatch.
- **First success:** grading a lane that was blocking field access and seeing the field become reachable.
- **Teaching order:** attachment and task -> load and tip -> fuel and service -> construct defect -> inspection and repair -> drainage and spread -> storm protection.
- **Safe practice:** practice mode; construct is previewed; an inspection is free; a repair is quoted.

## Usability risks

- **An attachment is used for the wrong job** - prevention: unsuitable tasks are greyed with the reason and the gate refuses; recovery: switch and re-run.
- **An overloaded job is completed as if fine** - prevention: the load check shows wear uplift and tip hazard before commit; recovery: split the job.
- **A defect is invisible until a storm** - prevention: the asset card shows a suspected defect right after construction with an Inspect action; recovery: inspect and repair before the weather event.
- **A flooded neighbour is a surprise** - prevention: the drainage card shows upstream and downstream fields; recovery: the liability is posted with the asset that caused it.

## Emotional experience and pacing

- **Before:** the can-do mood of a loader and a list of jobs.
- **During:** tactile satisfaction in a clean grade; a jolt of caution on a slope or an overload.
- **After:** pride in a working ditch and lane, or a sober look at a defect.
- **Peak and ending:** the peak is the field opening up after a blocked lane is fixed; the ending is the infrastructure record at year end. Remove carelessness without removing fun: make load and defect warnings feel like part of the craft.

## Juice and feedback moments

- **Construct completes** (level 2): the asset card's condition rises to the settled value and the field-access chip unlocks; reduced motion: final card; sound: a solid earth thud, opt-in.
- **Overload warning** (level 2): the tip band tilts and the wear number rises; reduced motion: static band; sound: one strained creak, opt-in.
- **Drainage restored** (level 3): the ditch flow indicator clears and the upstream field risk falls; reduced motion: final indicator; sound: a soft water rush, opt-in.

## Open questions

- Should the player see the whole drainage network or only the assets they touched?
- How much of the neighbour liability should be visible before a flood?
- Is a loader better taught as a tool or as a worker with a skill?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] An unsuitable attachment is refused before dispatch with the task and the reason.
- [ ] Load versus rated load and tip hazard are shown before a construct order.
- [ ] A construct defect is visible on the asset and can be inspected and repaired.
- [ ] Drainage failure reaches field access and neighbour liability through the asset's state.
- [ ] Storm damage posts once per event and the protection comparison is shown.
- [ ] Fuel, repair, labour and violations reconcile once in the ledger.

## Core dependencies (out of scope)

- Attachment compatibility, overload wear, tip hazard, construct condition gain, storm damage and drainage effects are engine models (`application-constraints.ts:1976-2100`, `compliance.ts:805-854`); the UI displays them.
- Asset condition, field gates, worker safety and settlement are engine/catalog truth (`equipment.json` loader rows; `observe-views.ts:1932-2006`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No construct action in the guided catalog: `start_work_order` accepts `operation: 'construct'` (`registry-work-orders.ts:404-470`), but `action-catalog.ts` has no loader or construct entry, and neither the Equipment nor Water desk filter surfaces one.
  - No attachment rack: the parts table (`equipment-desk.tsx:1076-1143`) lists attachments as assets but never says which construct sub-task each is suitable for, though the engine has `ATTACHMENT_CONSTRUCT_SUITABILITY` (`application-constraints.ts:1993-2001`).
  - No overload or tip card: `constructAttachmentGate` refuses `WRONG_ATTACHMENT` and `LOADER_OVERLOAD` (`application-constraints.ts:2021-2060`) and `loaderTipHazardPct` prices the hazard (`:2081-2100`), but the dashboard shows neither before dispatch.
  - No worker safety card: rollover risk, PPE and qualification are not on the Equipment desk; the worker task wizard only offers `fence_patrol`, `ditch_mowing` and `lane_culvert_check` (`worker-task-wizard.tsx:23-25`).
  - No field-access view: the engine groups lane, entrance, ditch and machine pauses into `field_access` (`observe-views.ts:1978-2006`), but no desk shows which field is blocked by which asset.
  - The Water desk drainage card (`water-desk.tsx:1140-1215`) shows asset condition and a failed badge but not upstream fields at risk, storm protection or the repair comparison.
  - No defect state on a freshly constructed asset and no inspect action beside it; `inspect_infrastructure_asset` exists (`infrastructure.ts:234`) but is All-tools only.
  - No storm-damage comparison: the engine has flood protection and storm damage (`StorageStructureView.stormDamagePct`, `protocol.ts:819-836`), but the loader/asset flow never shows it.
  - The loader's fuel reserve is a generic fuel gauge (`equipment-desk.tsx:775-787`, `:1526-1566`); the 5 L/h draw and 70 L tank are not framed as a job budget.
  - No empty state for a loader with no attachments or no construct target.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
