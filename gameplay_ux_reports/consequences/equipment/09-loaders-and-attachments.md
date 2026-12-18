# Loaders and attachments - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/09-loaders-and-attachments.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the loader bay is a real attachment rack with a Mount action, and the Water & Energy desk has grown a genuine engine-backed drainage table and an infrastructure watch list that names what each asset blocks and offers a prefilled repair, but there is still no construct job planner, no rated-load or tip card, no attachment-suitability text and no defect-to-storm story in the loader flow.

## Since the last report

Static review only this pass: the 2026-12-16 Playwright evidence was not re-run (the user asked for no tests, builds or type-checks), so **Fixed** below means the current code shows the capability, not that its e2e test is green.

- **Remains** - loader bay with attachment rack: still a loader header, mounted stamp and three slots with condition and Mount (`equipment-desk.tsx:2043-2177`).
- **Remains** - attachment suitability and task filter: the slot card still shows only Available/Mounted (`equipment-desk.tsx:2119-2126`); `suitableConstructTasks` and `ratedLoadT` exist in the catalog (`equipment.json:431-432`, `:460-461`, `:489-490`, `:518-519`) and the suitability table exists engine-side (`application-constraints.ts:1972-2008`), but neither reaches `DealerMachineView` (`protocol.ts:3370-3389`) or any desk.
- **Remains** - overload and tip card: no load input, rated-load bar or tip band in the bay; `loaderHazardFires` is still defined and never called (`application-constraints.ts:2080`), and no `applyMachineWear` caller passes `loadT`/`ratedLoadT` (`machinery.ts:227-234`; call sites `machinery-system.ts:497`, `:518`, `registry-livestock.ts:1837`, `inputs.ts:998`).
- **Remains** - construct planner with asset and condition gain: no curated construct action in `action-catalog.ts`; the only path is the All tools `start_work_order` form (`scheduler.ts:342-383`) and the engine's construct effect (`registry-work-orders.ts:840-905`).
- **Remains** - infrastructure asset condition, due day and failed flag: `InfrastructureDeskView.assets` still carries `conditionPct`, `dueDay` and `failed` (`protocol.ts:2308-2317`), rendered in the Water & Energy watch (`water-desk.tsx:2033-2121`).
- **Partly fixed** - drainage status: the Water & Energy desk now renders a per-field drainage table with pore space, ponded depth, tile and condition, effective mm/day, retention with basis, outlet blocked/control and trafficability (`water-desk.tsx:1772-1908`), plus drainage records and assets (`:1911-1977`). Still no upstream/downstream field list for a blocked culvert.
- **Remains** - gate and perimeter condition: Gate access card with condition, due, overdue, lock and access rows (`security-desk.tsx:592-745`); `InfrastructureGateView` (`protocol.ts:2214-2247`).
- **Remains** - worker safety card: no rollover, PPE or loader qualification card; fatigue appears only in the workforce/people surfaces (`workforce-panel.tsx:104-146`, `people-desk.tsx:342-343`).
- **Remains** - fuel and service: fuel card and machine tank list (`equipment-desk.tsx:814-1035`), service marker (`:1610-1644`).
- **Remains** - repair the loader: repair quote, parts and downtime in the dossier (`equipment-desk.tsx:761-777`, `:1565-1608` area).
- **Remains** - storm damage and flood protection: structure storm/flood chips (`storage-desk.tsx:720-748`) and `protect-flood-assets` (`action-catalog.ts:1560-1565`).
- **Remains** - deal block and receipt: shared deal section (`action-dialog.tsx:694-730`) and receipt (`:883-981`); no construct-specific lines.

Newly found this pass:

