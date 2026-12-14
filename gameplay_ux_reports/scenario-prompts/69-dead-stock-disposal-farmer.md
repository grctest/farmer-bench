# Dead-stock disposal and waste compliance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/69-dead-stock-disposal-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine runs a real 24-72 hour disposal clock, late fines, nightly compounding and a waste inspection, and the disposal slice is on the wire, but the dashboard has no Mortality tab, deadline clock, method comparison or compounding ledger, and the two disposal methods are buried in the manual `husbandry_task` form.

## What the prompt asks for

- **See every death:** species, head, severity, the deadline clock and days since death in one card.
- **Choose a method honestly:** renderer, compost or burial, with cost, availability and risk shown.
- **Beat the deadline:** dispose inside the severity-scaled 24-72 hour window and avoid late fines.
- **Understand compounding:** what happens when a carcass waits - fines, a cap, complaints and outbreak risk - and whether it is active in this ruleset.
- **Protect the herd:** disposal method and hygiene feed disease introduction, and deadstock must never reach a sale.
- **Pass inspection:** waste duties, sampling, notices and fines, with the next action clear.
- **Screens:** deadstock card, method comparison, deadline clock, compounding ledger, waste panel, inspection notice, empty state.
- **Warnings:** under 24 hours, under 6 hours, compounding active, neighbour complaint, outbreak risk, method unavailable.
- **Never hide:** whether compounding is active, the late fine, the pathogen risk of a method, or that a burial site is limited.
- **Accessibility:** keyboard path, icon plus word for severity and state, units in head/hours/days/$, a text clock, reduced motion, plain explanations of "renderer", "compost" and "compounding".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mortality read: head, severity, hours left, days since death | no | partial | partial | `sales.disposal` slice with deathDay, deadlineHours, disposed, daysSinceDeath (`observe.ts:2004-2012`; `observe-views.ts:1154-1186`); typed as `unknown` (`protocol.ts:806`) |
| Deadline clock with warning bands | no | no | no | Deadline engine (`waste-system.ts:71-74`, `:341-372`) is only numbers in the raw slice; no clock UI |
| Method comparison (renderer, compost, burial) | no | partial | no | `husbandry_task task=dispose method=render` or `compost` (`animal-care.ts:657-745`); burial absent from this action; only predation's seam offers bury (`lat.md/livestock-systems.md:201`) |
| Method prerequisites and availability | partial | partial | no | Compost needs a bedding task within 30 days or `COMPOST_COLD` (`animal-care.ts:693-720`); no pre-check in the UI |
| Per-method cost preview | no | partial | no | Renderer 5,000c, compost 1,500c posted inside the handler (`animal-care.ts:717-729`); the generic form preview does not itemize them |
| Late fine and compounding ledger | no | partial | partial | Late fine 15,000c (`livestock-husbandry.ts:1453`, `:1506-1520`); compounding always on (`:1644-1661`, `herd-state` seam `:49-61`); raw preview (`:1600-1635`) |
| Waste duties, inspection and notices | partial | partial | partial | Nightly sampled inspection (`waste-system.ts:649-720`); duties shown only as generic deadline/alert counts in the Manure desk (`manure-desk.tsx:209`, `:268`, `:423`) |
| Deadstock blocked from every sale | partial | partial | partial | `DEADSTOCK_NOT_SALEABLE` (`livestock-cohorts.ts:87`, `:894`; `livestock-sale-gate.ts:684-686`) but the herd sale block shows only withdrawal (`herd-plan.ts:625-652`) |
| Empty state | no | n/a | n/a | No mortality surface at all |
| Pathogen risk per method | no | no | no | Method multipliers exist in the predation seam (`lat.md/livestock-systems.md:201`); the deadstock action does not show them |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- **No mortality surface.** The herd page tabs are Home, Feed, Health, Breeding, Sell and History (`animals-desk.tsx:517-548`); nothing lists deaths, undisposed head or a deadline. The only trace is the raw `Disposal` engine slice on the Market desk (`market-desk.tsx:726`), rendered as at most twelve unlabelled key/value pairs by `EngineSlice` (`market-depth.tsx:594-638`).
- **The deadline clock is invisible.** The engine publishes `deadlineHours` and `daysSinceDeath` (`observe-views.ts:1154-1186`) and fines at 15,000c after the window (`livestock-husbandry.ts:1453`), but no card shows hours remaining or the 24-hour and 6-hour warning bands.
- **The compounding gate is invisible.** The prompt asks whether compounding is active; in this source it is always on - the old `enableDisposalCompounding` flag is legacy and no longer read (`livestock-husbandry.ts:49-54`) - yet nothing tells the player, shows the nightly charge, the cap (30,000c) or the outbreak pressure (`:1644-1661`).
- **Method choice is a raw form.** `husbandry_task` accepts `task=dispose` with `method=render|compost` (`animal-care.ts:657-670`), but the action catalog has no dispose entry (`action-catalog.ts:354-392` lists only vaccinate, deworm, shear and bedding), so it is absent from the Guided care wizard (`animal-care-wizard.tsx:25-36`) and from the herd card.
- **Burial is promised by the prompt but not offered by the deadstock action.** Only the predation seam's `DISPOSAL_METHODS` includes bury; the care dispose action rejects anything but render/compost (`animal-care.ts:661-670`). The UI must show two methods and an honest "burial is not available on this farm" row instead of inventing a third.
- **Compost's hidden prerequisite bites late.** `COMPOST_COLD` is returned after the player commits the method (`animal-care.ts:693-708`); the bedding state is not shown on the method row.
- **No inspection notice.** The waste inspection charges missed duties and appends a notice (`waste-system.ts:649-720`), but the notice surfaces only as a generic alert/deadline count in the Manure desk (`manure-desk.tsx:209-268`), with no finding, evidence or response action.
- **The sale gate does not name deadstock.** `saleBlock` reads withdrawal clocks only (`herd-plan.ts:625-652`), so a herd with deadstock shows no block until the sale is refused with `DEADSTOCK_NOT_SALEABLE` (`livestock-sale-gate.ts:684-686`).
- **Severity is never shown.** `deadStockConditionSeverity` derives 0..1 from health and disease (`waste-system.ts:341-356`) and scales the deadline from 24 to 72 hours (`:359-368`), but the player sees neither the severity word nor the resulting window.
- **Glossary gap.** `compost` exists (`glossary.ts:414-420`) but renderer, compounding and deadstock are not defined.

