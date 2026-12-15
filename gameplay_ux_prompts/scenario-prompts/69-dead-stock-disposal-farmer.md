# Dead-stock and disposal farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/69-dead-stock-disposal-farmer.md`. Focus: the Guided Farm experience of mortality records, disposal choices and deadline discipline over a full season.

## Player fantasy

You are the person who handles the hard part. An animal dies, and you do not look away: you log it, choose a lawful method, and clear the clock before it compounds. The fantasy is dignity plus competence - a clean farm, a quiet conscience, and no nasty surprise on the ledger.

## Goals

- **See every death**: species, head, severity, the deadline clock and the days since death in one card.
- **Choose a method honestly**: renderer, compost, or burial, with cost, availability and risk shown.
- **Beat the deadline**: dispose within the severity-scaled 24-72 hour window and avoid late fines.
- **Understand compounding**: what happens when a carcass waits - fines, a cap, complaints and outbreak risk - and whether it is active in this ruleset.
- **Protect the herd**: disposal method and hygiene feed disease introduction, and deadstock must never reach a sale.
- **Pass inspection**: waste duties, sampling, notices and fines, with the next action clear.

## Where it appears

- **Guided Farm:** an Animals desk with a Mortality tab; a deadstock card with the deadline clock; a disposal dialog; a method comparison; a waste-status panel; an inspection notice; a compounding ledger; suggestion cards and journal/inbox lines.
- **Manual:** the predation, animal-care and operations tool group with entity pickers and schema-driven forms - brief here.
- **AI cockpit:** a mortality view of disposal calls, clock state and rejected action codes - brief here.

## Core loop

1. **Notice** the deadstock card: head count, species, severity, hours remaining, available methods, and any active fine or complaint.
2. **Choose** a method - renderer pickup, compost, or burial - or read the waste status first.
3. **Confirm** after a preview that names cost, deadline remaining, pathogen risk and the capacity the method needs.
4. **See** the clock clear, the cash post, and the journal record the method and the head.
5. **Plan** bedding, pickup or inspection readiness before the next death, with the season summary as the long view.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read mortality | Animals desk > Mortality | Herd | Deaths, undisposed head, severity, deadline hours and the enabling action |
| Dispose by renderer | Deadstock card > Dispose > Renderer | Head, pickup | A pickup cost, the clock cleared and a record |
| Dispose by compost | Deadstock card > Dispose > Compost | Head, bedding | A cheaper method that needs fresh bedding and clears the clock |
| Dispose by burial | Deadstock card > Dispose > Burial | Head, site | A site-limited method with its own cost and risk |
| Read waste status | Animals desk > Waste | - | Deadlines, notices, fines and the next inspection date |
| Respond to inspection | Waste notice > Respond | Notice | A reply with sampling, a fine, or a clean outcome |
| Choose the method | Disposal dialog > Method | Deadstock, method | Method rows for renderer, compost and burial; each names cost, pathogen risk and the bedding or site it needs, and an unavailable row is disabled with its reason |
| Set the head | Disposal dialog > Head | Deadstock, head | A bounded whole-number stepper (1 to undisposed head, default all) with the unit "head", the cost and the hours remaining shown beside it |

## Screens and panels

- **Deadstock card (always visible):** species, head, severity word, a countdown in hours, days since death, method availability and the one enabling verb.
- **Method comparison:** renderer, compost and burial in rows with cost, availability, pathogen risk and what each needs (bedding, a registered site).
- **Deadline clock:** a ring or bar with the remaining hours, the deadline source, and a warning band at 24 and 6 hours.
- **Compounding ledger:** each late day, its fine, the cap, and a plain sentence on what is driving it - with an "active in this ruleset" label.
- **Waste panel:** duty rows, inspection history, notices and the next scheduled collection.
- **Inspection notice:** the finding, the evidence, the fine or clean result, and the response action.
- **Empty state:** "No mortality recorded. Deaths appear here with their disposal clock as soon as they are logged."

## Feedback and consequences

- **Before commitment:** method cost, remaining hours, pathogen risk, the bedding or site requirement, and the fine avoided.
- **After commitment:** the clock clears, cash posts once, and the journal line names the method in plain language.
- **Warnings:** under 24 hours, under 6 hours, compounding active, a neighbour complaint, an outbreak risk, and a method that is unavailable.
- **Never hide:** whether compounding is active in this ruleset, the late fine, the pathogen risk of a method, or the fact that a burial site is limited.
- **In-dialog receipt:** a confirmed disposal stays in the dialog as a receipt - seal, method, head, total cost, the clock cleared, the fine avoided or posted, and the record reference in plain words - dismissed by the player.
- **Deal before commitment:** the review stage puts cost, hours remaining, pathogen risk, the bedding or site need and the fine avoided on one screen, and Back keeps the chosen method instead of resetting it.

## Progression and unlocks

- **New player:** one death and one method; "See the clock" -> "Choose a method" -> "Clear the deadline".
- **Mid game:** compost with bedding, multiple deaths, the waste panel.
- **Later:** outbreak disposal, inspection readiness, and a season summary of methods, fines and disease.

## Failure and recovery

- "This animal has waited 30 hours. The deadline was 24." -> Show the fine and the fastest available method.
- "Compost is unavailable - no fresh bedding." -> Link to the bedding task or choose the renderer.
- "Burial is not available on this farm." -> The method row is disabled with the reason.
- "This disposal record is already complete." -> Link to the record instead of charging again.
- "A waste inspection is due and the duty log is short." -> Open the waste panel with the missing rows.
- Every rejection stays in the journal with a plain code and the next valid action.

