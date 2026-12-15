# Flower cutting crew - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-23-flower-cutting-crew.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the engine books flower-cut hours and pay, gates the cut on gloves, shift cap and a serviceable cooler, and the People desk and Florist bench show the crew and the bunches afterwards, but the player only meets a generic harvest work order: no cut preview, no crew picker, no per-cut hours or wage estimate, no heat advisory and no pass card.

## What the prompt asks for

- Make the crew a real, visible team: who is qualified, who is fresh, who is gloved, who showed up.
- Show per-cut hours and cost before the cut, and post them once afterwards.
- Give fatigue, overtime, heat and PPE understandable consequences instead of mystery penalties.
- Make hired versus owner labour an honest, comparable decision.
- Recover gracefully from no-shows, shift caps and full coolers.
- Ensure the cut actually completes the field and the bunches reach the cooler.
- Provide a crew panel, a cut preview dialog, a pass card, a cooler card, a cut report and empty states.
- Preview per-cut hours, wage, overtime, PPE status, heat risk, shift cap, cooler space and grade range; settle bunches, grade, pay and fatigue afterwards.
- Recover from no crew, unqualified, no-show, shift cap, missing PPE, dangerous heat, full cooler, short cash, late payroll and fatigue.
- Show fatigue and shift meters as number plus word, PPE as text, and every unit (h, $/h, stems, bunches).
- Give AI mode a trace of crew choice, per-cut hours, wage posting, PPE gate, heat risk and cooler destination.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew panel: specialty, skill, fatigue, hours/cap, PPE, heat, wage, availability | partial | partial | no | Worker cards `people-desk.tsx:290-483`; crew card `workforce-panel.tsx:44-173`; fatigue band `crew-plan.ts:900-904`; day ring `:925-948`; no PPE or heat badge |
| Hire a cutter and assign the flower-cutter specialty | yes | yes | no | Actions `action-catalog.ts:667-679`; specialty options `action-fields.ts:166-172`; hire fields `:633-657`; shortcuts `workforce-panel.tsx:12-25` |
| Cut preview: field, bloom stage, acres, cooler space, crew picker, hours, wage, overtime, owner labour, PPE check, heat advisory, bunch/grade estimate | no | no | no | Only three cut lines on the field card `field-stand-card.tsx:573-594`; the cut is a harvest work order `crop-completion.ts:1370-1400` |
| Bind crew to the cut (qualified multi-select) | no | no | no | `assign_task` is a separate chore wizard `worker-task-wizard.tsx:35-275`; the work-order operator comes from the scheduler `work-orders-desk.tsx:110-149` |
| Per-cut hours and wage, before and after | partial | no | no | Engine posts hours and pay `labor.ts:245-340`; the posting is not projected to the UI; generic task wage only `worker-task-wizard.tsx:62-70,104-139` |
| PPE gate with a visible glove state | partial | no | no | Engine refusal `labor.ts:280-285`; `buy_ppe` catalog `action-catalog.ts:1523-1527`, fields `action-fields.ts:1009-1012`; no pre-cut check or glove stock readout |
| Heat advisory for the cut | no | no | no | Weather heat dome `weather-strip.tsx:77-130`; suggestions route heat to irrigation `suggestions.ts:94-96,180-192`; heat-stress injury exists `labor.ts:62`; no cut advisory |
| Shift cap and fatigue consequences | partial | partial | no | Task wizard warnings `worker-task-wizard.tsx:78-103`; coverage gaps `crew-plan.ts:629-663`; the cut cap refusal is post-hoc `labor.ts:292-300` |
| Cooler space checked before cutting | partial | no | no | Florist cooler section `florist-bench.tsx:381-446`; the engine cooling gate queues the order after booking `crop-completion.ts:1450-1478` |
| Pass card: bunches, grade, hours by worker, pay, fatigue, cooler fill | partial | no | no | Work-order progress `work-orders-desk.tsx:92-150,384-456`; flower lots `florist-bench.tsx:221-318`; no pass card |
| Payroll card with one Pay button | yes | yes | no | Payroll board `people-desk.tsx:995-1168`; action `action-catalog.ts:1520`; field `action-fields.ts:1006-1008` |
| No-show and absence coverage | partial | partial | no | Absence hints `crew-plan.ts:474-509`; wired at `people-desk.tsx:1432`; no-show probability on the card `:358-362` |
| Disabled cutter explains why in text | partial | no | no | Worker flags and blocked capabilities `people-desk.tsx:406-413`; coverage gaps `crew-plan.ts:629-663`; no cut-specific disabled rows |
| Bloom window and cut state on the field | partial | no | no | `field-stand-card.tsx:225-249,573-594`; bloom stage says "Not published" `:589-592`; the work-window module exists but only the Perennials desk uses it `work-window.ts:1-133`, `perennial-desk.tsx:19` |
| Empty states: "No crew hired", "No blooms ready", "Cooler full" | partial | no | no | Crew empty text `workforce-panel.tsx:81-85`; no bloom or cooler empty state for a cut |
| AI cut trace | no | no | partial | Generic decision trace `decision-trace-panel.tsx:163-237` in `RunDetail.tsx:580`; no cut-specific line |

