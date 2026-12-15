# Drought pasture failure livestock farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/28-drought-pasture-failure-livestock-farmer.md`. Focus: the Guided Farm experience of a declared drought - pasture withering, water demand rising, reserves draining, and disaster aid as a bridge.

## Player fantasy

The rain stops and the grass stops growing, and the herd keeps eating. You want to feel the slow squeeze of a drought as a real rancher does: see the pasture fail, watch the water bill climb, decide how deep to draw on reserves, and know whether the aid program will carry you - or whether you must sell animals.

## Goals

- **See the drought coming**: the event status, pasture growth trend, water demand and feed and water cover on one card, before the herd is short.
- **Understand the raised demand**: the drought per-head water multiplier is shown as a line, so the jump from normal demand is explained.
- **Watch pasture fail**: growing-season status and paddock growth are shown as a falling supply, with the grazing days remaining.
- **Manage reserves with intent**: cover days per feed and water, a drawdown plan, and mortality settled and named when it happens.
- **Use disaster aid honestly**: eligibility, deadline, expected payout and the settlement are all visible, with an honest pending state.
- **Learn the drought**: a season recap that shows what the drought cost and what aid and planning recovered.

## Where it appears

- **Guided Farm:** the Animals desk drought banner, the Pasture and Water cards, the Feed reserves panel, the Disaster aid panel, Drought event cards, and the season recap.
- **Manual:** the herd, grazing and disaster-aid forms with paddock and program pickers - brief.
- **AI cockpit:** the herd view with drought status, demand and aid state, calls made and rejected with reason - brief.

## Core loop

1. **Notice** the drought banner, the falling pasture growth and the rising water demand.
2. **Choose** to draw on reserves, reduce the herd, move to a better paddock, or apply for aid.
3. **Confirm** after a preview of cost, cover gained and expected outcome.
4. **See** the settled reserves, pasture and aid status next day.
5. **Plan** the next week from the journal and the remaining cover.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the drought | Drought banner | - | Event status, water multiplier, pasture growth and cover |
| Draw reserves | Feed reserves > Allocate | Feed, herd, amount | Reserves fall; cover days update |
| Apply for aid | Disaster aid panel > Apply | Program, documents | Eligibility checked; application submitted with a deadline |
| Reduce stock | Herd card > Sell | Herd, animals, channel | Herd size falls; demand and feed pressure fall |
| Move stock | Pasture card > Move | Herd, paddock | Grazing growth checked; the herd moves |
| Review the drought | Season recap > Drought | - | Cost, aid received and herd change |

- Reserve allocation takes feed and herd pickers and an amount bounded by the reserve on hand, defaulting to the cover gap; the aid application is a program picker with its deadline, and stock reduction takes a herd picker, a count bounded by the herd and a channel select.
- Every dialog shows the current cover in days beside the amount, and the paddock move lists only paddocks above the growth threshold.

## Screens and panels

- **Drought banner:** "Drought declared - day 12" with the event flag, the per-head water multiplier as a line, and the end condition if known.
- **Pasture card:** growing-season on/off, average growth per paddock with a 30-day sparkline, and estimated grazing days left.
- **Water card:** source, demand per head, the drought multiplier line, and days of water cover.
- **Feed reserves panel:** feed and water cover in days with daily draw, and a "drawdown plan" row.
- **Disaster aid panel:** programs with eligibility yes/no and why, the application deadline, expected payout as an estimate, and the settlement state (submitted, pending, paid, rejected).
- **Drought event card:** what changed today and the herd consequence.
- **Empty state:** "No drought declared. The pasture and water cards show normal growth and demand."

## Feedback and consequences

- **Before commitment**: reserves before and after, cover days gained, the aid payout as a labeled estimate, and the herd size change if selling.
- **After commitment**: journal lines naming the day, the action and the settled result; cash and inventory deltas; aid status changes.
- **Warnings**: cover below seven days, pasture growth near zero, a drought multiplier not yet reflected in the water notice, and an aid deadline within three days.
- **Never hide**: the multiplier, the aid pending state, or a death caused by feed or water shortage - it is named with its cause.
- **Receipt:** a reserve draw receipt shows cover before → after in days and restates the daily draw; an aid receipt keeps the program, the submitted date, the pending state and the expected settlement date; a sale receipt shows head sold, cash and the new water demand.
- **The deal before commitment:** the sell preview shows head, cash and the resulting cover days, and the aid estimate is labelled an estimate with its pending state before applying.

## Progression and unlocks

- **New player:** one herd, the drought banner and reserve drawing through a short dry spell.
- **Mid game:** pasture failure, stock reduction and the first aid application.
- **Later:** a long drought with overlapping aid programs and the recap comparing outcomes.

## Failure and recovery

- "This program is not open for applications: the deadline was day 40." -> the panel shows the next program and its window.
- "The herd cannot be moved: this paddock's growth is below the threshold." -> the pasture card lists better paddocks.
- "Aid was applied for but is pending review. No payout has settled yet." -> the status row stays visible with the expected date.
- Every refusal stays in the journal with its reason and the next valid action.

