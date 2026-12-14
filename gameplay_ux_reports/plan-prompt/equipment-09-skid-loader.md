# Skid loader - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-09-skid-loader.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - loader, attachment records, structure condition readouts and the infrastructure repair tools all exist, but no screen joins them into a construct job with an attachment requirement, a structure-repair preview or a spoilage consequence, so the handyman loop has no shape.

## What the prompt asks for

- Acquire and run a loader for `construct` work that restores structures.
- Make attachment configuration real: bucket, blade and forks are states, not labels.
- Show the value: structure condition and resale restored, spoilage avoided.
- Distinguish repairing the loader from repairing a structure.
- Keep wear, fuel, service and resale visible on a modest machine.
- Guided Farm: a Structures card with condition bars and a Repair suggestion, plus a Loader card in Holdings.
- Manual: construct work orders, attachment configuration, structure repair dialog, refuel, repair, auction.
- AI cockpit: attachment changes, construct jobs, structure condition before/after and the spoilage consequence.
- Core loop: notice an amber structure and spoilage risk, choose attachment and construct order, confirm hours/fuel/wear/expected condition, see condition rise and spoilage fall, then continue or park and service.
- Failure handling: wrong attachment blocked with a one-click switch, missing materials with a purchase link, grounded site with a wait forecast, loader breakdown with a contractor fallback, storm damage over the cap explained, and a rejected job rolling back.
- Accessibility: condition bars with numbers, spoilage risk as text+icon, keyboard path, explicit attachment names, static bars under reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Loader available and listed | partial | partial | partial | Generic machinery list and dossier (`equipment-desk.tsx:641-692,758-1264`); catalog entry (`equipment.json:412-440`) |
| Shop card: $30,000 / $15,750 / $675, available now | no | no | no | Generic Equipment shop button (`shop-dialog.tsx:124-133`) |
| Loader card: 70 L tank, 5 L/h, attachment chip | no | partial | no | Raw fields in dossier (`equipment-desk.tsx:728-752`); `attachmentId` in `MachineView` (`protocol.ts:1034`) |
| Structure list with condition, resale, spoilage | no | partial | no | Structure cards with condition and risk badges in Storage (`storage-desk.tsx:319-361`); no spoilage multiplier or Repair button |
| Attachment configuration as a state | no | partial | no | `configure_machine` attaches an implement/header (`machinery-configure.ts:37-45`); attachment records appear in the fleet and parts table (`equipment-desk.tsx:668-684,1076-1143`) |
| Wrong attachment blocked with "Switch to forks" | no | no | no | Engine validates capability; no UI refusal with the switch inside it |
| Construct job preview: hours, fuel, wear, materials, condition gain | no | no | no | `start_work_order` is a generic form; no preview component |
| Repair structure dialog with damage breakdown and storm cap | no | no | no | `repair_infrastructure_asset` exists (`infrastructure.ts:274-343`); no dialog reads it |
| Spoilage consequence in plain words | partial | partial | no | Forage-lot heating/combustion badges (`equipment-desk.tsx:1488-1524`); wet-holding/holding windows (`storage-desk.tsx:376-447`); engine step is 0.25 per failed bin, capped at 2x (`infrastructure-assets.ts:1184-1227`) |
| Repair loader vs repair structure clearly distinct | partial | partial | no | `repair_machine` (`action-catalog.ts:520-525`) vs `repair_infrastructure_asset` (`infrastructure.ts:274-343`); no shared screen with distinct verbs |
| Grounded site reason and wait forecast | partial | no | no | Field trafficability warnings only when a field is linked (`equipment-desk.tsx:866-899`; `machine-dossier.ts:1171-1183`) |
| Loader breakdown with structures waiting | partial | partial | no | Down badge per machine (`equipment-desk.tsx:233-274`); no waiting-structure context |
| Auction net and NAV preview | no | partial | no | Dependents only (`equipment-desk.tsx:1281-1322`; `machine-dossier.ts:639-696`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- There is no Structures card with a Repair suggestion. Structure condition and risk badges live inside Storage (`storage-desk.tsx:319-361`), while the repair capability is a separate tool (`infrastructure.ts:274-343`) that no screen presents as a suggestion.
- Attachment state is data, not interaction: `attachmentId` is projected (`protocol.ts:1034`), attachment records are listed (`equipment-desk.tsx:1076-1143`), and `configure_machine` can switch them (`machinery-configure.ts:37-45`), but there is no attachment chip with a 0.5 h switch cost and no "Switch to forks" refusal.
- No construct job preview: hours, fuel, wear, materials and expected condition gain are not shown before a work order is started; `start_work_order` is a generic form.
- No structure repair dialog: the damage breakdown, storm-damage cap, materials, labour, loader hours and resulting condition/resale have no surface, even though `repair_infrastructure_asset` returns a condition and cost (`infrastructure.ts:274-343`).
- Spoilage is shown as scattered risk badges (`storage-desk.tsx:349-357`; `equipment-desk.tsx:1508-1516`) and never as the plain sentence "each failed structure adds 0.25 spoilage, up to 2x" that the engine implements (`infrastructure-assets.ts:1192-1227`).
- Loader repair and structure repair read as the same kind of action because both appear as generic tool buttons; the prompt's "Repair loader" vs "Repair structure" distinction is not in the copy or icons.
- Grounded-site handling exists only for fields (`machine-dossier.ts:1171-1183`), not for structure sites.
- A loader breakdown has no waiting-structure view: no list of jobs blocked, no contractor fallback line, no repair/parts status beyond the generic dossier.

## Proposed UX

- **Structures card** (Equipment desk and a Field/Storage cross-link): one row per bin, shed and silo with a condition bar and number, resale value, spoilage multiplier, stored-grain exposure and a `Repair` button. A summary reads "2 structures under 60% - each failed structure adds 0.25 spoilage (now 1.25x, cap 2x)" with an amber grain icon.
- **Loader card** in Holdings: condition ring, hours, 70 L tank with fuel gauge, 5 L/h, service countdown, attachment chip (`Forks`), bound construct jobs and resale value.
- **Attachment control** on the loader card: bucket/blade/forks segmented buttons with the job each suits, a `0.5 h switch` time note and the current binding state.
- **Construct job preview**: required attachment (with the one-click `Switch to forks (0.5 h)` inside a mismatch refusal), materials with quantity and purchase link, hours, fuel, wear, and expected condition gain. A grounded site shows the reason and the next workable forecast.
- **Structure repair dialog**: a damage breakdown (storm damage over the cap is a separate explained row), materials, labour, loader hours, resulting condition and resale. The verb is `Repair structure`; a link to `Repair loader` (and back) keeps the two dialogs distinct.
- **Post-job result strip**: condition before -> after, resale before -> after, spoilage before -> after, hours/fuel/wear booked.
- **Loader breakdown state**: a banner that names the blocked structures and offers `Repair loader`, `Book contractor` or `Wait`.
- **Primary flow:** amber structure -> Structures card -> Repair -> job preview (attachment/materials) -> confirm -> result strip -> next structure or park and service.

## Data and server needs

- Extend `EquipmentDeskView` (`protocol.ts:994-997`) with a `structures` slice: id, kind, condition, resale, failed, spoilage contribution and stored-grain exposure, sourced from infrastructure assets and projected like `get_structure_status`/`get_bin_safety_status` (`infrastructure.ts:448-520`).
- Extend `MachineView` (`protocol.ts:1018-1053`) with attachment options, current attachment, switch hours and the construct capabilities each attachment supports.
- Add a typed `ConstructJobView`: required attachment, materials on hand versus needed, hours, fuel, wear, expected condition gain and site grounding forecast, fed by the `start_work_order` dry run.
- Add a `StructureRepairView`: damage breakdown, storm cap amount, materials, labour, loader hours, condition/resale after, from `repair_infrastructure_asset` (`infrastructure.ts:274-343`).
- Project the spoilage factor or its inputs (`failedStorageSpoilageFactor`, `infrastructure-assets.ts:1192-1227`) so the UI never re-derives 0.25 per bin in the client.
- Add named preview details for `configure_machine`, `start_work_order`, `repair_infrastructure_asset` and `refuel`; keep seed redaction in `observation.ts`.
- No new route: the session context and existing operations tools carry the data (`sessions.ts:40-178`).

## Accessibility

- Condition bars always carry the number ("Condition 42%"), and spoilage risk pairs icon and text.
- Attachment names are explicit words in the control, not icon-only; the selected state is `aria-pressed`.
- Keyboard path: Structures card -> structure row -> repair preview -> materials -> confirm; the loader card and attachment switch are reachable in the same tab order.
- Reduced motion keeps bars static and updates numbers only.
- Units are explicit (h, L, L/h, %, $); tabular numbers and AA contrast.

## Player mental model and learnability

- **Prerequisites:** the student knows structures (bin, shed, silo) have condition and that poor condition risks stored grain.
- **Likely misconception:** repairing the loader fixes the building. The two dialogs must look clearly different: the loader spends machine hours and fuel; the structure spends materials and restores condition and resale.
- **First success:** switch to forks, repair one amber bin, and watch its condition bar and spoilage multiplier improve.
- **Teaching order:** structure condition and spoilage risk -> attachment for the job -> construct preview -> structure repair vs loader repair -> maintenance planning.
- **Safe practice:** a rejected job rolls back without restoring condition for free, and switching to the right attachment is one click.

## Usability risks

- **Confusing loader repair with structure repair** - prevention: separate cards, icons and verbs ("Repair loader" vs "Repair structure"), each naming its cost; recovery: each dialog links to the other.
- **Running a construct job with the wrong attachment** - prevention: the mismatch is blocked with "Switch to forks"; recovery: the one-click switch sits inside the refusal.
- **Ignoring the spoilage multiplier on a failing bin** - prevention: the structure list shows condition, resale and spoilage together in plain words; recovery: the bin row prioritizes Repair.
- **Expecting storm-damage repair to restore everything** - prevention: the damage breakdown shows the storm cap; recovery: the dialog explains what can and cannot be restored.

## Emotional experience and pacing

- **Before:** quiet concern as a condition bar turns amber.
- **During:** hands-on satisfaction from matching attachment to job.
- **After:** relief that grain risk fell and the farm is a little more solid.
- **Peak and ending:** the condition bar rising on a repaired bin is the peak; the spoilage-risk drop is the ending. Remove the panic of an unexplained grain loss.

## Juice and feedback moments

- **Structure repaired** (level 2): the condition bar rises and the spoilage multiplier ticks down; reduced motion: final values; sound: wrench clank, opt-in.
- **Attachment switch** (level 1): the attachment chip swaps with the 0.5 h cost shown; reduced motion: chip updates; sound: none.
- **Spoilage warning** (level 1): an amber grain icon on the structure card; reduced motion: static icon; sound: none.
- **Auction preview** (level 1): hammer, commission, transport and net settle in order; reduced motion: same; sound: none.

## Open questions

- Is a 0.25 spoilage penalty per failed structure legible as a real cost, or does it need a dollar example on the card?
- Which attachment gets used first most often, and can the game default to it safely?
- Does the player understand that structure resale recovers after repair, or does it need a before/after number?

## Acceptance criteria

- [ ] A student can repair a structure with the loader without reading JSON.
- [ ] Attachment state is required and visible.
- [ ] Structure condition, resale and spoilage consequences update visibly after repair.
- [ ] Repairing the loader and repairing a structure are clearly different actions.
- [ ] Grounded or under-resourced jobs are blocked with a next step.
- [ ] Auction preview shows net cash and NAV.
- [ ] Loader and structure state persist across save and year boundary.

## Core dependencies (out of scope)

- Structure condition, storm-damage cap, spoilage contributions and resale are server-side (`infrastructure-assets.ts:1184-1227`).
- Construct work-order binding and attachment effects are engine mechanics (`machinery-configure.ts:37-45`).
- Auction settlement and lien rules are core.
- The loader's zero-day lead and used condition are catalog facts (`equipment.json:412-440`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - loader bay
- **Still open** (this report's own Gaps):
  - There is no Structures card with a Repair suggestion. Structure condition and risk badges live inside Storage (`storage-desk.tsx:319-361`), while the repair capability is a separate tool (`infrastructure.ts:274-343`) that no screen presents as a suggestion. - still open
  - Attachment state is data, not interaction: `attachmentId` is projected (`protocol.ts:1034`), attachment records are listed (`equipment-desk.tsx:1076-1143`), and `configure_machine` can switch them (`machinery-configure.ts:37-45`), but there is no attachment chip with a 0.5 h switch cost and no "Switch to forks" refusal. - still open
  - No construct job preview: hours, fuel, wear, materials and expected condition gain are not shown before a work order is started; `start_work_order` is a generic form. - still open
  - No structure repair dialog: the damage breakdown, storm-damage cap, materials, labour, loader hours and resulting condition/resale have no surface, even though `repair_infrastructure_asset` returns a condition and cost (`infrastructure.ts:274-343`). - _likely addressed - verify_ (wave: "loader bay")
  - Spoilage is shown as scattered risk badges (`storage-desk.tsx:349-357`; `equipment-desk.tsx:1508-1516`) and never as the plain sentence "each failed structure adds 0.25 spoilage, up to 2x" that the engine implements (`infrastructure-assets.ts:1192-1227`). - still open
  - Loader repair and structure repair read as the same kind of action because both appear as generic tool buttons; the prompt's "Repair loader" vs "Repair structure" distinction is not in the copy or icons. - _likely addressed - verify_ (wave: "loader bay")
  - Grounded-site handling exists only for fields (`machine-dossier.ts:1171-1183`), not for structure sites. - still open
  - A loader breakdown has no waiting-structure view: no list of jobs blocked, no contractor fallback line, no repair/parts status beyond the generic dossier. - _likely addressed - verify_ (wave: "loader bay")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
