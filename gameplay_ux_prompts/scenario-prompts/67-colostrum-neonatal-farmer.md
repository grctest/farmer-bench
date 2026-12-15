# Colostrum-and-neonatal farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/67-colostrum-neonatal-farmer.md`. Focus: the Guided Farm experience of the first hours of a newborn's life.

## Player fantasy

Everything is decided in the first two days. You are the person who finds the newborn in time, gets good colostrum into it before the window closes, corrects what the dam was short of, and knows when copper has turned from medicine into poison. The fantasy is a calving season where the lantern is always on when it needs to be.

## Goals

- **See the window coming**: due births, calving dates, dystocia risk, newborns, colostrum reserve and days left in the window - all before the window closes.
- **Hit every window**: feed colostrum to the right herd and calves, in litres, inside two days, consuming the reserve and recording fed and missed calves.
- **Correct minerals honestly**: read deficiency flags, dose balanced minerals from real inventory lots, and see the flags actually clear.
- **Keep copper safe**: know which product is for which species, see the risk before dosing, and live with toxicity, vet cost, deaths and a 28-day withdrawal when it goes wrong.
- **Resolve difficult births**: call for a jack, a vet or a section with visible fees and outcomes for dam and calf.
- **Account for survival to weaning**: births, colostrum coverage, neonatal deaths, head and value, and sale eligibility.
- **Compare outcomes**: timely, missed, poisoned and unassisted births by surviving productive head, treatment cost, withdrawals, cash and NAV.

## Where it appears

- **Guided Farm:** the Animals desk with a newborn tray; the colostrum card (reserve litres, window countdown, calves waiting); the Minerals card; the copper-risk card; the calving-assist card; the health board; the season summary.
- **Manual:** livestock and foundation tool groups - brief here: `give_colostrum`, `manage_livestock action=colostrum|minerals|assist_birth`, `get_herd_status`, `get_observation` with herd and lot pickers.
- **AI cockpit:** a job view of colostrum and mineral calls, Night deltas, and rejected-call codes - brief here.

## Core loop

1. **Notice** the newborn tray: a calf born, hours left in the window, colostrum in reserve, any flag on the dam.
2. **Choose**: feed colostrum, dose minerals, assess copper, assist the birth.
3. **Confirm** after a preview of litres, calves covered, reserve after, cost, and risk.
4. **See** the result: fed or missed counts, flag changes, health and head deltas, a journal line.
5. **Plan** the next check - the window closes in two days, so the tray sorts by hours remaining.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the newborn state | Animals desk | Herd | Due births, newborns, colostrum reserve and window, flags |
| Give colostrum | Colostrum card | Herd, litres, calves | Consumes reserve, marks calves fed, affects survival |
| Dose minerals | Minerals card | Product lot, kg | Debits inventory, balances deficiencies on the Night |
| Assess copper risk | Copper card | Herd, product, dose | Read-only risk band before committing |
| Assist a birth | Calving card | Herd, jack/vet/section | Posts a fee, resolves dam and calf outcomes |
| Review withdrawals | Health board | Herd | Active copper/treatment withdrawal and release day |
| Check survival | Season summary | Herd | Births, fed, missed, dead, weaned |
| Review a colostrum feed | Feed sheet > Review | Herd, litres, calves | Reads back litres per calf, calves covered and by name, reserve after, cost or "no cash posted", and the window hours left; litres are a bounded stepper (0.5 L step, reserve as max) and calves are a multi-select from the newborn tray, never typed ids |

## Screens and panels

- **Newborn tray:** one row per newborn with species, dam, hours left, colostrum fed or not, and a primary "Feed" button; a missed calf stays visible with "window closed" and the reason.
- **Colostrum card:** reserve litres as a gauge, the two-day window as a countdown, calves waiting, and a feed sheet showing litres per calf and reserve after.
- **Minerals card:** deficiency flags with source and age, inventory lots with kg, recommended dose, and the Night result ("flag cleared" or "still low").
- **Copper card:** species and product selector, a risk band (safe, caution, toxic) with the reason, and a confirm that restates the withdrawal if toxicity occurs.
- **Calving card:** the dam, the risk readout, the three assist methods with fees and expected outcomes, and a post-birth summary.
- **Empty state:** "No newborns right now. When a calf is born it appears here with two days to feed colostrum."