## Workers and automation

- Feeding, water hauling and moving stock are work orders with a crew and a phase; the drought banner shows which are queued and what waits.
- Reserve allocation can be planned ahead; the plan chip shows the day and the condition that would cancel it.

## Accessibility and comfort

- Keyboard path: drought banner -> pasture or reserves card -> action dialog -> confirm; focus returns to the banner.
- Status uses words and icons ("drought", "aid pending"), not only brown or amber.
- mm, kg, L, days and currency with tabular figures; estimates are marked.
- Reduced motion: sparklines snap to their latest value; dust and heat haze are decorative and can be off.
- Plain words: "growing season", "cover days", "per-head demand" and "disaster aid" are explained once.
- At 360 px the drought banner, pasture card and aid panel stack in one column with no horizontal overflow; Apply, Draw and Sell are 44 px targets.
- Axe clean on the Animals desk with the aid panel open; status names ("drought", "aid pending") match their visible text and never rely on colour alone.

## Player mental model and learnability

- **Prerequisites:** plants need water to grow, animals need feed and water, and drought makes both scarce.
- **Likely misconception:** that the herd's water need is fixed - students will miss that drought raises demand per head. The multiplier line on the water card exists to show the jump.
- **First success:** drawing reserves and applying for aid before the herd is short, and seeing cover climb.
- **Teaching order:** drought status -> raised water demand -> pasture failure -> reserves -> stock reduction -> aid, by doing through one dry spell.
- **Safe practice:** Practice mode; aid applications are previewed and a stock sale is confirmed with a ticket.

## Usability risks

- **The water-shortfall notice ignores the drought multiplier** - prevention: the notice uses the same demand figure as the water card, labeled with its source; recovery: the detail shows the calculation and flags any place the multiplier is not applied.
- **The herd status uses a regime-only drought reading** - prevention: one drought status with a source label; recovery: the summary explains any difference from the observed pasture state.
- **Aid is assumed to save the herd** - prevention: payout is labeled an estimate and the pending state is explicit; recovery: the panel shows what happens if it is rejected.
- **A drought death is blamed on disease** - prevention: the mortality line names feed or water shortage; recovery: the history attributes each loss.
- **The aid button is disabled with no reason** - prevention: an ineligible program says "deadline passed" or "documents missing" on its row; recovery: the panel points to the next open program and its window.
- **A pending payout is read as paid** - prevention: the settlement state is a word ("pending") beside the estimate, never a settled amount; recovery: the status row keeps the expected date and the path if it is rejected.

## Emotional experience and pacing

- **Before:** uneasy watching - no rain and a falling grass line.
- **During:** a tightening decision space as cover falls, with aid paperwork as a real, mundane hope.
- **After:** exhaustion and relief if the herd holds, a heavy honesty if stock had to go.
- **Peak and ending:** the peak is the day aid settles or the rain returns; the ending is the recap. Remove false optimism: never show a payout that has not settled.

## Juice and feedback moments

- **Drought declared** (level 1): the banner appears with the multiplier line and the pasture sparkline flattening; reduced motion: banner and values in place; sound: none.
- **Reserves update** (level 2): the cover bar settles and the daily draw is restated; reduced motion: final values; sound: none.
- **Aid settles** (level 3): the payout row locks to its settled amount with a receipt, once; reduced motion: static receipt; sound: a soft, single chime, opt-in.

## Open questions

- Should the aid payout be forecast before applying, and how wide should that range be?
- Is the drought's end condition something the player should know or discover?
- When should the game push stock reduction as a suggestion rather than leave it to the player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The drought banner shows event status, the per-head water multiplier and pasture state together.
- [ ] Pasture failure is visible as falling growth with grazing days remaining.
- [ ] Feed and water cover in days are shown and update after every draw or sale.
- [ ] Aid eligibility, deadline and payout state (estimate, pending, paid, rejected) are shown distinctly.
- [ ] A drought-driven death names feed or water shortage as its cause.
- [ ] The water-shortfall notice reflects the drought multiplier or states that it is not applied.
- [ ] Feed, herd, paddock and aid program are pickers; the draw amount is bounded by the reserve and defaults to the cover gap.
- [ ] Cover days before → after appear in every draw, move and sale preview, and on the receipt.
- [ ] Aid shows estimate, pending, paid and rejected as distinct states with dates - never a payout that has not settled.
- [ ] The Animals desk at 360 px has no horizontal overflow, and the aid, draw and sale actions are 44 px targets.
- [ ] Axe reports no serious or critical violations with the aid panel open.

## Core dependencies (out of scope)

- The drought event flag, per-head demand multiplier, pasture growth, reserve cover and mortality are engine behavior; the UI displays them.
- The nightly herd pass owns consumption and deaths; the UI previews and reports.
- Disaster-aid eligibility and payout are engine settlement; the UI shows the state and never invents a number.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
