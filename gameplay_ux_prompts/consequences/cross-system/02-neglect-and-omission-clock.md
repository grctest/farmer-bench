# Neglect and omission clock - gameplay UX prompt

> Adapted from `prompts/consequences/cross-system/02-neglect-and-omission-clock.md`. Focus: how a player feels time running out on chores, milkings, service and windows - and sees the debt that a single catch-up cannot erase.

## Player fantasy

You want to run the farm on a rhythm: every animal fed, every machine serviced, every window caught. When you slip, you want the clock to be honest - a visible overdue count, a growing cost, and a clear last chance - so bringing the farm back feels like real work, not a reset button.

## Goals

- **Every clock visible:** last done, due, overdue and the next consequence for feed, water, bedding, vet, milking, service, calibration, harvest window, waste pickup and owner rest.
- **Compounding is legible:** the penalty grows with each missed day and is shown as a bound, not a mystery.
- **No catch-up illusion:** one later chore or a double milking session does not erase the accumulated health, grade or debt penalty.
- **Deadline before loss:** a named deadline and an enabling action appear while the player can still act.
- **Exactly once:** repeating a chore or a fine does not double-heal or double-charge.
- **Carry across the year:** ages, missed sessions, service hours and unpaid fines survive the rollover.
- **Kind, not shaming:** the board teaches the rhythm; it does not scold the student for one bad day.

## Where it appears

- **Guided Farm:** the Today board and Journal Deadlines, the care strip on each herd card, the dairy tank card, the service card on each machine, the waste and dead-stock card, and the owner wellbeing chip.
- **Manual:** the care, milking, maintenance and collection tool groups with entity pickers - brief.
- **AI cockpit:** the day prompt slice with ranked alerts and the calls that skipped or performed each chore - brief.

## Core loop

1. **Notice** the due board: amber rows for today, red rows for overdue, and the consequence of each.
2. **Choose** the most urgent clock, compare its cost with the cost of waiting, and pick the action.
3. **Confirm** the chore, service or collection with its price and its expected effect.
4. **See** the clock reset to "done today", the penalty change and the journal line.
5. **Review** what remains: which debt the action did not erase and which deadline is next.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Feed or water | Herd > Care strip | Herd, quantity | Resets the feed or water clock; frozen water needs thawing first |
| Bed or clean pen | Herd > Home | Pen | Resets the bedding clock and the stale-bed penalty |
| Milk | Dairy card | Session | Records the session; a missed session stays missed |
| Vet or inspect | Herd > Health | Service | Resets the vet clock and posts the fee |
| Service machine | Machine card | Machine, service kind | Resets hours to service; does not rewind wear |
| Calibrate | Machine card | Kind | Clears the calibration overdue flag |
| Catch the window | Field order | Order | Completes inside the window; late coverage stays reduced |
| Collect waste | Waste card | Pickup | Ends the due day; fines already accrued remain |
| Rest | Owner chip | Hours | Clears bounded fatigue, not incident history |

- **Control specificity:** Feed and water take a bounded quantity with a unit chip and a stepper defaulted to the herd's daily need; Rest takes a bounded hour count defaulted to the next full recovery; every row's action is the same shape across clocks.
- **Picker over id:** the herd, pen, machine, tank and order are chosen by name from the farm's own entities, with the clock state shown beside each option; ids stay in a title.
- **Bounds, units and defaults:** quantities in kg or L, time in days or hours, money in dollars - each bounded and tabular; a clock with no published due day says "not scheduled", never 0 days.

## Screens and panels

