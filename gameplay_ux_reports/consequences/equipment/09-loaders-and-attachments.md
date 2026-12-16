# Loaders and attachments - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/09-loaders-and-attachments.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the loader bay is a real attachment rack with a Mount action, and the Water & Energy desk already carries drainage assets and an asset-watch list, but there is no construct job planner, no rated-load or tip card, no attachment suitability text and no defect-to-storm story in the loader flow.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/09-loaders-and-attachments.e2e.ts` · 10 expected · 3 unexpected · 0 flaky · 178 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| An unsuitable attachment is refused before dispatch with the task and the reason | gap holds | gap: the opening fleet has no loader, and even with one the slot card shows only Available/Mounted - suitableConstructTasks and ratedLoadT are never projected, so no task can be refused with its reason (report; F2: construct work orders carry no subTask, so the suitability gate never runs on real work) [assertion: Error: expect(locator).toBeVisible() failed] |
| Load versus rated load and tip hazard are shown before a construct order | gap holds | gap: no load input, rated-load bar, tip band or slope readout exists anywhere in the bay, and no construct action is curated to carry them (report; F1: wearUpliftPct, tipHazardPct and injuryRiskPct are echoed but loaderHazardFires has no caller and applyMachineWear never receives loadT/ratedLoadT) [assertion: Error: expect(locator).toBeVisible() failed] |
| A construct defect is visible on the asset and can be inspected and repaired | gap holds | gap: defects are invisible - the asset rows show condition, due and service state, but nothing draws a suspected construct defect on the asset or offers an inspect-then-repair path (report; F5: construction applies a flat gain with no seeded defect roll) [assertion: Error: expect(locator).toBeVisible() failed] |
| Drainage failure reaches field access and neighbour liability through the asset's state | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-09--e3a46--through-the-asset-s-state-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-09--e3a46--through-the-asset-s-state-/error-context.md) |
| Storm damage posts once per event and the protection comparison is shown | gap holds | gap: storm damage and flood protection are readouts on a structure - no card compares forecast exposure with sandbag cost before an event, and no receipt proves one posting per event (report; verification passes storm/flood damage reaching condition once per event stamp) [assertion: Error: expect(locator).toBeVisible() failed] |
| Fuel, repair, labour and violations reconcile once in the ledger | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-09--f0d5b-concile-once-in-the-ledger-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-09--f0d5b-concile-once-in-the-ledger-/error-context.md) |
| No raw attachment id, task code or JSON appears on a player surface; the attachment and… | gap holds | gap: the machine rows lead with raw mono ids and there is no attachment or task surface at all to name in words [assertion: Error: expect(locator).toBeVisible() failed] |
| Load, fuel and hours are bounded, unit-labelled and defaulted; an unpublished value… | gap holds | gap: no load, fuel or hours input exists for loader work, so no bounds, units or defaults are applied (report; F1: the booked load is a caller argument, and F4: purchased attachments get a phantom 70 L loader tank) [assertion: Error: expect(locator).toBeVisible() failed] |
| The construct dialog shows the deal (condition gain, load versus rating, tip hazard,… | gap holds | gap: there is no construct dialog - no condition-gain, load-versus-rating, tip-hazard, fuel or cash-before block and no receipt with "Do another" (report; F7: the infrastructure gain needs a second tool call after the paid work order) [assertion: Error: expect(locator).toBeVisible() failed] |
| The construct dialog is 360 px overflow-free and axe serious/critical clean, and… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-09--5d55a-ithout-the-tip-band-s-tilt-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-09--5d55a-ithout-the-tip-band-s-tilt-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Drainage failure reaches field access and neighbour liability through the asset's state` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) resolved to 2 elements:.
- **New truth** - `Fuel, repair, labour and violations reconcile once in the ledger` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements:.
- **New truth** - `The construct dialog is 360 px overflow-free and axe serious/critical clean, and…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- Axe reports `color-contrast` violations on the construct dialog at 360 px.
- `getByText('Drainage', { exact: true })` is a strict-mode violation: 2 elements match - the `Drainage` term in the `Field conditions` region and the `Drainage` card title.
- `getByText('Year boundary')` is a strict-mode violation: 2 elements match - the `Year boundary` heading and the `No carryover is reported yet; it appears after the first crop-year boundary.` paragraph.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Loader tile: `skid_loader`, bucket, blade and forks with condition, hours, service, fuel reserve and the configured attachment.
- The limits named: 5 L/h, 70 L tank, 1.8 m bucket, 2.1 m blade, 1.2 m forks, the rated load and which construct tasks each attachment suits.
- First effects: a wrong-attachment refusal, an overload wear uplift, a tip hazard, a ditch that does not drain, a compacted field strip.
- Compounding: wear, fuel draw, breakdown hazard, defects on built assets, crop compaction, repair debt and liability.
- The spread: a blocked culvert flooding neighbours, a bad lane blocking the harvest entrance, a fence gap letting livestock escape, a storm damaging a fresh ditch.
- At the year boundary: loader and attachment wear, asset condition and failure flags, crop damage, defect liabilities.
- First warnings: wrong attachment, low fuel, overload, construct defect, storm damage, drainage alert - cause, ids, deadline, action.
- Recovery: reconfigure, refuel and service, repair with parts, rework the construct, inspect and repair the asset, drain and clean up.
- Attachment, task and target asset pickers; task list filtered to what the mounted implement can do; load bounded against rated load; fuel clamped to 70 L.
- A construct planner: task (grade lane, cut ditch, set culvert, build fence), target asset, expected condition gain, defect risk, fuel and hours.
- An overload and tip card; an infrastructure status card; a drainage status card; a worker safety card.
- A deal block before Confirm and an in-dialog receipt with "Do another".
- Accessibility: keyboard path, icon-plus-text, load t / fuel L / condition %, reduced motion, tooltips, 360 px fit, overload and defect readable without the tip band.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Loader bay with attachment rack | yes | yes | partial | Loader bay with mounted attachment, condition, fuel and three slots (`equipment-desk.tsx:1858-2002`); Mount uses the configure action (`:1968-1990`) |
| Attachment suitability and task filter | no | no | no | The slot card shows only Available/Mounted (`equipment-desk.tsx:1939-1946`); catalog `suitableConstructTasks` and `ratedLoadT` (`equipment.json:412-530`) are not projected (`protocol.ts:2895-2914`) |
| Overload and tip card | no | no | no | No rated-load readout in the bay; the construct work order ignores a caller condition gain (`registry-work-orders.ts:390-480`) |
| Construct planner with asset and condition gain | no | partial | no | Engine `construct` operation (`registry-work-orders.ts:390-480`); no curated action in `action-catalog.ts`, so only the full tool form reaches it |
| Infrastructure asset condition, due day and failed flag | yes | yes | partial | `InfrastructureDeskView.assets` (`protocol.ts:2164-2174`); asset watch rendered on the Water & Energy desk (`water-desk.tsx:2028-2060`) |
| Drainage status | partial | partial | no | Drainage assets filtered on the water desk (`water-desk.tsx:464-478`); field water board (`field-desk.tsx:1192-1270`); ditch and culvert glossary (`glossary.ts:496-517`) |
| Gate and perimeter condition | yes | yes | partial | Security desk gate rows with condition, due day, overdue and failed (`security-desk.tsx:589-660`); `InfrastructureGateView` (`protocol.ts:2114-2138`) |
| Worker safety card | no | no | no | No rollover, PPE or qualification card for the loader; parlour qualification is the only crew gate read by a desk (`crew-plan.ts:973-1049`) |
| Fuel and service | yes | yes | partial | Fuel card and machine tank list (`equipment-desk.tsx:814-1035`); machine dossier service (`:1423-1465`) |
| Repair the loader | yes | yes | partial | Repair quote, parts and resume in the dossier (`equipment-desk.tsx:1565-1598`) |
| Storm damage and flood protection | yes | yes | partial | Structure storm and flood chips (`storage-desk.tsx:723-748`); `protect-flood-assets` action (`action-catalog.ts:1538-1546`) |
| Deal block and receipt | partial | partial | partial | Shared deal section (`action-dialog.tsx:694-730`) and receipt (`:883-981`); no construct-specific lines |

## Gaps

- No construct action is curated: `action-catalog.ts` has no construct entry, so the only path is the All tools form, which asks for a raw structure or asset id (`registry-work-orders.ts:390-480`).
- The loader bay knows the mounted attachment but not what it can do: `suitableConstructTasks` and `ratedLoadT` sit in the catalog (`equipment.json:412-530`) and never reach `DealerMachineView` (`protocol.ts:2895-2914`), so the rack cannot grey an unsuitable task with a reason.
- There is no load input, no rated-load bar, no tip band and no slope readout anywhere in the bay.
- Construct condition gain is a fixed engine constant and a caller number is ignored (`registry-work-orders.ts:390-480`); the dashboard never says so, so a player cannot tell why the gain is always the same.
- Defects are invisible: `INSPECTION_DEFECT` copy exists (`language.ts:198`) and the asset row has a `failed` flag (`protocol.ts:2164-2174`), but nothing draws a suspected defect right after construction or offers an inspect action in the loader flow.
- Drainage lives on the Water & Energy desk, not beside the loader that clears it; there is no card naming the upstream fields at risk.
- No worker safety card: there is no rollover, PPE or qualification gate for the loader in any desk.
- The attachment switch cost is only promised in prose ("The configure action quotes the switch hours and travel before it confirms", `equipment-desk.tsx:1913-1918`); the bay itself shows no hours or travel.
- A construct receipt is generic: settled condition, defect, field access and fuel/hours are not itemised (`action-dialog.tsx:905-933`).

## Proposed UX

- **Loader card** on the Equipment desk: condition, hours, service, fuel versus reserve, mounted attachment and rated load. One line per attachment, not four open panels.
- **Attachment rack** with four cards (loader, bucket, blade, forks), each showing condition and a short "works for: grade, dig, lift" line; an unsuitable pairing is disabled with the reason in text ("forks - not for digging") and a one-click "use the bucket instead" that keeps the task and asset selected.
- **Construct planner** opened from the card, three steps: Job -> Asset -> Review.
  1. Job list filtered to the mounted attachment: grade lane, cut ditch, set culvert, build fence, with the icons and a one-line purpose.
  2. Asset picker with condition, due day, defect flag, and the field access it gates; a blocked asset is highlighted with "blocks harvest entrance".
  3. Review: expected condition gain (labelled as the engine's fixed gain), defect risk, load versus rated load, tip hazard band with the slope, fuel and hours, round cost and cash before -> after.
- **Overload card**: a horizontal load bar against rated load with the over-limit tonnes in words ("over rated load by 0.4 t"), the wear uplift, and a tip band whose tilt is redundant with the words.
- **Drainage card** on the same desk: ditch and culvert rows with blocked flag, upstream fields at risk and a Clear action; a blocked culvert names the neighbour fields it floods.
- **Worker safety card**: qualification, fatigue and PPE chip, with the construct order disabled and the reason in words when the operator is unqualified.
- **Receipt** after construct: settled asset condition, defect if any, field access before -> after, fuel and hours, and "Do another".
- **Primary flow**: notice a drainage alert or a field-access block -> open the loader card -> pick the attachment and task -> pick the asset -> see load, tip and gain -> Confirm -> read the receipt -> inspect if a defect is suspected.
- **Progressive disclosure**: the loader card shows the rack; the planner is one drawer; the asset history opens from the asset row.

## Data and server needs

- Project `ratedLoadT`, `suitableConstructTasks` and the per-attachment width into `DealerMachineView` or a new `LoaderAttachmentView` (`protocol.ts:2895-2914`; catalog `equipment.json:412-530`).
- Add a construct action to `action-catalog.ts` with `assetId` / `structureId` pickers and `attachmentId`, so the form never asks for a raw id.
- Surface the engine's construct verdict (fixed condition gain, required attachment, defect roll) as a preview; today only the final order carries it (`registry-work-orders.ts:390-480`).
- Expose the asset's `failed` flag and defect state on the construct receipt (`protocol.ts:2164-2174`).
- Add the drainage network (ditch, culvert, upstream/downstream fields) as a typed slice, or reuse the water desk's filtered assets (`water-desk.tsx:464-478`) in the loader card.
- Add a worker-safety readout (qualification, fatigue, PPE) for loader operators, or state "not published".
- Publish the attachment-switch hours and travel from the configure preview instead of promising it in prose (`equipment-desk.tsx:1913-1918`).

## Accessibility

- Keyboard path: loader card -> attachment -> task -> asset -> confirm -> receipt; Escape returns focus to the loader card.
- Attachment, overload, defect and drainage are icon plus text with numbers ("over rated load by 0.4 t", "suspected defect").
- Load in t, fuel in L, condition in %, distance in m and money with tabular figures.
- Reduced motion: the loader does not animate across the map; asset cards update in place (`juice.ts:14-22`).
- Tooltips for rated load, tip hazard, defect, culvert and drainage from `glossary.ts:496-517`.
- The construct planner and attachment rack fit 360 px with no horizontal overflow; attachment cards and Confirm are 44 px targets.
- Overload, defect and drainage states read without the tip band's tilt.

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

## Core dependencies (out of scope)

- Attachment compatibility, overload wear, tip hazard, construct condition gain, storm damage and drainage effects are engine models; the UI displays them (`registry-work-orders.ts:390-480`).
- Asset condition, field gates, worker safety and settlement are engine/catalog truth (`protocol.ts:2140-2210`, `equipment.json:412-530`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
