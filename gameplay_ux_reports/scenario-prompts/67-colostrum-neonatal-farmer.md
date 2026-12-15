# Colostrum and neonatal care - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/67-colostrum-neonatal-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk reports newborns, bedding and cold-wet risk, the mineral panel is a careful read-only copper/withdrawal/sale-gate projection, and Guided actions exist for colostrum feeding, birth assistance and copper assessment, but there is no newborn tray with the colostrum window, reserve or fed/missed counts, no mineral dosing flow with a pre-dose risk band, and no season survival summary.

## What the prompt asks for

- **See the window coming:** due births, calving dates, dystocia risk, newborns, colostrum reserve and days left in the window, before it closes.
- **Hit every window:** feed colostrum to the right herd and calves, in litres, inside two days, consuming the reserve and recording fed and missed calves.
- **Correct minerals honestly:** read deficiency flags, dose from real inventory lots, and see the flags actually clear.
- **Keep copper safe:** know which product is for which species, see the risk before dosing, and live with toxicity, vet cost, deaths and a 28-day withdrawal.
- **Resolve difficult births:** call for a jack, a vet or a section with visible fees and outcomes for dam and calf.
- **Account for survival to weaning:** births, colostrum coverage, neonatal deaths, head and value, sale eligibility.
- **Compare outcomes:** timely, missed, poisoned and unassisted births by surviving head, treatment cost, withdrawals, cash and NAV.
- A partial feed is labelled partial before it is confirmed; a missing reserve shows "not published", never 0 L.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Newborn tray with species, dam, hours left, fed state, Feed button | partial | partial | no | Only a newborn count row (`animals-desk.tsx:1290-1292`); the engine has window, reserve, fed and missed (`livestock-nutrition.ts:388-410`) but only newborns is projected (`observe-views.ts:4227-4252`) |
| Colostrum card: reserve gauge, two-day countdown, calves waiting | no | partial | no | `give_colostrum` returns the status (`registry-livestock-followups.ts:919-975`); no desk readout |
| Feed sheet: litres per calf, calves by name, reserve after, cost, hours left | partial | partial | no | Guided action with `calves` and `litres` (`action-catalog.ts:429-441`); generic dialog, no reserve-after or hours |
| Partial feed labelled before confirm | no | no | no | The engine decides partials (`livestock-nutrition.ts:498-538`); the dialog cannot preview them |
| Minerals card: flags with source and age, lots, dose, Night result | partial | partial | no | Read-only panel (`animals-desk.tsx:704-858`); flags have no provenance and the panel says so (`:848-851`); no Guided dose action |
| Copper risk band before a dose, with reason | partial | partial | no | `assess_copper_risk` action (`action-catalog.ts:529-538`; `w3-read-tools.ts:540-605`); the band is read-only and separate from the dose dialog |
| Copper toxicity outcome: vet cost, deaths, withdrawal | partial | partial | no | Withdrawal chip and sale gate (`animals-desk.tsx:809-850`); `COPPER_TOXICITY` outcome headline (`outcome-banner.tsx:102-105`) |
| Calving card: dam, risk, three assist methods with fees and outcomes | partial | partial | no | Assist action (`action-catalog.ts:442-450`); fees $30/$120/$350 (`livestock-ration.ts:1331-1335`); no card or risk readout |
| Withdrawals board | partial | partial | no | `TreatmentClockList` (`animals-desk.tsx:862-885`) and copper withdrawal (`:809-827`) |
| Survival summary: births, fed, missed, dead, weaned | no | no | no | No herd survival section in `season-recap.ts:105-195` |
| Honest "no cash posted for colostrum" | no | no | no | Nothing states the cash trace either way |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- No newborn tray: the desk shows a head count (`animals-desk.tsx:1290-1292`), so a calf cannot be fed by name and a missed calf cannot stay visible with its reason.
- The colostrum status - window open, reserve litres, calves fed, calves missed, age in days - exists (`livestock-nutrition.ts:388-410`) but only `newborns` is projected (`observe-views.ts:4227-4252`).
- The feed dialog has no preview of litres per calf, calves covered, reserve after, cost or hours left; partial feeding is discovered in the result.
- No Guided mineral dose: `manage_livestock action=minerals` is a specialist tool, and the mineral panel is explicitly read-only (`animals-desk.tsx:853-857`).
- Deficiency flags carry no source or age, and the panel says the engine publishes none (`animals-desk.tsx:848-851`); the Night clearing result has no history.
- Copper risk lives in a separate read-only action; the dose dialog neither shows the band nor restates the withdrawal risk.
- No calving card: the reproduction timeline shows a due day (`animals-desk.tsx:594-626`) but not the dystocia risk or the fees and outcomes of jack, vet and section.
- Dystocia risk is computed in the assist handler (`registry-livestock-husbandry.ts:801-809`) but not projected to the desk.
- No season summary of births, colostrum coverage, neonatal deaths and sale eligibility; the recap has a herd-value row only (`season-recap.ts:163-174`).
- Nothing tells the player whether a colostrum feed posted cash; the engine records no ledger entry, but the UI is silent, not explicit.

## Proposed UX