## Feedback and consequences

- **Before commitment:** litres and calves covered, reserve after feeding, mineral kg and cost, copper risk band and possible withdrawal, assist fee and risk.
- **After commitment:** fed or missed counts, flag changes, health and head deltas, a fee line, and a withdrawal chip when it applies.
- **Warnings:** window closing in twelve hours, calf born but no colostrum recorded, copper risk caution, dam condition low, withdrawal active on a sale.
- **Never hide:** the reserve consumed, the calves not covered, the cost of a colostrum feeding, or the withdrawal day. If the engine has no cash trace for colostrum (CN-D), the card must say "no cash posted for colostrum" rather than show an invented cost.
- **Receipt in the sheet:** after feeding, the sheet keeps the receipt - calf names, litres each, reserve before -> after, fed versus missed counts, and the window state - until dismissed, with "feed the next calf" as the next step.
- **The deal before the commitment:** litres per calf, calves covered, reserve after and hours left share one block above Confirm; a partial feed is labelled partial before it is confirmed, not after.

## Progression and unlocks

- **New player:** one calving, the newborn tray, and the first colostrum feed.
- **Mid game:** minerals and copper cards after the first deficiency; assist methods after the first difficult birth.
- **Later:** multiple species, withdrawal management, and a season-level survival comparison.

## Failure and recovery

- "The colostrum window for calf #2 closed yesterday." -> the tray shows whether partial feeding counts and what the survival effect was; never a silent miss.
- "You dosed cattle mineral to sheep. Copper toxicity is likely." -> the risk card explains it before the dose; after it, the health board shows the vet cost, deaths and the 28-day withdrawal.
- "There is no colostrum in reserve." -> buy replacer or feed another dam's reserve; the button is on the refusal.
- "This birth needs a section, and you have no vet available." -> the card lists the remaining methods and their risk.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Night checks for births and colostrum windows run automatically, but feeding is a player act unless the herd is set to auto-feed, which is shown as a setting with a cost.
- A vet assist is a work order for a skilled person; the calving card shows who is available.
- The tray never hides a calf because automation handled it - it shows "fed by automation".

## Accessibility and comfort

- Keyboard: tray rows are focusable, the feed sheet traps focus and restores it.
- No colour-only risk: copper band, window state and withdrawal each carry an icon and a word.
- Units everywhere: litres, calves, kg, days, cents.
- The countdown is text first ("31 h left"), with a bar second.
- Reduced motion removes the countdown pulse; sound is opt-in.
- 8th-grade copy; colostrum, passive transfer, dystocia and copper toxicity explained on first use.
- At 360 px the feed sheet stacks litres, calves and reserve without horizontal scroll, the confirm meets 44 px, and the tray keeps one newborn per row with the hours-left text visible.
- Axe serious/critical clean on the newborn tray and the feed sheet; the copper risk band's accessible name reads its band word and reason ("caution - cattle mineral to sheep"), matching the visible band.

## Player mental model and learnability

- **Prerequisites:** a newborn needs first milk; a dam can be short of minerals; too much copper is poison; a birth can need help.
- **Likely misconception:** "Colostrum is just the first milking - any amount at any time works." The window is two days and the amount matters. The card must show hours left and litres per calf, and mark partial feeds as partial.
- **First success:** feeding colostrum to the first calf inside the window and seeing it marked fed.
- **Teaching order:** the tray and the window, then a feed, then a missed calf's consequence, then minerals, then copper risk, then assisting a birth, then withdrawals.
- **Safe practice:** practice herd; copper assessment is read-only before any dose; a feed can be undone only if the window still allows it, and the card says so.

