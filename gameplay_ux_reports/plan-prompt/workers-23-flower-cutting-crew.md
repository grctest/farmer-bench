# Flower cutting crew - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-23-flower-cutting-crew.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the repeat-cut flower harvest and its crew, specialty, PPE, payroll and cooler verbs all exist in the engine, and the Crew panel lists workers with fatigue and wage, but no screen previews per-cut hours, pay, PPE, heat or cooler space, and the main crew actions open with no fields.

## What the prompt asks for

- A real crew panel: one card per worker with name, specialty chip, skill, a fatigue bar with text, hours today against the daily cap, PPE badges as words, heat status, wage and availability - plus hire, assign, certify and rest buttons.
- A cut preview before committing: field and bloom stage, acres, cooler space, a crew picker that marks qualification, per-cut hours, a wage estimate split into regular and overtime, an owner-labour alternative with its own cost, a PPE check, a heat advisory, expected bunches and grade range, and confirm.
- Hired versus owner labour as an honest, comparable decision.
- A pass card after the cut: acres cut, stems, bunches, hours by worker, pay posted, fatigue afterwards and cooler fill.
- A payroll card: accrued wages, overtime, deadline, late-penalty warning and a single Pay button.
- A cooler card: capacity in bunches, fill level, temperature and freshness.
- A PPE panel: required versus stocked versus assigned, per worker.
- A cut report: who cut what, hours, pay, grade and where the bunches went.
- Understandable consequences and recovery for heat, missing PPE, no-shows, overtime, shift caps, wages, cooler-full, cash short for wages, late payroll and high fatigue.
- Empty states with CTAs ("No crew hired yet", "No blooms ready", "Cooler full").
- Progression: unlocks with the first flower planting; tutorial chain hire cutter -> buy gloves -> cut one block -> move to cooler; later multi-worker crews, certifications, heat planning, overtime budgeting, standing duties, owner-versus-hired comparison and four-cut season planning.
- Every failure names the next valid action; no path strands a queued cut or books hours invisibly.
- An AI-mode trace of crew choice, per-cut hours, wage posting, PPE gate, heat risk and cooler destination.
- Accessibility: meters as number + word, PPE as text, units everywhere, full keyboard path with focus trapped, heat warnings in a live region, reduced motion, and a screen-reader summary on worker cards.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Worker card: specialty, skill, fatigue text, hours/cap, PPE, heat, wage, availability | partial | partial | no | `workforce-panel.tsx` shows role/id, skill, `$x/hr`, a bare fatigue number, morale, certifications, injured/ill and time off; `holdings-card.tsx` shows skill/injured/ill. No specialty chip, hours today, shift cap, PPE or heat. |
| Hire a cutter with role, specialty and wage | partial | partial | no | A `hire-worker` action exists, but its definition declares no extra inputs and the tool schema has no required args, so `action-dialog.tsx` renders no fields; `workforce-panel.tsx` buttons are labelled `hire_worker`. |
| Assign a specialty | no | partial | no | `manage-workforce` opens with no fields; `specialty` exists only in the raw schema rendered by `schema-form.tsx`. |
| Bind a crew to the cut, mark qualification | partial | partial | no | The `harvest` action has a field target plus `machine_id`/`operator` text inputs; there is no crew picker and no qualification badge. |
| Owner-labour alternative with its cost | no | no | no | No control; the engine silently falls back to cash labour in `applyFlowerHarvestCompletion`. |
| Cut preview: hours, wage, overtime, PPE, heat, cooler space, bunches, grade | no | no | no | `ActionDialog` shows only `PreviewResults` (code, changed sections, primitive details). |
| Bloom readiness and cut window on the field card | partial | partial | no | The field tile shows crop/stage/acres (`view-model.ts`), not cuts this year, expected cuts or the open window. |
| Move bunches to the cooler | no | partial | no | `manage_storage action=hold_flowers` is a specialist raw form; there is no cooler card and cooler structures are absent from `TurnContext`. |
| Pass card and cut report | no | no | no | `recordTurnResult` keeps only code/message; `journal-panel.tsx` has no report card. |
| Payroll card | no | partial | no | `pay_payroll` is a specialist; payroll due appears only as an engine alert when raised. |
| PPE panel | no | partial | no | `buy_ppe` is a specialist; there is no required/stocked/assigned view. |
| Rest or reassign a queued cut | no | partial | no | `rest_worker` and `assign_task` are raw specialist tools; there is no queued-cut view. |
| Empty states ("No crew", "No blooms ready", "Cooler full") | partial | partial | no | Only "No workers employed." exists. |
| AI trace of crew, hours, pay, PPE, heat, cooler | no | no | no | `AIScreen.tsx` streams raw logs; `RunDetail.tsx` transcripts list tool names only. |
| Accessibility: meters number + word, PPE text, units, live region, reduced motion | partial | partial | partial | Dialogs trap focus and Escape closes the action dialog; fatigue is a bare number, there is no heat live region and no worker-card screen-reader summary. |

## Gaps

- `workforce-panel.tsx:130-143` labels its buttons with raw tool names (`hire_worker`, `manage_workforce`, `train_worker`, `fire_worker`) and offers no hire, specialty, certify or rest form.
- `action-catalog.ts` defines `hire-worker`, `manage-workforce` and `train-worker` without `extraInputs`, and their tool schemas have no required args, so `ActionDialog` renders no fields; confirming `manage_workforce` sends no `action` and fails.
- `GameScreen.tsx` `recordTurnResult` drops the cut settlement numbers, so there is no pass card and the Journal shows only "Done." or a code.
- `view-model.ts` field tiles carry crop/stage/acres only - no bloom window, cuts remaining or cooler.
- `observation.ts` worker projection lacks specialty, hours today, shift cap, PPE and heat; structures/cooler and the flower enterprise view are not projected into typed context in `protocol.ts`.
- `journal-panel.tsx` has no cut report or payroll card; the inbox only carries read-only tool output.
- `suggestions.ts` never nudges "cut before the heat" or "move to cooler"; `tutorial.ts` has no flower or crew objectives.
- `shop-dialog.tsx` People tab has hire/manage/train but no PPE item, and there is no crew roster there.
- No live region announces PPE, heat or shift-cap warnings.

