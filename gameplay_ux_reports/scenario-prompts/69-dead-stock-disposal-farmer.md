# Dead-stock and disposal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/69-dead-stock-disposal-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine records deaths, a renderer/compost disposal clock, a late fine and compounding, and a bounded Disposal slice reaches the Market desk, but the dashboard has no mortality card, no disposal verb with a method comparison, no deadline clock, no compounding ledger and no deadstock receipt; the only player-facing traces are a raw engine slice and a refusal when dead animals are sold.

## What the prompt asks for

- **See every death:** species, head, severity, the deadline clock and days since death in one card.
- **Choose a method honestly:** renderer, compost or burial with cost, availability and risk shown.
- **Beat the deadline:** dispose inside the severity-scaled 24-72 hour window and avoid late fines.
- **Understand compounding:** fines, a cap, complaints and outbreak risk, with whether it is active in this ruleset.
- **Protect the herd:** disposal and hygiene feed disease introduction, and deadstock must never reach a sale.
- **Pass inspection:** waste duties, sampling, notices and fines with the next action clear.
- A preview that names cost, hours remaining, pathogen risk and the resource a method needs; an in-dialog receipt; and a review that keeps the chosen method on Back.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mortality card with species, head, severity, hours left and days since death | no | no | partial | A `Disposal` slice with `herdId`, `deathDay`, `deadlineHours`, `disposed`, `daysSinceDeath` (`observe-views.ts:1576-1607`) rendered raw by `EngineSlice` (`market-desk.tsx:1124-1138`); no Animals tab at all (`herd-plan.ts:933-947`) |
| Dispose by renderer or compost with a real cost | no | partial | no | `husbandry_task` task `dispose` (`animal-care.ts:341-351`, `:643-739`); $50 renderer and $15 compost (`:724-731`); no curated verb - the catalog has only vaccinate, deworm, shear and bedding (`action-catalog.ts:591-630`) |
| Method comparison and availability reasons | no | partial | no | Only `render` and `compost` are accepted (`animal-care.ts:657-670`); compost needs a bedding pile in 30 days (`:695-716`); no UI rows, and no burial method exists in the engine |
| Deadline clock with warning bands | no | no | no | `deadlineHours` is in the slice; the severity-scaled deadline is engine-side (`livestock-husbandry.ts:1497-1512`); no ring, bar or text clock on a desk |
| Compounding ledger with an "active in this ruleset" label | no | partial | no | `disposalCompoundingPreview` (`livestock-husbandry.ts:1601-1635`), base/growth/cap constants (`:1529-1541`) and the charge (`:1644-1658`); only raw slice values are shown |
| Waste duties, notices and fines | partial | partial | no | Manure desk `WasteBoard` with duty rows, notices, fines and a pollution rider (`manure-desk.tsx:859-1013`); no inspection history or next collection |
| Inspection notice and response | no | partial | no | Night inspection posts the sample and standing hit (`waste-system.ts:649-722`; sampling `:854-905`); notices render with a Respond button only when the tool is in the catalog (`manure-desk.tsx:979-1013`) |
| Deadstock cannot reach a sale | yes | yes | partial | `DEADSTOCK_NOT_SALEABLE` outcome (`outcome-banner.tsx:45`); engine refusal (`registry-livestock.ts:2641-2670`) and "deadstock must be disposed of, not sold" (`:2852`) |
| Head stepper bounded by undisposed head, cost and hours beside it | no | no | no | `head` is a generic integer (`action-fields.ts:819-829`); method fields are not curated |
| In-dialog receipt | no | partial | no | The shared `ReceiptStage` exists (`action-dialog.tsx:883-980`) but no disposal action reaches it from a desk |
| Season waste summary | no | no | no | `season-recap.ts:163-177` has a herd-value row only |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The Disposal slice is the only mortality readout, and it is buried under the Market desk as raw engine keys (`observe-views.ts:1576-1607`, `market-desk.tsx:1134-1138`); a player looking at animals never sees it.
- There is no guided disposal verb: `husbandry_task` can dispose, but the curated catalog omits it, and no `husbandry_task` field hints exist in `action-fields.ts`, so the method and head are only reachable through the all-tools index.
- The deadline is never shown as a clock: the slice carries `deadlineHours`, but nothing compares it to `daysSinceDeath` or warns at 24 and 6 hours.
- Compounding is invisible: the engine publishes a preview with the would-be charge, the cap and enteric pressure (`livestock-husbandry.ts:1601-1635`), yet the player cannot see whether it is active or what each late day costs.
- Method availability has no visible reason: a `COMPOST_COLD` refusal says "no fresh bedding pile" in the engine (`animal-care.ts:705-716`), but the card cannot show it before the attempt.
- The disposal receipt is generic: no seal, method, head, cost, clock cleared or fine avoided/posted, because no disposal dialog exists.
- Pathogen and herd risk are not shown beside the money; the outbreak pressure is engine-owned (`livestock-husbandry.ts:1535-1539`) and never surfaces.
- Waste duties live on the Manure desk, not the Animals desk, so the disposal clock and the waste inspection are two different places with no link.
- There is no season summary of deaths, methods, fines or disease; the recap shows herd value only (`season-recap.ts:163-177`).
- No empty state teaches that deaths will appear with a clock; a new player has no idea where to look.

