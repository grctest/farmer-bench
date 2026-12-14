# Flower cutting crew - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-23-flower-cutting-crew.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk shows crew cards, coverage gaps, hourly payroll rates and training, and the Flower enterprise panel reports margin and cut counts, but the cut itself has no player workflow: no bloom readiness, per-cut hours, PPE or heat gate, pass card, cooler card or owner-versus-hired comparison, and the `flower_cutter` specialty and cut cycle exist only in the engine.

## What the prompt asks for

- Make the crew a real, visible team: who is qualified, fresh, gloved and present.
- Show per-cut hours and cost before the cut, and post them once afterwards.
- Give fatigue, overtime, heat and PPE understandable consequences instead of mystery penalties.
- Make hired versus owner labour an honest, comparable decision.
- Recover gracefully from no-shows, shift caps and a full cooler.
- Ensure the cut actually completes the field and the bunches reach the cooler.
- In Guided Farm: Crew panel, flower field card "Cut", cut preview dialog, pass card, cooler card, Inbox cut report, Journal and the "Cut before the heat" suggestion; in Manual: `manage_workforce` (hire, specialty, roster, certify), a cut work-order form with crew binding, PPE shop and payroll card; in the AI cockpit: a trace of crew choice, per-cut hours, wage posting, PPE gate, heat risk and cooler destination.
- Support hiring a cutter, assigning the flower-cutter specialty, binding crew to a cut, using owner labour, buying PPE, cutting flowers, moving bunches to the cooler, scheduling rest, paying payroll and reassigning a queued cut.
- Show the Crew panel (name, specialty chip, skill, fatigue bar with text, hours today against the cap, PPE badges as words, heat status, wage, availability, with hire/assign/certify/rest), the Cut preview (field and bloom stage, acres, cooler space, crew picker with qualification, per-cut hours, wage estimate split regular/overtime, an owner-labour alternative, PPE check, heat advisory, expected bunches and grade range), the Pass card, the Payroll card, the Cooler card, the PPE panel, the Cut report and the empty states.
- Before the cut: per-cut hours, wage cost, overtime, fatigue afterwards, heat risk, PPE gate, cooler space and grade range; after: bunches, grade, hours by worker, pay line and fatigue in the Journal.
- Warn specifically about heat, gloves, no-shows, overtime, shift caps and wages posted once.
- Recover from no crew, unqualified workers, no-show, shift cap, missing PPE, dangerous heat, full cooler, cash short for wages, late payroll and a fatigued worker, each naming the next valid action.
- Keep crew as working capacity only: no home life; standing duties and a foreman may delegate; no robotic cutting; queued work resolves at Night with a readable labour report; AI may plan a cut but the irreversible confirm shows the same preview a human sees.
- Accessibility: fatigue and shift-cap meters as number + word, PPE states as text, units everywhere, a keyboard path with trapped focus, heat warnings as live-region sentences, reduced motion for swaying flowers, and a screen-reader summary per worker card.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew panel with specialty, hours vs cap, PPE and heat | partial | no | no | `people-desk.tsx:187-266` shows role, skill, wage, fatigue and certs; no hours, cap, PPE or heat |
| Cut preview with crew picker and per-cut hours | no | no | no | No flower-cut flow; the task wizard offers generic chores only (`worker-task-wizard.tsx:11-27`) |
| Owner-labour alternative with its own cost | no | no | no | Nothing offers owner labour against a hired cut |
| PPE gate with "Gloves: missing" | no | partial | no | `buy_ppe` is a Manual tool (`compliance.ts:955-990`); no badge or confirm gate |
| Heat advisory with two options | no | no | no | Only agronomic flowering-heat alerts (`observe-alerts.ts:1262-1270`); worker exposure is a Manual read (`labor.ts:2098-2149`) |
| Cut completes the field and fills the pass card | partial | partial | no | `harvest_field` is a Manual tool; `flowerCutting` is published at `observe-views.ts:2798-2815` but no desk renders it |
| Move bunches to the cooler | partial | partial | no | `hold_flowers` exists (`storage.ts:1740-1810`); the Storage desk shows generic structures and holding risks (`storage-desk.tsx:319-447`) |
| Payroll card with accrued wages and deadline | partial | no | no | `people-desk.tsx:371-434` lists hourly rates only; `crew-plan.ts:554-605` project no hours |
| Cooler card with capacity, fill, temperature | partial | no | no | Generic capacity gauges (`storage-desk.tsx:319-361`) and cooler alerts (`observe-alerts.ts:2446-2500`) |
| Bloom readiness and shift cap | no | no | no | No bloom meter; `gddToNextCut` (`observe-views.ts:2801-2811`) never reaches a screen |
| AI cut trace | no | no | partial | Log stream only (`AIScreen.tsx:806-820`) |