## Usability risks

- **The window is missed because the tray was not checked** - prevention: a persistent badge with hours left and a sort by urgency; recovery: a missed calf card with the survival effect and what was learned.
- **Colostrum is fed to the wrong calves or herd** - prevention: the feed sheet names each calf and dam; recovery: counts are per calf, not a single total.
- **Sheep are dosed with cattle mineral** - prevention: the product selector filters by species and the risk band appears before confirm; recovery: the copper card explains the outcome and the withdrawal.
- **Trust risk: minerals clear a flag the engine did not actually correct** - prevention: flags show only engine state changes with a Night timestamp; recovery: the flag history shows who changed it and when.
- **A disabled Feed with no visible reason** - prevention: when the reserve is empty or the window has closed, the reason and the alternative (buy replacer, feed another dam's reserve) sit on the button; recovery: the button opens the reserve source.
- **A missing reserve value read as zero litres** - prevention: when the engine has not published the reserve, the gauge says "reserve not published" with the last reading's time, never 0 L; recovery: the next milking updates it.

## Emotional experience and pacing

- **Before:** a nervous, hopeful watch on a calving pen.
- **During:** fast, warm urgency inside the window; careful reading at the copper card.
- **After:** relief for a fed calf, a real sting for a missed one, and sober caution after a toxicity.
- **Peak and ending:** the first fully-fed newborn crop is the peak; the weaning tally is the ending. Remove the feeling of a hidden loss: no calf may vanish without a card.

## Juice and feedback moments

- **Colostrum fed** (level 2): the calf row turns from waiting to fed with a short warm glow; reduced motion: static state change; sound: a soft calf call, opt-in.
- **Flag cleared on the Night** (level 2): the mineral row's flag fades out and is replaced by "cleared"; reduced motion: text swap; sound: none.
- **Copper risk band** (level 1): the band appears with its reason as the dose changes; reduced motion: static band; sound: none.
- **Newborn saved from a difficult birth** (level 3): the dam and calf cards settle together on live outcomes; reduced motion: static cards; sound: quiet, no fanfare.

## Open questions

- Should a missed calf be shown as a named individual or a count, at each detail level?
- Is the two-day window best taught by a countdown, a calendar, or a story beat on the first miss?
- Should colostrum feeding post a cash cost, and if so, how is it shown until the engine does?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The newborn tray shows hours left in the window, sorted by urgency, before any calf can be missed silently.
- [ ] A colostrum feed shows litres, calves covered and reserve after, and marks partial feeds as partial.
- [ ] Mineral dosing shows the lot, quantity and cost, and a flag changes only with a Night timestamp.
- [ ] Copper risk is shown read-only before any dose, and a toxic outcome shows vet cost, deaths and the withdrawal.
- [ ] Assist methods show their fees and dam/calf outcomes.
- [ ] Treated newborns and copper outcomes block the correct sale outlets with the release day named.
- [ ] If colostrum has no cash trace, the card says so instead of inventing a cost.
- [ ] The season summary separates technical support from economic viability.
- [ ] Litres are a bounded stepper with a unit and the reserve as max, and calves are picked by name from the tray, never typed ids.
- [ ] The feed sheet keeps its receipt - calf names, litres, reserve before -> after - until dismissed.
- [ ] A partial feed is labelled partial before confirmation, and a closed window states its alternative.
- [ ] A missing reserve shows "not published", never zero litres.
- [ ] At 360 px the tray and feed sheet have no horizontal overflow, and axe reports no serious or critical violation on either.

## Core dependencies (out of scope)

- The colostrum window length, reserve consumption, mortality inputs, mineral balancing, copper assessment and 100-head attribution cap, dystocia risk and withdrawal persistence are engine-owned; the UI displays their results.
- Whether colostrum feeding posts a ledger entry and consumes a replacer lot (CN-D) is an engine gap; until it is closed the UI shows "no cash trace" rather than a made-up price.