- **Due board:** one row per clock with entity chip, task, last done, due day, overdue days and the next consequence in plain words.
- **Clock strip on each entity:** small segments for feed, water, bedding, vet, milk, service and calibration, each with its own state.
- **Reserve cover:** feed and water days remaining at the current head count, with the falling-condition trend beside it.
- **Milk tank card:** temperature against the safe maximum, missed pickups, grade and the dump notice when it applies.
- **Service card:** engine hours, hours to service, overdue flag and the current breakdown hazard band.
- **Window countdown:** planting or harvest deadline, the void-coverage factor as a labelled estimate, and the order state.
- **Fine ledger:** each accrued fine with its due event, its day and its cap - never a single lump sum.
- **Owner chip:** fatigue, sleep debt and the slip risk it adds to queued work.
- **Empty state:** "Nothing is due yet. Clocks start when you own an animal, machine, field or contract."

## Feedback and consequences

- **Before commitment:** the action's price, which clock it resets, and which penalty it will *not* erase.
- **After commitment:** the clock resets, the journal line names the task and entity, and the penalty trend updates.
- **Tier warnings:** hunger and thirst tiers, condition trend, tank temperature and breakdown hazard are stated in words, not only colors.
- **Never hide:** an accrued fine, a missed milking count, a cancelled window or the fact that a herd is still neglected after one chore.
- **Duplicate attempts:** "This care task was already claimed today. The second claim does nothing."
- **Deadline floor:** the nearest irreversible deadline always stays visible, even on a busy day.
- **Receipt in the dialog:** the confirm keeps the result on screen - clock reset to day N, penalty change, and the debt that remains - with a "Do another" back to the board.
- **The deal before commitment:** the action's price, the clock it resets and the penalty it will not erase sit beside the confirm button; the compounding cost of waiting one more day is shown as a bounded estimate before the player decides.

## Progression and unlocks

- **New player:** one herd and one clock - feed and water - with the consequence shown before the first miss.
- **Mid game:** multiple clocks per enterprise, milking and service, and the first compounding penalty.
- **Later:** shared crew and machine capacity, waste deadlines and a season of carried debt.
- **Mastery:** the player plans the week around the clocks instead of reacting to red rows.

## Failure and recovery

- "The cows have not been fed today. Condition will start falling tonight." -> Feed.
- "The trough is frozen. Thaw it before the next milking." -> Thaw.
- "This is the third missed milking. Yield is capped and the tank is warm." -> Milk, then check the tank.
- "Service is overdue by 40 hours. Breakdown risk rises with every hour." -> Book service.
- "The planting window is closed. The order was cancelled and coverage is void." -> Replant with a shorter crop.
- "Waste pickup was missed. A notice fine has posted once for this due day." -> Pay and schedule the next pickup.
- "You are exhausted. Queued work is slipping." -> Rest or delegate.
- Every row keeps the entity selected and names the next valid action.

## Workers and automation

- Chores are work orders: the board shows who is assigned, what was skipped and why.
- A paused order names its blocker - machine, operator, weather or capacity - and the resume condition.
- Automation that performs a chore writes the same clock reset as a manual action; automation that skips one leaves the clock running.

## Accessibility and comfort

- Keyboard path: Today board -> row -> action -> confirm, with the row order stable between visits.
- Clock state is icon plus text plus day count; color is redundant.
- Numbers carry units (days, hours, kg, L, dollars) in tabular figures.
- Reduced motion: the clock ring becomes a text countdown; no pulsing overdue badge.
- Plain copy for "withdrawal", "SCC", "calibration" and "coverage" with a first-use tooltip.
- Keyboard: Today board -> row -> action -> confirm is fully tabbable in a stable row order, Escape closes the confirm and focus returns to the same row, and the owner chip is reachable from the board.
- At 360 px the due board becomes one card per clock with no horizontal overflow, the clock segments wrap instead of clipping, action buttons are 44 px targets, and axe reports no serious or critical violations with the confirm dialog open.

## Player mental model and learnability

- **Prerequisites:** living things and machines need recurring care, and a missed task has a consequence that can grow.
- **Likely misconception:** "I can catch up with a double chore tomorrow." The correction: a double milking does not recover a skipped session, and one feed does not erase days of neglect debt.
- **First success:** clearing the whole due board for one herd in a single day and watching the condition trend turn flat.
- **Teaching order:** feed and water -> bedding -> milking -> service -> window -> waste -> owner rest -> year carryover.
- **Safe practice:** practice mode with accelerated clocks; every chore is previewed and every penalty is bounded.