- **Newly found** - the asset watch now names the spread: each row shows `affects` chips ("Field access"), paused work-order ids and a repair button that prefills the asset id (`water-desk.tsx:1989-2031`, `:2083-2116`). The old "drainage failure is invisible" finding is no longer accurate on that point.
- **Newly found** - a failed drainage asset and its repair now sit in the same card, but the repair opens the generic tool form; `assetId` is not a known entity family (`action-fields.ts:88-130`), so the field is free text that happens to be prefilled.
- **Newly found** - `configure_machine` now stamps the attachment's rated load into the pairing check (`machinery-configure.ts:345-379`), so the rating is validated engine-side even though no screen ever shows it.
- **Newly found** - the harvest/scope gate `harvestImplementCoversCrop` is shared by activation and dispatch (`machine-capability.ts:89-102`, `:966-970`, `registry-work-order-activation.ts:1363-1441`); scope refusals are real, they are just not previewed in the loader or harvest forms.

## What the prompt asks for

- Loader tile: `skid_loader`, bucket, blade and forks with condition, hours, service, fuel reserve and the configured attachment.
- The limits named: 5 L/h, 70 L tank, 1.8 m bucket, 2.1 m blade, 1.2 m forks, the rated load and which construct tasks each attachment suits.
- First effects: a wrong-attachment refusal, an overload wear uplift, a tip hazard, a ditch that does not drain, a compacted field strip.
- Compounding: wear, fuel draw, breakdown hazard, defects on built assets, crop compaction, repair debt and liability.
- The spread: a blocked culvert flooding neighbours, a bad lane blocking the harvest entrance, a fence gap letting livestock escape, a storm damaging a fresh ditch.
- At the year boundary: loader and attachment wear, asset condition and failure flags, crop damage, defect liabilities.
- First warnings (cause, ids, deadline, action) and recovery: reconfigure, refuel and service, repair with parts, rework the construct, inspect and repair the asset, drain and clean up.
- Attachment, task and target asset pickers; task list filtered to what the mounted implement can do; load bounded against rated load; fuel clamped to 70 L.
- A construct planner (grade lane, cut ditch, set culvert, build fence) with target asset, expected condition gain, defect risk, fuel and hours.
- An overload and tip card; an infrastructure status card; a drainage status card; a worker safety card.
- A deal block before Confirm and an in-dialog receipt with "Do another".
- Accessibility: keyboard path, icon-plus-text, load t / fuel L / condition %, reduced motion, tooltips, 360 px fit, overload and defect readable without the tip band.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Loader bay with attachment rack | yes | yes | partial | Loader header, mounted stamp, three slots, Mount prefill (`equipment-desk.tsx:2043-2177`) |
| Attachment suitability and task filter | no | no | no | Slots show Available/Mounted only (`equipment-desk.tsx:2119-2126`); catalog fields unprojected (`equipment.json:431-519`; `protocol.ts:3370-3389`) |
| Overload and tip card | no | no | no | No load input in the bay; hazard function uncalled (`application-constraints.ts:2080`) |
| Construct planner with asset and condition gain | no | partial | no | Engine construct (`registry-work-orders.ts:840-905`); generic `start_work_order` form only (`scheduler.ts:342-383`) |
| Infrastructure asset condition, due day and failed flag | yes | yes | partial | `InfrastructureDeskView.assets` (`protocol.ts:2308-2317`); watch rows (`water-desk.tsx:2033-2121`) |
| Drainage status | partial | partial | no | Per-field drainage table (`water-desk.tsx:1772-1908`); drainage records/assets (`:1911-1977`); no downstream field list |
| Gate and perimeter condition | yes | yes | partial | Gate access card (`security-desk.tsx:592-745`); `InfrastructureGateView` (`protocol.ts:2214-2247`) |
| Worker safety card | no | no | no | Only workforce fatigue (`workforce-panel.tsx:104-146`) |
| Fuel and service | yes | yes | partial | Fuel card and tanks (`equipment-desk.tsx:814-1035`); service marker (`:1610-1644`) |
| Repair the loader | yes | yes | partial | Repair quote, parts and downtime (`equipment-desk.tsx:761-777`) |
| Storm damage and flood protection | yes | yes | partial | Storm/flood chips (`storage-desk.tsx:720-748`); `protect-flood-assets` (`action-catalog.ts:1560-1565`) |
| Deal block and receipt | partial | partial | partial | Shared deal (`action-dialog.tsx:694-730`) and receipt (`:883-981`) |

## Gaps