## Workers and automation

- Disposal is an assignable work order; the crew panel shows who handles it and what waits when nobody is free.
- A renderer pickup is a scheduled external service with a window; the card shows the next slot.
- Reminders for bedding and waste duties appear as chores; the player still confirms every disposal.

## Accessibility and comfort

- Full keyboard path: map -> Animals desk -> Mortality tab -> deadstock card -> disposal dialog -> confirm; focus is trapped and restored.
- Severity, deadline and method state carry an icon and a word, never color alone.
- Units always: head, hours, days, $ and $/head; tabular figures for counts and money.
- The deadline clock has a text equivalent and a reduced-motion mode.
- Reduced motion removes the ring animation; the remaining hours are always text. Sound is opt-in.
- 8th-grade copy; "renderer", "compost" and "compounding" are explained plainly.
- At 360 px the method comparison stacks to one column with no horizontal overflow, and method rows and the head stepper keep 44 px targets.
- Axe reports no serious or critical violations with the disposal dialog open; the deadline clock's accessible name states the remaining hours instead of relying on the ring.

## Player mental model and learnability

- **Prerequisites:** the student knows animals die, that carcasses can carry disease, and that rules exist about disposal.
- **Likely misconception:** that a carcass can wait, and that any method is fine anywhere. The clock, the method availability and the pathogen risk must correct both.
- **First success:** clearing a deadline with hours to spare and seeing the fine line stay at zero.
- **Teaching order:** see the clock -> choose a method -> clear it -> read compounding -> protect the herd -> pass inspection.
- **Safe practice:** practice mode with a single death; the method choice is previewed; a late disposal is a cost, not a permanent loss.

## Usability risks

- **The deadline is missed silently** - prevention: the card is in the daily view and the clock has warning bands; recovery: the fine and the fastest method are one click away.
- **The compounding gate is invisible** - prevention: the ledger says whether compounding is active in this ruleset or "not active here"; recovery: the ruleset explanation is linked.
- **A method looks available but needs a resource** - prevention: the method row shows bedding or site state before the dialog; recovery: the link to the missing resource.
- **A fine is read as the only cost** - prevention: show pathogen risk and herd health alongside the money; recovery: the outbreak card explains the consequence.
- **An unavailable method is disabled with no visible reason** - prevention: the burial and compost rows name the missing site or bedding on the row itself; recovery: the row links to the bedding task or the site explanation.
- **A missing deadline reads as zero hours** - prevention: when the engine does not publish a deadline, the card says "deadline not published", never "0 h"; recovery: the waste panel explains the ruleset and the next collection.

## Emotional experience and pacing

- **Before:** solemn attention - this is the least glamorous job on the farm.
- **During:** a quiet urgency - choose well, act fast.
- **After:** relief when the clock clears; resolve when a fine posts.
- **Peak and ending:** the peak is an outbreak avoided because disposal was prompt; the ending is the season waste report. Remove shame: the game should never scold a player for a death, only inform and help.

## Juice and feedback moments

- **Clock cleared** (level 2): the countdown settles to "disposed" and the fine line stays at zero; reduced motion: static state; sound: one low, clean tone, opt-in.
- **Late fine posts** (level 2): the ledger line lands with its day and cause; reduced motion: static line; sound: a dull thud, opt-in.
- **Outbreak risk falls** (level 1): the herd risk chip eases after disposal and hygiene; reduced motion: static chip; sound: none.
- **Inspection passes** (level 3): the notice settles on a clean result with the evidence rows; reduced motion: final notice; sound: a quiet stamp, opt-in.

## Open questions

- Should the player ever see the pathogen roll, or only the risk word?
- Is composting a meaningful choice, or always the cheap-but-fiddly option?
- How much of the waste-regulation text belongs in the game at all?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every death shows its severity, deadline hours and days since death.
- [ ] Each method shows its cost, availability and required resource.
- [ ] One disposal clears the clock and a second attempt is refused without a double charge.
- [ ] The compounding ledger states whether it is active in this ruleset and shows each fine.
- [ ] A dead animal cannot reach any sale outlet.
- [ ] An inspection shows its finding, fine and response action.
- [ ] Any value the engine does not publish - a future pathogen outcome, a hidden inspection result - shows an honest unavailable state.
- [ ] No raw tool name, JSON or disposal code appears on the disposal dialog; the method is a labelled row, not a typed code.
- [ ] Head is a bounded whole number with its unit and default, and the cost and hours remaining update beside it.
- [ ] An unavailable method is disabled with its visible reason, and an unpublished deadline reads "not published", never 0 hours.
- [ ] The review stage shows cost, hours remaining, pathogen risk and resource need before confirm, and the confirm ends in an in-dialog receipt.
- [ ] At 360 px the method comparison has no horizontal overflow, axe is serious/critical clean, and Escape closes with focus returned to the deadstock card.

## Core dependencies (out of scope)

- Deadstock deadlines, late fines, compounding charges and caps are engine rules; the UI displays their results.
- Disposal methods, pathogen introduction and disease progression are engine models.
- Waste duties, inspection sampling and notice fines are engine authority.
- If the engine does not publish a compounding state or an inspection preview, the UI says so plainly instead of estimating one.