## Gaps

- The flower cut has no player surface of its own: the only flower-specific read is three lines on the field card (`field-stand-card.tsx:573-594`), and the bloom stage is explicitly not published (`:589-592`).
- No cut preview exists; the cut is a generic harvest work order whose readiness, labour and cooler gates are applied at completion (`crop-completion.ts:1370-1520`).
- No crew picker or cut binding: the scheduler assigns an operator and the desk reports "operator not qualified" only after the fact (`work-orders-desk.tsx:140-142`); `assign_task` assigns an unrelated chore (`worker-task-wizard.tsx:35-275`).
- The engine's cut-labour gate - hours, pay, gloves, shift cap - is invisible until it refuses (`labor.ts:245-340`), and the `flowerCutLabour` postings are not projected anywhere in `_astro`.
- Wage and overtime are estimated only in the generic task wizard (`worker-task-wizard.tsx:62-70`); a flower cut shows neither a wage estimate nor an owner-versus-hired comparison.
- No heat advisory is tied to the cut: the weather strip reports a heat dome (`weather-strip.tsx:77-130`) and suggestions route heat to irrigation (`suggestions.ts:94-96`), while heat-stress injury is a real labour outcome (`labor.ts:62`).
- Cooler capacity appears after the cut in the Florist bench (`florist-bench.tsx:381-446`); the engine can queue the cut when the cooler is missing (`crop-completion.ts:1450-1478`), but nothing warns before booking.
- Crew cards carry no PPE or heat status (`people-desk.tsx:290-483`), and glove stock is never shown anywhere.
- There is no pass card: progress is a bare percentage (`work-orders-desk.tsx:92-108`) and bunches appear later as storage lots (`florist-bench.tsx:221-318`).
- Payroll exists (`people-desk.tsx:995-1168`) but is not connected to the cut that earned it, so the player cannot trace hours to pay.
- The field card never offers a `No blooms ready` or `Cooler full` state for the cut; only the crew list has an empty state (`workforce-panel.tsx:81-85`).
- The prompt's `Cut before the heat` suggestion does not exist; suggestions cover harvest, water and pests only.

## Proposed UX

- **Flower block card:** bloom-window strip from GDD, `Cuts 2 of 4 this year`, cooler space in bunches, and a `Cut` button whose disabled state says why (`No blooms ready`, `Cooler full`, `Gloves missing`), plus `Hire a cutter` when the crew is empty.
- **Cut preview dialog:** field and bloom stage, acres, cooler space; a crew picker where each row shows qualification, `Gloves: yes/missing`, fatigue band, hours left today and wage; per-cut hours split regular and overtime; `Wage estimate $86 (regular $64 + overtime $22)`, `Cash after $13,240`; an owner-labour alternative with its own hours and cost; a PPE check; a heat advisory; expected bunches and grade range labelled estimate; `Confirm`.
- **Pass card receipt inside the dialog:** bunches, grade, hours by worker, one wage line, fatigue after, cooler fill, and `Cut another block` / `Done`; the journal line is in addition.
- **Crew panel per worker:** PPE badges as words (`Gloves: missing`), heat status, hours against the shift cap, and a disabled reason on the row that points to the fix.
- **Payroll card:** each cut's posted hours link to the payroll line and the single `Pay` action.
- **Heat advisory block:** `Heat advisory: 34 C. Cut before 11:00, or provide shade and water - injury risk rises.` with the two options and their trade-off.
- **Empty states:** `No crew hired yet - hire your first cutter` with a CTA, `No blooms ready`, `Cooler full`.
- **Manual:** keep the harvest work-order form but add crew and hour pickers, bounded and unit-labelled, with estimates marked.
- **AI cockpit:** a cut job trace - crew, hours, wage posting, PPE gate, heat risk, cooler destination - linked to the settled result.

## Data and server needs

- Project `flowerCutLabour` postings per worker (hours, pay, cut key) into the pass card and the payroll line; they exist in engine state but have no UI reference (`labor.ts:245-340`).
- Project per-worker PPE stock and heat exposure so the crew card can say `Gloves: missing` instead of guessing.
- Project the cut hours estimate, overtime multiplier and remaining shift cap before the cut from the same functions the completion uses (`flowerCutHoursForAcres`, `postFlowerCutLabour`).
- Project cooler capacity and fill in bunches; storage alerts and lot readings already exist (`florist-bench.tsx:381-446`).
- Project bloom window and stage from the `flowerCutting` windows; the observation currently publishes only cuts, expected cuts, GDD and the enabling tool (`observe-views.ts:3419-3430`).
- Route the cut preview through `/preview` with the same cooling, PPE and shift-cap gates the completion applies (`crop-completion.ts:1450-1510`).
- Publish a bunch grade range only if the engine produces one; otherwise say `grade settles on the pass card`.

## Accessibility