## Proposed UX

- **Mortality tab on the Animals desk** (the third herd tab for cattle, sheep, swine, feedlot and poultry) with a deadstock card per herd: species, head, severity word, hours remaining as text first ("18 h left"), days since death, method availability and one enabling verb.
- **Deadstock card** always visible when any death is undisposed: a compact strip on the herd board with a red band under 24 h and a stronger one under 6 h.
- **Disposal sheet:** method rows Renderer / Compost / Burial - each with cost, pathogen risk word, what it needs (pickup slot, bedding, registered site) and a disabled reason on its face; a head stepper (1 to undisposed head, default all) with $/head and hours remaining beside it.
- **Method comparison:** renderer is fast and dear, compost is cheap but needs a fresh pile, burial is site-limited and absent from this engine - show it as "not available in this ruleset" rather than hiding it.
- **Deadline clock:** a text countdown plus a thin bar, the deadline source ("72 h for a severe death"), and the fine avoided as a labelled estimate.
- **Compounding ledger:** each late day with its fine, the cap, a plain sentence on the driver and a badge that says "active in this ruleset" or "not active here".
- **Waste panel:** link the Manure desk's waste duties, notices and fines into a deadstock summary, with the next inspection date and the missing duty rows.
- **In-dialog receipt:** seal, method, head, total cost, clock cleared, fine avoided or posted, and the record reference in plain words; dismissed by the player.
- **Empty state:** "No mortality recorded. Deaths appear here with their disposal clock as soon as they are logged."
- **Primary flow:** mortality card -> method -> head -> review -> confirm -> receipt -> waste panel if a fine posts.

## Data and server needs

- Type the existing `disposal` slice instead of `unknown` (`protocol.ts:1441-1452`): add severity, deadline hours, days since death, disposed state, per-method cost and availability, bedding age and compounding preview.
- Surface the disposal clock from `staleDisposalClock` / `disposalCompoundingPreview` (`livestock-husbandry.ts:1560-1635`) in the herd observation rather than only inside the tool.
- Curate a `husbandry_task` disposal verb with `method` and `head`, and add field hints for `husbandry_task` in `action-fields.ts`.
- Extend `PreviewResult.details` for disposal with method, head, cost, hours remaining, fine avoided/posted and clock state.
- Project the waste inspection outcome (sampled, missed, standing hit) and the next collection day from `waste-system.ts:649-722`, `:854-905`.
- Keep deadlines, severity, fines, compounding and outbreak seeding engine-owned; the UI must not estimate a pathogen roll or a hidden inspection result.

## Accessibility

- Keyboard path: Animals desk -> Mortality tab -> deadstock card -> disposal sheet -> method -> head -> review -> confirm; the shared dialog traps focus and restores it (`action-dialog.tsx:137`, `:225-228`).
- The countdown is text first, never a ring alone; severity and method state carry an icon and a word.
- Units always: head, hours, days, $ and $/head, in tabular figures.
- Reduced motion removes the countdown animation while the hours stay visible; sound is opt-in.
- 8th-grade copy: renderer, compost, compounding and pathogen risk explained on first use.
- At 360 px the method comparison stacks to one column with 44 px rows and a sticky confirm bar, and no horizontal overflow.
- Axe serious/critical clean; the clock's accessible name states the remaining hours.

