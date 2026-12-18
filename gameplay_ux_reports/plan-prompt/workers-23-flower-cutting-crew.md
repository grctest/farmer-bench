# Flower cutting crew - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-23-flower-cutting-crew.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard has the raw materials of a crew story: hired workers with skill, wage, fatigue and hours (`worker-plan.ts:8-15`, `:19-104`), a worker task wizard that warns about skill shortfalls and overtime (`worker-task-wizard.tsx:123-131`), a flower sale gate that checks cooler alerts and grade (`flower-plan.ts:28-102`), and heat/pressure suggestions (`suggestions.ts:183-195`). What is absent is the cut itself: there is no flower cut preview that binds a qualified cutter, no PPE or heat gate, no pass card with bunches and grade, and no payroll receipt. The wage estimate is explicitly "base-wage ... engine owns modifiers, caps and actual pay" (`worker-plan.ts:78`), so the UI cannot honestly promise per-cut hours or cost.

## What the prompt asks for

- Make the crew a visible team: who is qualified, fresh, gloved and who showed up.
- Show per-cut hours and cost before the cut, and post them once afterwards.
- Give fatigue, overtime, heat and PPE understandable consequences.
- Make hired versus owner labour an honest, comparable decision.
- Recover from no-shows, shift caps and full coolers.
- Ensure the cut completes the field and bunches reach the cooler.
- Provide a Crew panel, a Cut preview, a Pass card, a Cooler card, a Payroll card, a PPE panel and a Cut report.
- Preview regular + overtime pay, cash after, hours left and cooler space; label bunch count and grade as estimates until settled.
- Gate the cut on qualification, gloves and heat; show disabled reasons in text.
- Give AI mode a trace of crew choice, hours, wage posting, PPE gate, heat risk and cooler destination.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew panel with one card per worker | partial | partial | no | `workforce-panel.tsx:84-146`; hired vs owner `:56`, `:73-79` |
| Qualification / specialty shown on a worker | partial | partial | no | `worker-plan.ts:14-15`, `:60-62`; `workforce-panel.tsx:141-146` shows skill/fatigue only |
| Skill floor checked before binding | partial | partial | no | `worker-plan.ts:111-119`; `worker-task-wizard.tsx:126-131` |
| Base wage and overtime estimate | partial | partial | no | `worker-plan.ts:78-104` (overtime warning `:85`, fatigue `:86`, shift cap `:95-98`) |
| PPE / gloves gate with visible reason | no | no | no | No glove or PPE state in `worker-plan.ts` or `workforce-panel.tsx` |
| Heat advisory with two options | partial | no | no | Generic heat suggestion `suggestions.ts:183-195`; no cut-specific choice |
| Cut preview with field, crew, bloom window and deal | no | no | no | Worker task wizard is generic `worker-task-wizard.tsx:55-131`; no flower cut action bound to a field |
| Pass card with bunches, grade, hours, pay, fatigue | no | no | no | Generic receipt `action-dialog.tsx:969-1129`; flower sale gate `flower-plan.ts:28-102` |
| Cooler space and grade gate | partial | partial | no | Cooler alert and grade checks `flower-plan.ts:32-95`; grade ladder `processing-desk.tsx:685` |
| Payroll card with single Pay and late warning | partial | partial | no | Wage estimate only `worker-plan.ts:80-104`; no payroll settlement surface |
| Rest / fatigue recovery action | no | no | no | Fatigue displayed `workforce-panel.tsx:145-146`; no rest control |
| No-show / reassign recovery | no | no | no | Availability flags `worker-plan.ts:89-90`; no reassign flow |
| Empty state "No crew hired yet" | partial | no | no | `workforce-panel.tsx:84-86` ("No hired workers. You are the whole crew") |
| AI cut trace | no | no | partial | Decision trace `decision-trace-panel.tsx:326-335`; raw tool leaks `:332`; no PPE/heat payload |

## Gaps