- Fatigue and shift-cap meters show number plus word (`72 - tired`), never colour alone.
- PPE states read as text (`Gloves: missing`).
- Units appear everywhere: hours, dollars per hour, stems, bunches.
- Full keyboard path through the crew picker, preview and confirm; focus is trapped in the dialog.
- Heat warnings are sentences announced in a live region.
- Reduced motion stops swaying flowers; the bloom meter keeps its text.
- Each worker card has a screen-reader summary of hours, pay, fatigue and PPE.
- At 360 px the preview stacks field, crew, hours and deal in one column with no horizontal overflow; crew rows and `Confirm` keep 44 px targets.
- Escape closes the preview with a discard guard and returns focus to the field's `Cut` button; axe is clean of serious/critical violations; control names match visible labels (`Cut 1.2 acres with Maya`).

## Player mental model and learnability

- **Prerequisites:** the student has planted flowers and can read a worker card (skill, hours, wage).
- **Likely misconception:** more crew always means a faster, cheaper cut. The preview must show per-cut hours, the shift cap and the overtime multiplier so cost per bunch is visible.
- **First success:** hire one cutter, buy gloves, cut one block with the preview open, and move the bunches to the cooler.
- **Teaching order:** hire a cutter -> check PPE -> cut with a preview -> read the pass card -> pay payroll -> plan around heat and bloom windows.
- **Safe practice:** the cut preview is free to open and cancel, and owner labour is always offered as an alternative with its own hours.

## Usability risks

- **Cutting without gloves** - prevention: the PPE badge says `Gloves: missing` and the confirm is gated with the reason; recovery: buy PPE or swap in a gloved cutter without losing the field selection.
- **Blowing the shift cap mid-cut** - prevention: the preview shows hours left today and flags overtime; recovery: split the cut across days or add a cutter.
- **Filling the cooler and spoiling bunches** - prevention: the preview shows cooler space in bunches before the cut; recovery: sell, cull or expand from the cooler card.
- **A disabled cutter with an invisible reason** - prevention: each disabled row says why in text (`Not a flower cutter`, `Gloves missing`, `Fatigued`) and the default skips it; recovery: the reason points to the fix.
- **An estimate dressed as settled** - prevention: the wage estimate and grade range carry `(estimate)` until the cut completes; recovery: the pass card shows the settled hours, pay and grade beside the estimate and explains any difference.

## Emotional experience and pacing

- **Before:** dawn energy - the block is ready and the crew is waiting.
- **During:** busy and warm; the heat advisory and the hours ticking should feel real but not punishing.
- **After:** pride in clean bunches and an honest wage line; fatigue is visible, not hidden.
- **Peak and ending:** the pass card with bunches and grade is the peak; paying payroll once is the ending. Remove the feeling that hired labour is a trap.

## Juice and feedback moments

- **Cut completes** (level 3): bunches fill the pass card and the cooler meter rises; reduced motion: final counts; sound: snip of shears, opt-in.
- **Heat advisory** (level 1): the sentence appears with the temperature and the two options; reduced motion: same; sound: none.
- **Payroll paid** (level 2): the wage line clears and the crew cards reset their hours; reduced motion: instant reset; sound: none.

## Open questions

- Does a fatigue bar make students rest the crew, or do they push the cap for the harvest?
- Is owner labour ever the right choice once a cutter is hired, or is it just a safety net?
- How much bloom-window pressure is fun before the flower block feels like a treadmill?

## Acceptance criteria

- [ ] A student can hire or use owner labour, cut a flower block and move bunches to the cooler without JSON or a tool name.
- [ ] Per-cut hours and wage cost are shown before the cut and posted once after.
- [ ] Only a qualified cutter can be bound to a flower cut, and the UI explains why.
- [ ] PPE and heat gates are visible, actionable and honest about their consequences.
- [ ] No-show, shift-cap, fatigue and cooler-full failures each offer a next action.
- [ ] Hired and owner labour both show honest costs side by side.
- [ ] The crew panel shows fatigue, hours, PPE and pay for each worker.
- [ ] The flow works keyboard-only with reduced motion.
- [ ] The cut preview uses pickers for field, crew and work order; no worker, field or work-order id is ever typed.
- [ ] Hours, wage and overtime are bounded, unit-labelled (`h`, `$/h`) and shown as a deal before Confirm, with estimates labelled.
- [ ] Confirm ends in an in-dialog pass-card receipt (bunches, grade, hours, pay, fatigue) with a next action.
- [ ] A disabled cutter states its reason in text and the default skips it.
- [ ] The preview at 360 px has no horizontal overflow, keeps 44 px targets, is axe serious/critical clean, and Escape returns focus to `Cut`.

## Core dependencies (out of scope)

- Cut rate per acre, fatigue gain and recovery, the overtime multiplier, heat-injury and PPE effects, wage settlement and specialty qualification are engine rules (`labor.ts`, `labour-compliance.ts`, `crop-completion.ts`); the UI previews them but cannot enforce them.
- Per-cut crew booking tied to a specific cut work order is a scheduler guarantee; where it is missing, the UI must show a generic labour line rather than invent hours.
- Bloom windows, bunch grade and cooler capacity are engine and catalog values (`flower-enterprise.ts`, `crop-completion.ts`).
- No-show probability and reliability scoring are engine-owned; the UI shows a risk band only if it is published.