## Proposed UX

- **Mortality tab on the herd page:** one row per outstanding death with species, head, severity word (routine / elevated / critical), "died day 122", hours left as text first ("19 h of 48 h"), the deadline source ("24-72 h by carcass condition") and one primary verb ("Dispose").
- **Deadstock card on the herd board** whenever a death is undisposed: the countdown, the two available methods with their cost, the bedding requirement for compost (clear / "needs a bedding task"), and the fine avoided; below it, a one-line compounding strip: "Compounding is on: 1,500c tonight, cap 30,000c, enteric outbreak +3%/late day" with an info link.
- **Method comparison** inside the disposal dialog: columns for Renderer pickup (5,000c, external service, collects all head) and Compost (1,500c, needs fresh bedding), plus a disabled Burial row with the reason ("not available on this farm"). Each row shows the pathogen or disease exposure where the engine publishes it, otherwise an honest "not reported".
- **Compounding ledger** (collapsible): each late day, its charge, the cap, and one plain sentence on the driver ("3 days late on one carcass: 3,375c tonight"), with the "active in this ruleset" label.
- **Waste panel** on the Manure desk: duty rows with due state, the next inspection date, past findings with the fine or clean result, and a "Respond" action that opens the inspection notice.
- **Deadline clock:** a text-first countdown with a thin bar, amber at 24 h and red at 6 h, and an aria-live polite announcement once per band - never a continuously announced timer.
- **Primary flow:** Animals -> herd -> Mortality -> dispose row -> choose method -> preview (cost, hours left, bedding state, fine avoided) -> confirm -> the clock settles to "disposed" and the journal names the method -> the waste panel shows the duty cleared.
- Empty state: "No mortality recorded. Deaths appear here with their disposal clock as soon as they are logged."