- There is no flower cut preview. The only task-bound wizard is generic (`worker-task-wizard.tsx:55-131`) and works from a `taskKindMinSkill` map, not a flower cut with acres, bloom window and cooler space.
- No PPE state exists. `WorkerChoice` carries skill, wage, fatigue, hours, specialty and qualified operations (`worker-plan.ts:8-15`) but no gloves or gear, so the gate and its reason cannot be shown.
- The wage estimate is a base calculation with warnings, not a settled cost (`worker-plan.ts:78-104`). The UI explicitly cannot promise per-cut hours or wage; the prompt's "post them once afterwards" has no pass card to post to.
- Heat is a generic suggestion ("A heat warning is active; protect the crop before the next hot day", `suggestions.ts:195`), not a cut decision with shade/water versus evening options.
- Fatigue is a displayed number (`workforce-panel.tsx:145-146`), not a rest action with a recovery path.
- No-shows and reassignments have no surface; `flags` only produce a warning string (`worker-plan.ts:89-90`).
- The cooler is checked only at sale time as an alert code (`flower-plan.ts:32-47`), not as space in bunches before a cut.
- Payroll has no card, deadline or single Pay button; there is no "wages settle once" receipt.

## Proposed UX

- **Crew panel** (Guided, People/Workforce): one card per worker with name, `Flower cutter` chip, `skill 0.72`, a fatigue bar with text (`72 - tired`), `6.5 h today / 8 h cap`, `Gloves: present`, a heat badge, wage and availability. Buttons `Hire`, `Specialty`, `Certify`, `Rest`. Empty state: `No crew hired yet - hire your first cutter`.
- **Cut preview dialog** opened from the flower field card's `Cut`: field and bloom stage, acres, cooler space, a crew picker that marks qualification (`Not a flower cutter` disabled in text), per-cut hours split into regular and overtime, an owner-labour alternative with its own cost, PPE badges, a heat advisory with `Cut with shade and water` / `Wait until evening`, expected bunches and grade range tagged `estimate`, then `Confirm`.
- **Pass card receipt** inside the dialog on confirm: acres cut, stems, bunches, hours by worker, wage line, fatigue after, cooler fill, `Cut another block` / `Done`; the Journal line is in addition, never instead.
- **Cooler card**: capacity in bunches, fill level, temperature, freshness, and actions `Sell`, `Cull`, `Expand` when full (reusing `flower-plan.ts:32-47` gate remedies).
- **Payroll card**: accrued wages, overtime, deadline, late-penalty warning, one `Pay` button, settles once.
- **PPE panel**: required versus stocked versus assigned, per worker; `Buy gloves` opens the Shop "Inputs / PPE" path.
- **Failure rows** that stay on the card with the next action: no crew, unqualified, no-show, over shift cap, missing PPE, dangerous heat, cooler full, cash short, late payroll, fatigued worker.
- **Manual**: keep `manage_workforce`, cut work-order and PPE forms; render the same preview block and a wage table from published records with no ids.
- **AI cockpit**: a cut trace strip — crew choice, estimated hours, PPE gate, heat risk, wage posting, cooler destination — each figure linked to the settled result.

## Data and server needs

- Publish a cut-ready crew view: worker id, name, specialty, qualification for flower cutting, skill, fatigue, hours today, shift cap, PPE state, availability and wage, with reasons for any unavailable worker.
- Publish per-cut hours and a wage estimate tied to a specific field and work order; today's `worker-plan.ts:78-104` is a base estimate and must be labelled as such until the server publishes a cut quote.
- Publish a cooler-capacity and grade read model (bunches, temperature, shelf life) plus no-show and heat-risk bands.
- Publish payroll accrual, deadline and a once-only settlement receipt.
- Redaction: worker wages and performance are farm-private; keep them out of shared leaderboards and show them only in the crew panel and trace.

## Accessibility

- Fatigue and shift-cap meters show number + word (`72 - tired`), not colour alone.
- PPE states read as text (`Gloves: missing`).
- Units everywhere: hours, `$/h`, stems, bunches, °C.
- Full keyboard path through crew picker, preview and confirm; focus is trapped in the dialog and Escape returns to the field's `Cut` with a discard guard.
- Heat warnings are sentences announced in a live region.
- Reduced motion stops any swaying-flowers effect; the bloom meter keeps its text.
- Worker cards have a screen-reader summary of hours, pay, fatigue and PPE.
- At 360 px the preview stacks field, crew, hours and deal in one column with no horizontal overflow; crew rows and `Confirm` keep 44 px targets.
- Axe is serious/critical clean with the preview open; each control's name matches its visible label ("Cut 1.2 acres with Maya"), never an id.