## Player mental model and learnability

- **Prerequisites:** animals die, carcasses can carry disease, and rules govern disposal.
- **Likely misconception:** "A carcass can wait, and any method is fine anywhere." The clock, the method availability and the pathogen risk correct both.
- **First success:** clearing a deadline with hours to spare and watching the fine line stay at zero.
- **Teaching order:** see the clock, choose a method, clear it, read compounding, protect the herd, pass inspection.
- **Safe practice:** practice herd with a single death; the method is previewed; a late disposal is a cost, not a permanent loss.

## Usability risks

- **The deadline is missed silently** - prevention: the card sits in the daily Animals view with warning bands; recovery: the fine and the fastest method are one click away.
- **The compounding gate is invisible** - prevention: the ledger says "active in this ruleset" or "not active here"; recovery: the ruleset explanation is linked.
- **A method looks available but needs a resource** - prevention: the row shows bedding or site state before the sheet opens; recovery: a link to the missing resource.
- **A fine is read as the only cost** - prevention: pathogen risk and herd health sit beside the money; recovery: the outbreak card explains the consequence.
- **An unavailable method is disabled with no reason** - prevention: the compost and burial rows name the missing pile or site; recovery: the row links to the bedding task or site explanation.
- **A missing deadline reads as zero hours** - prevention: no published deadline shows "deadline not published", never "0 h"; recovery: the waste panel explains the ruleset and the next collection.

## Emotional experience and pacing

- **Before:** solemn attention - this is the least glamorous job on the farm.
- **During:** quiet urgency - choose well, act fast.
- **After:** relief when the clock clears; resolve when a fine posts.
- **Peak and ending:** the peak is an outbreak avoided because disposal was prompt; the ending is the season waste report. Remove shame: the game informs and helps, and never scolds a player for a death.

## Juice and feedback moments

- **Clock cleared** (level 2): the countdown settles to "disposed" and the fine line stays at zero; reduced motion: static state; sound: one low, clean tone, opt-in.
- **Late fine posts** (level 2): the ledger line lands with its day and cause; reduced motion: static line; sound: a dull thud, opt-in.
- **Outbreak risk falls** (level 1): the herd risk chip eases after disposal and hygiene; reduced motion: static chip; sound: none.
- **Inspection passes** (level 3): the notice settles on a clean result with evidence rows; reduced motion: final notice; sound: a quiet stamp, opt-in.

## Open questions

- Should the player ever see the pathogen roll, or only the risk word?
- Is composting a meaningful choice, or always the cheap-but-fiddly option?
- How much of the waste-regulation text belongs in the game at all?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every death shows its severity, deadline hours and days since death.
- [ ] Each method shows its cost, availability and required resource.
- [ ] One disposal clears the clock and a second attempt is refused without a double charge.
- [ ] The compounding ledger states whether it is active in this ruleset and shows each fine.
- [ ] A dead animal cannot reach any sale outlet.
- [ ] An inspection shows its finding, fine and response action.
- [ ] An unpublished pathogen outcome or hidden inspection result shows an honest unavailable state.
- [ ] No raw tool name, JSON or disposal code appears on the sheet; the method is a labelled row.
- [ ] Head is a bounded whole number with a unit and default, and cost and hours update beside it.
- [ ] An unavailable method is disabled with its visible reason, and an unpublished deadline reads "not published", never 0 hours.
- [ ] The review shows cost, hours, pathogen risk and resource need before confirm, and ends in an in-dialog receipt.
- [ ] At 360 px the method comparison has no horizontal overflow, axe is serious/critical clean, and Escape returns focus to the deadstock card.

## Core dependencies (out of scope)

- Deadstock deadlines, severity, late fines, compounding charges and caps are engine rules (`livestock-husbandry.ts:1443-1658`); the UI displays their results.
- Disposal methods, pathogen introduction and disease progression are engine models; burial is not implemented.
- Waste duties, inspection sampling and notice fines are engine authority (`waste-system.ts:649-905`).
- When the engine publishes no compounding state or inspection preview, the UI must say so plainly instead of estimating one.