## Data and server needs

- Type the `disposal` slice in `SalesDeskView` (`protocol.ts:806`) with herdId, deathDay, deadlineHours, disposed, daysSinceDeath and enablingTool, plus per-death rows rather than one latest death per herd (`observe-views.ts:1154-1186` collapses to the latest).
- Project the disposal compounding preview (`livestock-husbandry.ts:1600-1635`) and the always-on disclosure into the observation so the ledger can show tonight's charge, cap and enteric pressure before it posts.
- Add the method costs and prerequisites (render 5,000c; compost 1,500c plus fresh bedding) to the action preview metadata (`animal-care.ts:717-729`), and return the bedding state before the choice.
- Add a typed waste-inspection notice (finding, evidence rows, fine or clean, response tool) from `waste-system.ts:649-720` instead of relying on generic alerts.
- Include deadstock in the sale-block cause list (`herd-plan.ts:625-652` reads only withdrawal), so the herd card can say "Deadstock must be disposed of before a sale".
- If burial remains unsupported by the deadstock action, do not project a burial cost; the UI shows the row as unavailable with the engine reason.

## Accessibility

- Keyboard: herd board -> herd page -> Mortality tab -> dispose row -> dialog -> preview -> confirm; focus trapped in the dialog and restored to the row (`action-dialog.tsx:64`), arrow-key tabs already implemented (`animals-desk.tsx:608-626`).
- Severity, deadline band and method state carry an icon and a word, never colour alone.
- Units always: head, hours, days, $ and $/head; tabular figures for counts and money.
- The countdown has a text equivalent and a table-free reduced-motion mode; no animation is required to read the hours.
- Reduced motion removes the clock ring animation; sound is opt-in.
- Copy: 8th-grade; "renderer", "compost", "compounding" and "enteric" explained on first use.

## Player mental model and learnability

- **Prerequisites:** animals die; a carcass can carry disease; rules exist about how quickly and how it is disposed of.
- **Likely misconception:** "a carcass can wait, and any method is fine anywhere." The clock, the bedding requirement and the fines must correct both before the first Night.
- **First success:** clearing a deadline with hours to spare and seeing the fine line stay at zero.
- **Teaching order:** see the clock -> choose a method -> clear it -> read compounding -> protect the herd -> pass inspection.
- **Safe practice:** practice mode with a single death; the method choice is previewed; a late disposal is a cost, not a permanent loss.

## Usability risks

- **The deadline is missed silently** - prevention: the mortality row is in the daily herd card and the clock has 24 h/6 h bands; recovery: the fine and the fastest method are one click away.
- **A method looks available but needs a resource** - prevention: the compost row shows the bedding state before the dialog; recovery: a link to the bedding task or the renderer.
- **The fine is read as the only cost** - prevention: show pathogen/outbreak pressure beside the money; recovery: the outbreak card explains the consequence.
- **Trust risk: a disposal is charged twice** - prevention: the row shows the disposition record and a disposed state disables the verb; recovery: the journal shows the single method posting and the record is inspectable.

## Emotional experience and pacing

- **Before:** solemn attention - this is the least glamorous job on the farm.
- **During:** quiet urgency - choose well, act fast, no panic.
- **After:** relief when the clock clears; resolve, not shame, when a fine posts.
- **Peak and ending:** the peak is an outbreak avoided because disposal was prompt; the ending is the season waste report. Remove shame: never scold a player for a death, only inform and help.

## Juice and feedback moments

- **Clock cleared** (level 2): the countdown settles to "disposed" and the fine line stays at zero; reduced motion: static state; sound: one low, clean tone, opt-in.
- **Late fine posts** (level 2): the ledger line lands with its day and cause; reduced motion: static line; sound: a dull thud, opt-in.
- **Outbreak risk eases** (level 1): the herd risk chip eases after disposal and hygiene; reduced motion: static chip; sound: none.
- **Inspection passes** (level 3, milestone): the notice settles on a clean result with the evidence rows; reduced motion: final notice; sound: a quiet stamp, opt-in.

## Open questions