## Player mental model and learnability

- **Prerequisites:** the student has planted flowers and can read a worker card (skill, hours, wage).
- **Likely misconception:** more crew always means a faster, cheaper cut. The preview must show per-cut hours, the shift cap and overtime so cost per bunch is visible.
- **First success:** hire one cutter, buy gloves, cut one block with the preview open, and move bunches to the cooler.
- **Teaching order:** hire a cutter, check PPE, cut with a preview, read the pass card, pay payroll, then plan around heat and bloom windows.
- **Safe practice:** the cut preview is free to open and cancel, and owner labour is always offered with its own hours.

## Usability risks

- **Cutting without gloves** - prevention: the PPE badge says `Gloves: missing` and confirm is gated with the reason; recovery: buy PPE or swap in a gloved cutter without losing the field selection.
- **Blowing the shift cap mid-cut** - prevention: the preview shows hours left and flags overtime; recovery: split across days or add a cutter.
- **Filling the cooler and spoiling bunches** - prevention: the preview shows cooler space in bunches first; recovery: sell, cull or expand from the cooler card.
- **A disabled cutter with an invisible reason** - prevention: each disabled row says why (`Not a flower cutter`, `Gloves missing`, `Fatigued`) and the default skips it; recovery: the reason points to the fix.
- **An estimate dressed as settled** - prevention: wage and grade range carry `estimate` until the cut completes; recovery: the pass card shows settled hours, pay and grade beside the estimate.

## Emotional experience and pacing

- **Before:** dawn energy - the block is ready and the crew is waiting.
- **During:** busy and warm; the heat advisory and ticking hours feel real but not punishing.
- **After:** pride in clean bunches and an honest wage line; fatigue is visible, not hidden.
- **Peak and ending:** the pass card with bunches and grade is the peak; paying payroll once is the ending. Remove the feeling that hired labour is a trap.

## Juice and feedback moments

- **Cut completes** (level 3): bunches fill the pass card and the cooler meter rises; reduced motion: final counts; sound: snip of shears, opt-in.
- **Heat advisory** (level 1): the sentence appears with temperature and two options; reduced motion: same; sound: none.
- **Payroll paid** (level 2): the wage line clears and crew cards reset hours; reduced motion: instant reset; sound: none.

## Open questions

- Does a fatigue bar make students rest the crew, or do they push the cap for the harvest?
- Is owner labour ever the right choice once a cutter is hired, or just a safety net?
- How much bloom-window pressure is fun before the flower block feels like a treadmill?

## Acceptance criteria

- [ ] A student can hire or use owner labour, cut a flower block and move bunches to the cooler without JSON or a tool name.
- [ ] Per-cut hours and wage are shown before the cut and posted once after.
- [ ] Only a qualified cutter can be bound, and the UI explains why.
- [ ] PPE and heat gates are visible, actionable and honest about consequences.
- [ ] No-show, shift-cap, fatigue and cooler-full failures each offer a next action.
- [ ] Hired and owner labour show honest costs side by side.
- [ ] The crew panel shows fatigue, hours, PPE and pay per worker.
- [ ] The flow works keyboard-only with reduced motion.
- [ ] The preview uses pickers for field, crew and work order; no id is typed.
- [ ] Hours, wage and overtime are bounded, unit-labelled and shown as a deal before confirm, with estimates labelled.
- [ ] Confirm ends in an in-dialog pass-card receipt with a next action.
- [ ] A disabled cutter states its reason in text and the default skips it.
- [ ] The preview at 360 px has no horizontal overflow, keeps 44 px targets, is axe serious/critical clean, and Escape returns focus to `Cut`.

## Core dependencies (out of scope)

- Cut rate per acre, fatigue gain/recovery, overtime multiplier, heat-injury and PPE effects, wage settlement and specialty qualification are engine rules; the UI previews them but cannot enforce them.
- Per-cut crew booking tied to a work order is a scheduler guarantee; where missing, the UI shows a generic labour line rather than inventing hours.
- Bloom windows, bunch grade and cooler capacity are engine and catalog values. No-show probability and reliability scoring are engine-owned; the UI shows a risk band only if published.