## Gaps

- `src/_astro/src/components/game/people-desk.tsx:218-232` shows role, skill, wage and a fatigue badge but no hours today, shift cap, PPE allocation, heat status or the `flower_cutter` specialty, even though the specialty exists at `src/farmbench/engine/workforce.ts:44` with a minimum skill.
- `src/_astro/src/components/game/worker-task-wizard.tsx:11-27` has a fixed chore list with no flower cut; `:89-116` previews only base wage and generic warnings, and `:104-113` admits the engine applies skill, fatigue, overtime and vague-instruction modifiers the player cannot see.
- `src/_astro/src/game/worker-plan.ts:55-69` estimates base cents from wage times hours and warns above 8 hours or at fatigue 70, but has no per-cut hours, overtime split or grade/bunch estimate.
- `src/_astro/src/components/game/field-desk.tsx:80-96` and `:159-229` group only crop, growth stage, moisture, nutrients and pests; a flower field never shows bloom readiness, cuts this year or the next cut.
- `src/farmbench/engine/observe-views.ts:2798-2815` publishes `cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut` and `enablingTool: 'harvest_field'` inside the field view, but the wire keeps fields as `unknown[]` (`protocol.ts:1201`), so nothing renders it.
- `src/_astro/src/components/game/people-desk.tsx:371-434` and `crew-plan.ts:572-605` state "hourly rates only; hours and weekly cost are not projected" - there is no accrued payroll, overtime, deadline or Pay action.
- There is no cooler card: `storage-desk.tsx:319-361` lists structures by capacity only, with no temperature, freshness or bunch fill, and the cooler alerts (`observe-alerts.ts:2446-2500`) appear as plain text through the alerts list.
- No pass card or cut report exists: the Journal records the tool result (`language.ts:132-153`, `journal-panel.tsx:33-...`) but never bunches, grade, hours by worker or fatigue afterwards.
- `src/_astro/src/components/game/finance-desk.tsx:727-765` shows the flower enterprise's revenue, cost, margin and per-crop cut count, but not labour cents by cut, cull share or demand headroom, though the view carries them (`protocol.ts:1106-1125`).
- `src/farmbench/engine/scheduler/index.ts:267` maps `cut_flowers` to the `flower_cutter` specialty, yet the client never explains a refusal for an unqualified worker; the generic form error is the only clue.
- No heat advisory is written for crews; the only heat language is the crop alert at `observe-alerts.ts:1262-1270`, which is about shatter loss, not workers.

## Proposed UX