- No construct action is curated: `action-catalog.ts` has no construct entry, so the player uses the All tools form, where `operation` and `assetId` are not pickers (`action-fields.ts:88-130`).
- The loader bay knows the mounted attachment but not what it can do: no "works for: grade, dig, lift" line, no disabled reason, no one-click alternative.
- There is no load input, rated-load bar, tip band or slope readout anywhere in the bay, even though the catalog rating and the wear/hazard math exist (`equipment.json:431-519`, `machinery.ts:265-294`).
- Construct condition gain is a fixed engine constant and a caller number is explicitly ignored (`registry-work-orders.ts:845-848`, `:867`, `:891`); the dashboard never says so.
- Defects are invisible: `INSPECTION_DEFECT` copy exists (`language.ts:203`) and the asset row has a `failed` flag (`protocol.ts:2313`), but nothing draws a suspected defect after construction or offers inspect-then-repair in the loader flow.
- Drainage is now a strong card, but it lives on the Water & Energy desk, not beside the loader; a blocked culvert does not name the neighbour fields it floods.
- No worker safety card: no rollover, PPE or qualification gate for the loader in any desk.
- The attachment switch cost is only promised in prose (`equipment-desk.tsx:2098-2103`); the bay shows no hours or travel.
- A construct receipt is generic: settled condition, defect, field access and fuel/hours are not itemised (`action-dialog.tsx:905-933`).

## Proposed UX