- **Newborn tray (top of the Animals desk):** one row per newborn with species, dam, hours left in the window as text first ("31 h left"), colostrum fed or not, and a primary Feed button; a missed calf stays with "window closed" and the reason.
- **Colostrum card:** reserve litres as a gauge, the two-day window as a countdown, calves waiting, and a feed sheet with litres per calf (bounded stepper, 0.5 L step, reserve as max), calves multi-selected from the tray, reserve after and a partial-feed warning before Confirm.
- **Minerals card:** deficiency flags with source and age (or "source not published"), inventory lots with kg, a recommended dose, and the Night result ("flag cleared" or "still low") with its timestamp.
- **Copper card:** species and product selector, a risk band (safe, caution, toxic) with the reason, and a confirm that restates the withdrawal if toxicity occurs; the band is read-only until the dose is confirmed.
- **Calving card:** the dam, the risk readout, three assist methods with fees ($30 jack, $120 vet, $350 section) and expected outcomes, and a post-birth summary.
- **Health board:** withdrawal chips with release day and the sale outlets they block.
- **Season summary:** births, fed, missed, dead, weaned, head and value.
- **Primary flow:** tray -> pick a calf -> feed sheet (litres, calves, reserve after) -> Confirm -> fed marker and receipt -> minerals flag -> dose from a lot -> Night clears or not -> copper band -> confirm -> withdrawal -> weaning tally.
- **Empty state:** "No newborns right now. When a calf is born it appears here with two days to feed colostrum."

## Data and server needs

- Project the full colostrum status (window, reserve litres, calves fed, calves missed, newborn list, age days) into the herd view (`livestock-nutrition.ts:388-410`).
- Project the calving due day, dystocia risk inputs and assist fees into the breeding section (`registry-livestock-husbandry.ts:801-821`).
- Project mineral flag provenance and the Night clearing timestamp, or an explicit unavailable contract (`animals-desk.tsx:848-851`).
- Include the copper assessment in the dose preview so the band appears before commitment (`w3-read-tools.ts:540-605`).
- Extend `PreviewResult.details` for colostrum and assist with calves covered, reserve after, partial flag, fee and dam/calf outcome bands.
- Project a cash-trace statement for colostrum; until the CN-D gap closes, the card says "no cash posted for colostrum".
- Project season aggregates (births, coverage, neonatal deaths, weaned head and value) from engine scoring.
- Keep mortality inputs and the copper curve engine-owned; the UI shows their outputs, never its own estimate.

## Accessibility

- Keyboard: tray rows are focusable, the feed sheet traps focus and restores it (`action-dialog.tsx:137`, `:225-228`).
- No colour-only risk: the copper band, window state and withdrawal each carry an icon and a word (`animals-desk.tsx:788-800`, `:809-827`).
- Units everywhere: litres, calves, kg, days and cents, with tabular figures.
- The countdown is text first ("31 h left"), with a bar second.
- Reduced motion removes the countdown pulse; sound is opt-in.
- 8th-grade copy; colostrum, passive transfer, dystocia and copper toxicity explained on first use - colostrum is in the glossary (`glossary.ts:181-184`), the rest are not.
- At 360 px the feed sheet stacks litres, calves and reserve without horizontal scroll, Confirm meets 44 px, and the tray keeps one newborn per row with the hours-left text visible.
- Axe serious/critical clean on the newborn tray and the feed sheet; the copper risk band's accessible name reads its band word and reason ("caution - cattle mineral to sheep"), matching the visible band.

## Player mental model and learnability

- **Prerequisites:** a newborn needs first milk; a dam can be short of minerals; too much copper is poison; a birth can need help.
- **Likely misconception:** "Colostrum is just the first milking - any amount at any time works." The window is two days and the amount matters. The card shows hours left and litres per calf, and marks partial feeds as partial.
- **First success:** feeding colostrum to the first calf inside the window and seeing it marked fed.
- **Teaching order:** the tray and the window, then a feed, then a missed calf's consequence, then minerals, then copper risk, then assisting a birth, then withdrawals.
- **Safe practice:** practice herd; copper assessment is read-only before any dose; a feed can be undone only if the window still allows it, and the card says so.

## Usability risks

- **The window is missed because the tray was not checked** - prevention: a persistent badge with hours left and a sort by urgency (`livestock-nutrition.ts:388-410`); recovery: a missed calf card with the survival effect and what was learned.
- **Colostrum is fed to the wrong calves or herd** - prevention: the feed sheet names each calf and dam; recovery: counts are per calf, not a single total.
- **Sheep are dosed with cattle mineral** - prevention: the product selector filters by species and the risk band appears before Confirm (`w3-read-tools.ts:540-605`); recovery: the copper card explains the outcome and the withdrawal.
- **Trust risk - minerals clear a flag the engine did not actually correct** - prevention: flags show only engine state changes with a Night timestamp; recovery: the flag history shows who changed it and when.
- **A disabled Feed with no visible reason** - prevention: when the reserve is empty or the window has closed, the reason and the alternative (buy replacer, feed another dam's reserve) sit on the button; recovery: the button opens the reserve source.
- **A missing reserve value is read as zero litres** - prevention: "reserve not published" with the last reading's time, never 0 L; recovery: the next milking updates it.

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

- The colostrum window length, reserve consumption, mortality inputs, mineral balancing, copper assessment and 100-head attribution cap, dystocia risk and withdrawal persistence are engine-owned (`livestock-nutrition.ts:388-608`, `livestock-ration.ts:1331-1335`); the UI displays their results.
- Whether colostrum feeding posts a ledger entry and consumes a replacer lot (CN-D) is an engine gap; until it is closed the UI shows "no cash trace" rather than a made-up price.
- Mineral flag provenance and the Night clearing history are engine gaps; the UI says so plainly today.
- Season survival aggregates and NAV treatment are engine scoring truth.