- **Crew panel upgrade (People desk, cards):** each worker shows a specialty chip ("Flower cutter"), skill, a fatigue bar with a word ("72 - tired"), "Hours today 6 / 8", PPE badges as words ("Gloves: ok", "Gloves: missing"), heat status ("Heat: elevated"), wage and availability, with Hire, Assign, Certify and Rest.
- **Cut preview dialog (flower field card -> Cut):** field and bloom stage ("Bloom 2 of 4 cuts"), acres, cooler space in bunches, a crew picker that marks qualification and gloves, per-cut hours and a wage estimate split regular and overtime, an owner-labour alternative with owner hours and cost, a PPE check, a heat advisory sentence with two options, expected bunches and grade range, then Confirm.
- **Pass card (after the cut):** acres cut, stems, bunches, hours by worker, pay posted, fatigue afterwards and cooler fill - the receipt, not a toast.
- **Cooler card (Storage desk):** capacity in bunches, fill level, temperature and freshness, with Sell, Cull and Expand.
- **Payroll card:** accrued wages, overtime, deadline, a late-penalty warning and one Pay button.
- **PPE panel:** required versus stocked versus assigned per worker, with a Buy button that opens the PPE shop.
- **Heat advisory:** "Heat advisory: 34 C. Cut before 11:00, or provide shade and water - injury risk rises." with Cut now and Wait until evening offered side by side and the trade-off shown.
- **Primary flow:** plant flowers -> hire a cutter and assign the specialty -> buy gloves -> open Cut -> read per-cut hours, wage, heat and cooler space -> confirm -> read the pass card -> move bunches to the cooler -> pay payroll once.
- **Failure copy:** "No one is available. Hire a cutter, or do it yourself as owner."; "Gloves are required. Buy them in the Shop or choose a gloved cutter."; "This would exceed the daily cap by 1.5 h."; "Cooler full (capacity reached). Sell, cull or expand before cutting."
- **Empty states:** "No crew hired yet - hire your first cutter" with a CTA; "No blooms ready"; "Cooler full".

## Data and server needs

- Type the field `flowerCutting` slice (`observe-views.ts:2798-2815`) into a `FlowerStandView` on `TurnContext.fields`: bloom stage, cuts this year, expected cuts, GDD to next cut and enabling tool.
- Extend each worker projection (`observation.ts:1160-1166`) with `specialty`, `hoursToday`, `shiftCapHours`, PPE allocation, heat factor and accrued wages, reusing the engine seams behind `get_worker_exposure` (`labor.ts:2098-2149`).
- Publish a cooler structure view: capacity bunches, held bunches, temperature, humidity and freshness, from the flower cooler seams used by `flowerCoolerAlerts` (`observe-alerts.ts:2446-2500`).
- Return a structured cut result: acres, stems, bunches, grade range, hours per worker, wage cents posted, fatigue after and cooler destination.
- Extend `PreviewResult` for the cut order with per-cut hours, regular versus overtime cents, PPE gate, heat risk, cooler space and grade range.
- Project accrued payroll with overtime and a pay deadline so the Payroll card can settle exactly once.
- Surface the flower enterprise's labour, cooler, packing and cull-share lines (`protocol.ts:1106-1125`) beside the margin, not only the cut count.

## Accessibility

- Fatigue and shift-cap meters show number + word ("72 - tired"), never colour alone.
- PPE states read as text ("Gloves: missing") on the card and in the confirm.
- Units appear everywhere: hours, dollars per hour, stems, bunches, degrees Celsius.
- The full keyboard path runs field -> Cut -> crew picker -> preview -> confirm, with focus trapped in the dialog.
- Heat warnings are sentences announced in a polite live region.
- Reduced motion stops swaying flowers and the cooler gauge transition; the bloom meter keeps its text.
- Each worker card has a screen-reader summary of hours, pay, fatigue and PPE.

## Player mental model and learnability

- **Prerequisites:** the student has planted flowers and can read a worker card (skill, hours, wage).
- **Likely misconception:** more crew always means a faster, cheaper cut. The preview must show per-cut hours, the shift cap and the overtime multiplier so cost per bunch is visible.
- **First success:** hire one cutter, buy gloves, cut one block with the preview open, and move the bunches to the cooler.
- **Teaching order:** hire a cutter, check PPE, cut with a preview, read the pass card, pay payroll, then plan around heat and bloom windows.
- **Safe practice:** the cut preview is free to open and cancel, and owner labour is always offered as an alternative with its own hours.

## Usability risks