## Usability risks

- **The due board becomes a wall of red** - prevention: group by entity and rank by nearest irreversible deadline; recovery: filters for desk and severity keep one decision at a time.
- **A chore is assumed to clear the penalty** - prevention: the confirm dialog states what will not be erased; recovery: the entity record shows the remaining debt.
- **A missed milking is thought recoverable by a double session** - prevention: the count is shown as "sessions missed", not "milk owed"; recovery: the tank card explains the grade hold.
- **Trust risk: the countdown says one day but the fine posts tonight** - prevention: show the exact tick and time of the next posting; recovery: the fine ledger shows the posted day.
- **A clock with no due day is read as on time** - prevention: an unscheduled clock says "not scheduled" in words, not a blank or a 0; recovery: the entity card names what starts the schedule.
- **The chore action is disabled with no reason** - prevention: the row keeps its button with "trough frozen - thaw first" or "already fed today" written under it; recovery: the message names the enabling action.
- **The overdue penalty is shown as a flat number** - prevention: it is labelled as a bounded band with the per-day growth until the cap; recovery: the fine ledger itemises each accrual.
- **The board becomes an unscrollable wall on a phone** - prevention: rows collapse to entity cards with a severity summary and a sticky nearest-deadline row; recovery: the filter narrows to one desk without losing the deadline floor.

## Emotional experience and pacing

- **Before:** calm routine, with a glance at the board.
- **During:** rising tension as one row turns amber and then red while other work demands attention.
- **After:** relief when the board clears; honest weight when a window is already lost.
- **Peak and ending:** the peak is bringing a neglected herd back to a flat condition trend; the ending is a carried debt the player chose to accept. Remove shame without removing consequence.

## Juice and feedback moments

- **Clock turns amber** (level 1): a single segment fills with a quiet tone; reduced motion: static segment and day count; sound: none.
- **Chore completes** (level 2): the clock resets and the due row leaves the board with a small check; reduced motion: instant row removal; sound: one soft farm chime, opt-in.
- **Herd recovers** (level 3): the condition trend flips to rising after a run of care; reduced motion: final trend arrow; sound: a warm low note, opt-in.
- **Tank dump** (level 2): the milk card settles on the dump result with the lost litres shown; reduced motion: static result; sound: one muted pour, opt-in.

## Open questions

- How many clocks can a student track before the due board should switch to a calendar?
- Should overdue penalties be shown as an exact number or as a bounded band?
- Does the player learn faster when the consequence is shown before the first miss, or after it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every clock shows last done, due, overdue and the next consequence.
- [ ] A single later chore does not erase accumulated neglect debt.
- [ ] Repeating a chore or a fine is exactly-once and says so.
- [ ] The nearest irreversible deadline stays visible on a busy day.
- [ ] Clocks and debt survive the year boundary.
- [ ] No countdown promises more time than the engine will give.
- [ ] No raw tool name, JSON or id appears as a label; entity ids stay in a title.
- [ ] Quantities are bounded with unit chips and sensible defaults; every day count is tabular, and an unscheduled clock says so.
- [ ] The confirm states the price, the clock it resets and the penalty it will not erase, and ends in an in-dialog receipt.
- [ ] A disabled chore states its reason in text; a test names that the reason is visible and the next action offered.
- [ ] At 360 px the board has no horizontal overflow and keeps the nearest deadline visible; axe reports no serious or critical violations with the confirm open.

## Core dependencies (out of scope)

- Care cadences, service intervals, tank limits, mortality and fine caps are engine constants and models; the UI reads them.
- Crew and machine capacity are scheduler truth; the board displays the slots and the blockers.
- Window coverage and void factors are engine calculations; the UI shows them as labelled estimates until harvest settles.
- The owner fatigue model is engine calibration; the chip displays it without inventing a recovery rate.