- **Loader card** on the Equipment desk: condition, hours, service, fuel versus reserve, mounted attachment and rated load in one header line, not four open panels.
- **Attachment rack**: four cards (loader, bucket, blade, forks), each with condition and a short "works for: grade, dig, lift" line; an unsuitable pairing is disabled with the reason in text ("forks - not for digging") and a one-click "use the bucket instead" that keeps the task and asset selected.
- **Construct planner** opened from the card, three steps: Job -> Asset -> Review.
  1. Job list filtered to the mounted attachment: grade lane, cut ditch, set culvert, build fence, with a one-line purpose.
  2. Asset picker with condition, due day, defect flag and the field access it gates; a blocked asset is highlighted with "blocks harvest entrance".
  3. Review: expected condition gain (labelled as the engine's fixed gain), defect risk, load versus rated load, tip hazard with the slope, fuel and hours, round cost and cash before -> after.
- **Overload card**: a horizontal load bar against rated load with the over-limit tonnes in words ("over rated load by 0.4 t"), the wear uplift, and a tip band whose tilt is redundant with the words.
- **Drainage card** on the same desk (move or link the existing table): ditch and culvert rows with blocked flag, upstream and downstream fields at risk and a Clear action; a blocked culvert names the neighbour fields it floods.
- **Worker safety card**: qualification, fatigue and PPE chip, with the construct order disabled and the reason in words when the operator is unqualified.
- **Receipt** after construct: settled asset condition, defect if any, field access before -> after, fuel and hours, and "Do another".
- **Primary flow**: notice a drainage alert or a field-access block -> open the loader card -> pick attachment and task -> pick the asset -> see load, tip and gain -> Confirm -> read the receipt -> inspect if a defect is suspected.
- **Progressive disclosure**: the loader card shows the rack; the planner is one drawer; the asset history opens from the asset row.

## Data and server needs

- Project `ratedLoadT`, `suitableConstructTasks` and the per-attachment width into `DealerMachineView` or a new `LoaderAttachmentView` (`protocol.ts:3370-3389`; catalog `equipment.json:431-519`).
- Add a construct action to `action-catalog.ts` with asset and structure pickers plus `attachmentId`, so the form never asks for a raw id.
- Surface the engine's construct verdict (fixed condition gain, required attachment, misuse uplift) as a preview; today only the final order carries it (`registry-work-orders.ts:840-905`, `application-constraints.ts:1972-2028`).
- Expose the asset's `failed` flag and defect state on the construct receipt (`protocol.ts:2308-2317`).
- Give the drainage table the downstream field list, or reuse the watch's `affects` values (`water-desk.tsx:2083-2093`).
- Add a worker-safety readout (qualification, fatigue, PPE) for loader operators, or state "not published".
- Publish the attachment-switch hours and travel from the configure preview instead of promising it in prose (`equipment-desk.tsx:2098-2103`).

## Accessibility

- Keyboard path: loader card -> attachment -> task -> asset -> confirm -> receipt; Escape returns focus to the loader card.
- Attachment, overload, defect and drainage are icon plus text with numbers ("over rated load by 0.4 t", "suspected defect").
- Load in t, fuel in L, condition in %, distance in m and money with tabular figures.
- Reduced motion: the loader does not animate across the map; asset cards update in place (`juice.ts:14-22`).
- Tooltips for rated load, tip hazard, defect, culvert and drainage from `glossary.ts:496-517` (not re-verified this pass).
- The construct planner and attachment rack fit 360 px with no horizontal overflow; attachment cards and Confirm are 44 px targets.
- Overload, defect and drainage states read without the tip band's tilt.
- The previous axe finding (3 color-contrast violations at 360 px) is not statically verifiable and was not re-run this pass; it should be re-checked when the construct dialog exists.

## Player mental model and learnability

- **Prerequisites:** a loader does different jobs with different attachments; built assets can be defective; drainage protects fields downstream.
- **Likely misconception:** "any attachment can do any job." The rack must show suitable tasks and refuse the rest before dispatch.
- **First success:** grading a lane that was blocking field access and seeing the field become reachable.
- **Teaching order:** attachment and task -> load and tip -> fuel and service -> construct defect -> inspection and repair -> drainage and spread -> storm protection.
- **Safe practice:** practice mode; construct is previewed; an inspection is free; a repair is quoted.

## Usability risks

- **An attachment is used for the wrong job** - prevention: unsuitable tasks are greyed with the reason and the attachment gate refuses; recovery: switch and re-run.
- **An overloaded job is completed as if fine** - prevention: the overload card shows wear uplift and tip hazard before commit; recovery: split the job.
- **A defect is invisible until a storm** - prevention: the asset card shows a suspected defect right after construction and an inspection action; recovery: inspect and repair before the weather event.
- **A flooded neighbour is a surprise** - prevention: the drainage card shows upstream and downstream fields; recovery: the liability is posted with the asset that caused it.
- **An unsuitable attachment is greyed with no reason a player can act on** - prevention: the disabled card carries the reason in text and a one-click alternative; recovery: the switch keeps the task and asset selected.
- **The condition-gain estimate is read as the settled gain** - prevention: the estimate is labelled until the construct settles; recovery: the receipt shows the settled condition and any defect, with the difference explained.
- **A construct order is placed against a typo'd asset id** - prevention: the asset picker, not free text; recovery: the refusal names the unknown id and keeps the task selected.

## Emotional experience and pacing

- **Before:** the can-do mood of a loader and a list of jobs.
- **During:** tactile satisfaction in a clean grade; a jolt of caution on a slope or an overload.
- **After:** pride in a working ditch and lane, or a sober look at a defect.
- **Peak and ending:** the peak is the field opening up after a blocked lane is fixed; the ending is the infrastructure record at year end. Remove carelessness without removing fun: the load and defect warnings feel like part of the craft.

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
- [ ] No raw attachment id, task code or JSON appears on a player surface; the attachment and task are named in words.
- [ ] Load, fuel and hours are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The construct dialog shows the deal (condition gain, load versus rating, tip hazard, fuel, cash before -> after) before Confirm and ends in a receipt with "Do another".
- [ ] The construct dialog is 360 px overflow-free and axe serious/critical clean, and overload and defect read without the tip band's tilt.
- [ ] The attachment rack shows each attachment's suitable tasks and rated load from the catalog, not a hard-coded copy.

## Core dependencies (out of scope)

- Attachment compatibility, overload wear, tip hazard, construct condition gain, storm damage and drainage effects are engine models; the UI displays them (`registry-work-orders.ts:840-905`, `application-constraints.ts:1958-2080`).
- Asset condition, field gates, worker safety and settlement are engine/catalog truth (`protocol.ts:2281-2349`, `equipment.json:412-530`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