- **Cutting without gloves** - prevention: the PPE badge says "Gloves: missing" and the confirm is gated with the reason; recovery: buy PPE or swap in a gloved cutter without losing the field selection.
- **Blowing the shift cap mid-cut** - prevention: the preview shows hours left today and flags overtime; recovery: split the cut across days or add a cutter.
- **Filling the cooler and spoiling bunches** - prevention: the preview shows cooler space in bunches before the cut; recovery: sell, cull or expand from the cooler card.
- **Trust risk: the wage line not matching the preview** - prevention: the preview and the pass card use the same regular/overtime split, labeled estimate versus posted; recovery: the Journal shows the posted line once and the difference explained.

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

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can hire or use owner labour, cut a flower block and move bunches to the cooler without JSON or a tool name.
- [ ] Per-cut hours and wage cost are shown before the cut and posted once after.
- [ ] Only a qualified cutter can be bound to a flower cut, and the UI explains why.
- [ ] PPE and heat gates are visible, actionable and honest about their consequences.
- [ ] No-show, shift-cap, fatigue and cooler-full failures each offer a next action.
- [ ] Hired and owner labour both show honest costs side by side.
- [ ] The crew panel shows fatigue, hours, PPE and pay for each worker.
- [ ] The flow works keyboard-only with reduced motion.

## Core dependencies (out of scope)

- Cut rate per acre, fatigue gain and recovery, the overtime multiplier, heat-injury and PPE effects, wage settlement and specialty qualification are engine rules (`workforce.ts:44`, `task-assignments.ts:455-478`, `scheduler/index.ts:267`); the UI previews them but cannot enforce them.
- Per-cut crew booking tied to a specific cut work order is a scheduler guarantee; where it is missing, the UI must show a generic labour line rather than invent hours.
- Bloom windows, bunch grade and cooler capacity are engine and catalog values (`flower-enterprise.ts`, `crop-completion.ts:1377-1408`).
- No-show probability and reliability scoring are engine-owned; the UI shows a risk band only if it is published.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - crew readiness + worker cards
- **Still open** (this report's own Gaps):
  - `src/_astro/src/components/game/people-desk.tsx:218-232` shows role, skill, wage and a fatigue badge but no hours today, shift cap, PPE allocation, heat status or the `flower_cutter` specialty, even though the specialty exists at `src/farmbench/engine/workforce.ts:44` with a minimum skill. - still open
  - `src/_astro/src/components/game/worker-task-wizard.tsx:11-27` has a fixed chore list with no flower cut; `:89-116` previews only base wage and generic warnings, and `:104-113` admits the engine applies skill, fatigue, overtime and vague-instruction modifiers the player cannot see. - still open
  - `src/_astro/src/game/worker-plan.ts:55-69` estimates base cents from wage times hours and warns above 8 hours or at fatigue 70, but has no per-cut hours, overtime split or grade/bunch estimate. - still open
  - `src/_astro/src/components/game/field-desk.tsx:80-96` and `:159-229` group only crop, growth stage, moisture, nutrients and pests; a flower field never shows bloom readiness, cuts this year or the next cut. - still open
  - `src/farmbench/engine/observe-views.ts:2798-2815` publishes `cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut` and `enablingTool: 'harvest_field'` inside the field view, but the wire keeps fields as `unknown[]` (`protocol.ts:1201`), so nothing renders it. - still open
  - `src/_astro/src/components/game/people-desk.tsx:371-434` and `crew-plan.ts:572-605` state "hourly rates only; hours and weekly cost are not projected" - there is no accrued payroll, overtime, deadline or Pay action. - still open
  - There is no cooler card: `storage-desk.tsx:319-361` lists structures by capacity only, with no temperature, freshness or bunch fill, and the cooler alerts (`observe-alerts.ts:2446-2500`) appear as plain text through the alerts list. - still open
  - No pass card or cut report exists: the Journal records the tool result (`language.ts:132-153`, `journal-panel.tsx:33-...`) but never bunches, grade, hours by worker or fatigue afterwards. - still open
  - `src/_astro/src/components/game/finance-desk.tsx:727-765` shows the flower enterprise's revenue, cost, margin and per-crop cut count, but not labour cents by cut, cull share or demand headroom, though the view carries them (`protocol.ts:1106-1125`). - still open
  - `src/farmbench/engine/scheduler/index.ts:267` maps `cut_flowers` to the `flower_cutter` specialty, yet the client never explains a refusal for an unqualified worker; the generic form error is the only clue. - still open
  - No heat advisory is written for crews; the only heat language is the crop alert at `observe-alerts.ts:1262-1270`, which is about shatter loss, not workers. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