- Should the player ever see the pathogen roll, or only the risk word and the method's exposure band?
- Is composting a meaningful choice, or always the cheap-but-fiddly option once bedding is routine?
- How much of the waste-regulation text belongs in the game at all before it becomes a manual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every death shows its severity, deadline hours and days since death.
- [ ] Each method shows its cost, availability and required resource before the choice.
- [ ] One disposal clears the clock and a second attempt is refused without a double charge.
- [ ] The compounding ledger states that it is active and shows each fine and the cap.
- [ ] A dead animal cannot reach any sale outlet, and the herd card says so.
- [ ] An inspection shows its finding, fine and response action.
- [ ] Any value the engine does not publish - a future pathogen outcome, a hidden inspection result - shows an honest unavailable state.

## Core dependencies (out of scope)

- Deadstock deadlines, late fines, compounding charges and caps are engine rules (`waste-system.ts:341-372`; `livestock-husbandry.ts:1453-1661`); the UI displays their results.
- Disposal methods, pathogen introduction and disease progression are engine models; burial exists only in the predation seam today (`lat.md/livestock-systems.md:201`) and the UI must not invent it for deadstock.
- Waste duties, inspection sampling and notice fines are engine authority (`waste-system.ts:649-720`).
- If the engine does not publish a compounding state or an inspection preview, the UI says so plainly instead of estimating one.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - **No mortality surface.** The herd page tabs are Home, Feed, Health, Breeding, Sell and History (`animals-desk.tsx:517-548`); nothing lists deaths, undisposed head or a deadline. The only trace is the raw `Disposal` engine slice on the Market desk (`market-desk.tsx:726`), rendered as at most twelve unlabelled key/value pairs by `EngineSlice` (`market-depth.tsx:594-638`).
  - **The deadline clock is invisible.** The engine publishes `deadlineHours` and `daysSinceDeath` (`observe-views.ts:1154-1186`) and fines at 15,000c after the window (`livestock-husbandry.ts:1453`), but no card shows hours remaining or the 24-hour and 6-hour warning bands.
  - **The compounding gate is invisible.** The prompt asks whether compounding is active; in this source it is always on - the old `enableDisposalCompounding` flag is legacy and no longer read (`livestock-husbandry.ts:49-54`) - yet nothing tells the player, shows the nightly charge, the cap (30,000c) or the outbreak pressure (`:1644-1661`).
  - **Method choice is a raw form.** `husbandry_task` accepts `task=dispose` with `method=render|compost` (`animal-care.ts:657-670`), but the action catalog has no dispose entry (`action-catalog.ts:354-392` lists only vaccinate, deworm, shear and bedding), so it is absent from the Guided care wizard (`animal-care-wizard.tsx:25-36`) and from the herd card.
  - **Burial is promised by the prompt but not offered by the deadstock action.** Only the predation seam's `DISPOSAL_METHODS` includes bury; the care dispose action rejects anything but render/compost (`animal-care.ts:661-670`). The UI must show two methods and an honest "burial is not available on this farm" row instead of inventing a third.
  - **Compost's hidden prerequisite bites late.** `COMPOST_COLD` is returned after the player commits the method (`animal-care.ts:693-708`); the bedding state is not shown on the method row.
  - **No inspection notice.** The waste inspection charges missed duties and appends a notice (`waste-system.ts:649-720`), but the notice surfaces only as a generic alert/deadline count in the Manure desk (`manure-desk.tsx:209-268`), with no finding, evidence or response action.
  - **The sale gate does not name deadstock.** `saleBlock` reads withdrawal clocks only (`herd-plan.ts:625-652`), so a herd with deadstock shows no block until the sale is refused with `DEADSTOCK_NOT_SALEABLE` (`livestock-sale-gate.ts:684-686`). - likely addressed - verify
  - **Severity is never shown.** `deadStockConditionSeverity` derives 0..1 from health and disease (`waste-system.ts:341-356`) and scales the deadline from 24 to 72 hours (`:359-368`), but the player sees neither the severity word nor the resulting window.
  - **Glossary gap.** `compost` exists (`glossary.ts:414-420`) but renderer, compounding and deadstock are not defined.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