## Proposed UX

- **Crew panel** (Guided right column): one card per worker with name, specialty chip ("Flower cutter"), skill, fatigue bar + word ("72 - tired"), hours today / cap ("6.5 / 10 h"), PPE badges as words ("Gloves: missing"), heat status ("Heat: caution"), wage and availability. Header buttons Hire, Assign specialty, Certify and Rest; each opens a real form (candidate list from the hiring market, specialty select with the skill floor, exam cost and pass band, rest days) instead of a raw tool.
- **Flower field card:** bloom stage ("Flowering - cut 2 of 4"), cut window ("Open until Sep 20" / "Closed - reopens Jun 1"), acres and cooler space remaining; a "Cut flowers" CTA.
- **Cut preview dialog:** field + bloom stage + acres; cooler space; a crew picker that marks qualified (`flower_cutter`) versus unqualified with the reason; per-cut hours and a wage estimate split regular/overtime; an owner-labour alternative with its own hours and cost; a PPE check with a "Buy gloves" link; a heat advisory sentence; expected bunches and grade range; Confirm.
- **Pass card:** acres cut, stems, bunches, hours by worker, pay posted, fatigue after, cooler fill and grade; buttons "Move to cooler" and "View report".
- **Cooler card:** capacity in bunches, fill bar with text, temperature, freshness and the Hold action.
- **Payroll card:** accrued wages, overtime, deadline, late-penalty warning and one Pay button with a confirmation.
- **PPE panel:** required vs stocked vs assigned per worker, with a Buy button.
- **Cut report:** who cut what, hours, pay, grade and destination.
- **Empty states:** "No crew hired yet - hire your first cutter" with a CTA, "No blooms ready", "Cooler full - sell, cull or expand".
- **Primary flow:** plant flowers -> blooms enter a cut window -> open Cut preview -> choose crew or owner labour -> review hours/wage/PPE/heat/cooler -> confirm -> pass card -> move to cooler -> sell at the florist channel.

## Data and server needs

- `TurnContext` workers: add `specialty`, `hoursToday`, `shiftCapHours`, `ppeStatus` (gloves and other gear), `heatBand`, `available` and `payAccruedCents` to the projection in `observation.ts` / `protocol.ts`.
- Add a `flowers` block to `TurnContext`: per field stand (`flowering`, `cutsThisYear`, `expectedCutsPerYear`, `windowOpen`, `windowEnd`, `bloomStage`), `cooler` (capacityBunches, fillBunches, temperatureC, humidityPct, serviceable), `payroll` (accruedCents, dueDay, overdueDays, penaltyCents), and type the existing `flowerEnterprise` observation (revenue, labour, cooler, margin, cull share, headroom) instead of leaving `observation` as `unknown`.
- Cut preview: `/api/sessions/:id/preview` already exists and `harvest_field` is dry-run capable; return structured details (hours, regular/overtime wage, bunches, grade range, fatigue after, PPE gate, heat band, cooler remaining) rather than only changed sections.
- Inbox entries for cut reports, `COOLER_FULL`, `COOLING_REQUIRED`, payroll due/overdue and PPE reminders.
- Per-cut crew booking tied to a specific cut work order is a scheduler guarantee; where it is missing, show a generic labour line rather than invent hours.
- No-show probability and reliability scoring are engine-owned; show a risk band only if published.

## Accessibility

- Keyboard path: crew panel -> worker card -> Hire/Specialty/Rest -> cut dialog -> crew picker -> confirm; `useFocusTrap` and the Escape handler in `GameScreen` already exist for dialogs.
- Fatigue and shift meters show number + word; PPE states read as text ("Gloves: missing").
- Units everywhere: hours, dollars per hour, stems, bunches.
- The heat advisory is announced in a live region as a sentence.
- Reduced motion stops swaying flower/bloom animation; the bloom meter keeps its text.
- Worker cards carry a visually-hidden screen-reader summary of hours, pay, fatigue and PPE.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can hire or use owner labour, cut a flower block and move bunches to the cooler.
- [ ] Per-cut hours and wage cost are shown before the cut and posted once after.
- [ ] Only a qualified cutter can be bound to a flower cut, and the UI explains why.
- [ ] PPE and heat gates are visible, actionable and honest about their consequences.
- [ ] No-show, shift-cap, fatigue and cooler-full failures each offer a next action.
- [ ] Hired and owner labour show honest costs side by side.
- [ ] The crew panel shows fatigue, hours, PPE and pay for each worker.
- [ ] The flow works keyboard-only with reduced motion.

## Core dependencies (out of scope)

- Cut rate per acre (`FLOWER_CUT_HOURS_PER_ACRE`), fatigue gain and recovery, the overtime multiplier, heat-injury and PPE effects, wage settlement and specialty qualification are engine rules; the UI previews them but cannot enforce them.
- Per-cut crew booking tied to a specific cut work order is a scheduler guarantee; where it is missing, the UI must show a generic labour line rather than invent hours.
- Bloom windows, bunch grade and cooler capacity are engine and catalog values.
- No-show probability and reliability scoring are engine-owned; the UI shows a risk band only if it is published.
