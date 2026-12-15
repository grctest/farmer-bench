# Milker (milking and parlor care specialty) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-07-milker.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You run a dairy parlor that hums on schedule. You put a skilled milker on the herd, hit every milking, keep the tank cold and the udders healthy, and hold milk back when the medicine says so. The milk check is the scoreboard.

## Goals

- Make the milking rhythm visible: two to three milkings a day, sized to the herd.
- Turn milk quality into cause and effect: parlor care, tank temperature, mastitis and withdrawal.
- Protect the player from a residue mistake with clear gates and a plain-language reason.
- Show that a specialty is a capability of a worker, not a separate wage band.
- Keep the parlor recoverable when a milker is absent, hurt or quits.

## Where it appears

- **Guided Farm:** the dairy parlor card, the milking schedule strip, the bulk tank gauge, the Crew panel specialty chip and milk-quality alerts.
- **Manual:** workforce specialty assignment, herd care and milking tools, and payroll in the tool browser.
- **AI cockpit:** a parlor job view with milkings, tank temperature, somatic cell count, withdrawal days and quality deductions.

## Core loop

1. **Notice.** The parlor card says "Milking due", "Tank too warm" or "Milk held: withdrawal day 2 of 4".
2. **Choose.** Assign a worker with the milker specialty, or shift the milking window.
3. **Confirm.** Preview the milking: cows, hours, expected volume, tank temperature effect and any quality gate.
4. **See.** Milk volume and the tank update, the schedule ticks forward, and the quality panel moves.
5. **Next.** Adjust the schedule for a bigger herd, treat a mastitis case, or wait out withdrawal before selling.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Assign the milker specialty | Crew panel → Worker → Specialties | specialty, confirmed skill floor | Worker becomes eligible for parlor work |
| Assign a milking | Parlor card → Milking schedule | milking time, worker | Milking task queued or done with hours recorded |
| Adjust the schedule | Parlor card → Schedule | milkings per day, start times | The cadence changes and missed milkings are flagged |
| Treat mastitis | Herd card → Health | animal or pen, treatment | Health task, milk withheld during treatment |
| Read the tank | Bulk tank gauge | none | Temperature, volume and time-to-cold |
| Sell milk | Milk room → Sell | lot, buyer | Settlement with quality deductions shown |
| Train a worker | Worker card → Train | dairy skill | Skill can reach the specialty floor |

- **Milking controls:** the worker field is a picker of milkers with skill, fatigue and availability; `milkings per day` is a bounded 1-3 stepper defaulting from the herd size, and start times are time inputs that show the next window. `Sell milk` uses lot and buyer pickers, never typed ids.
- **Defaults and bounds:** the milker defaults to the rested hand with the specialty; volume shows `litres` (or gallons per Settings) with the tank fill after, and the sale quantity defaults to the available lot minus any held milk.

## Screens and panels

- **Dairy parlor card:** milking sessions for today with done/upcoming/missed states, assigned milker chip, tank temperature gauge with a safe zone, and last somatic cell count with a trend arrow.
- **Milking schedule strip:** a day timeline with two or three milking blocks; a missed block turns into a labeled gap.
- **Bulk tank gauge:** temperature, fill level, and "cold since" time. A warning band appears before milk spoils.
- **Milk hold banner:** "Milk held: antibiotic withdrawal, 2 days left" with the animals involved and the sell date.
- **Crew specialty chip:** "Milker: skilled" or "Milker needed: skill 0.5+", with a link to the worker.
- **Empty state:** "No milker assigned. The parlor won't run without one." Button: Assign a worker.

## Feedback and consequences

- **Before commitment:** hours, cows per milking, expected volume, wage cost, and the tank temperature after.
- **Warnings:** "Skipping this milking costs yield and raises mastitis risk." "Tank above target: chill now or the load is docked." "Withdrawal active: milk cannot be sold for 2 more days."
- **After commitment:** a journal line per milking, a tank and volume update, a quality panel delta, and the milk check line with deductions itemized.
- A missed milking is always shown as missed, never silently skipped.
- **Deal visible before commitment:** the milking preview keeps hours, cows, expected volume, wage cost, tank temperature after and any quality gate together; the sale preview keeps volume, quality deductions and the net price before `Sell`.
- **In-dialog receipt:** each milking and each sale ends on a receipt - volume into the tank, temperature, quality delta, money lines - with `Do another` and `Done`; a missed milking's receipt states the yield loss instead of closing silently.

## Progression and unlocks

- **First cow:** the parlor appears with one milking a day and the assign-milker tutorial.
- **Larger herd:** the schedule grows to two or three milkings and the hours scale with the herd.
- **Mastitis case:** the treatment and withdrawal flow unlocks with a guided explanation.
- **Later:** tank quality grading, buyer contracts and automation (a robotic milker) extend the same card.

## Failure and recovery

- **No milker:** "The parlor needs a worker with the milker specialty." Buttons: Assign worker, Hire, Train.
- **Missed milking:** "Milking missed. Yield dropped and the herd is at risk." Button: Milk now if the window allows, or adjust schedule.
- **Tank too warm:** "Milk is warming. Chill now to avoid a dock." Button: Chill.
- **Withdrawal:** "This milk can't be sold yet. Withdrawal ends on day 14." Button: View animals.
- **Milker quits or is hurt:** the parlor card shows "No milker today" and the schedule offers reassignment rather than dropping production to zero silently.

## Workers and automation

- The milker is a specialty on a hired worker, shown as a chip on the worker card and on the parlor. There is no separate milker payroll line; the worker's normal wage applies.
- A standing "Parlor" duty can cover milkings on a rotation, with attendance shown each day.
- Autonomy: a foreman may verify routine milking results, while health hold and treatment decisions stay with the owner unless delegated.
- AI mode shows each milking decision and its quality outcome; the robotic milker, when bought, appears as an automation card with its own schedule and status.

## Accessibility and comfort

- Keyboard path: parlor → milking → worker picker; Esc closes the dialog and returns focus.
- Tank and quality gauges carry numbers and words ("4.1 °C, cold") in addition to color.
- Volume is shown in litres or gallons per Settings, with the other unit available on hover.
- Withdrawal countdowns use both a day number and a date.
- Reduced motion stops the tank gauge animation; schedule changes are announced in a live region.
- Milking blocks are large targets and reflow to a vertical list on narrow screens.
- At 360 px the schedule strip and tank gauge stack with no horizontal overflow, and the hold banner keeps its sell date visible.
- Axe serious/critical clean on the parlor card; the tank gauge's accessible name is its visible value ("4.1 °C, cold"), and the quality trend arrow has a text alternative.

## Player mental model and learnability

- **Prerequisites:** the student knows milk needs a worker, a clean tank and healthy animals.
- **Likely misconception:** any hand can milk and any milk can be sold. The parlor needs the milker specialty, and a treated cow's milk is held until withdrawal ends.
- **First success:** assign a milker, run one milking, and see the tank gauge and volume update.
- **Teaching order:** the specialty chip, the milking schedule, the tank gauge, then withdrawal and mastitis.
- **Safe practice:** the first cow needs one milking a day, and a missed milking is recoverable if the window allows.

## Usability risks

- **Selling milk during withdrawal** - prevention: the milk hold banner shows the days left and the sell date, and the sale is blocked; recovery: `View animals` and wait for the release date.
- **Ignoring a warm tank** - prevention: the gauge warns before the milk spoils; recovery: `Chill` keeps the load.
- **Assuming the milker is a separate wage band** - prevention: the specialty chip and the worker's normal payroll row; recovery: the parlor card links to the worker.
- **Missing a milking silently** - prevention: the schedule strip shows a labelled gap; recovery: milk now if the window allows.
- **A somatic cell count with no reading read as 0** - prevention: `No reading yet` with the next sample date, never 0; recovery: run a sample.
- **`Milk now` disabled with the reason only in a tooltip** - prevention: the button states `Window closed` or the fatigue reason with the next window time; recovery: `Adjust schedule`.

## Emotional experience and pacing

- **Before:** the calm routine of the parlor.
- **During:** rhythm and small urgencies at each milking block.
- **After:** satisfaction at a good milk check; care when an animal is treated.
- **Peak and ending:** the milk check with itemized deductions is the ending. Remove the feeling that a residue mistake is unfair.

## Juice and feedback moments

- **Milking done** (level 2): the milking block checks off and the volume ticks into the tank; reduced motion: instant values; sound: none.
- **Tank chill** (level 1): the temperature number drops into the safe band with a word label; reduced motion: same; sound: none.
- **Withdrawal hold** (level 1): the hold banner states the days left and the sell date; reduced motion: same; sound: none.

## Open questions

- Are two or three milking blocks a day a rhythm or a chore to a student?
- Does the somatic cell count number mean anything without a band word?
- Should the tank gauge show time-to-cold or only the temperature?

## Acceptance criteria

- [ ] A student can assign a milker and run a milking without reading JSON.
- [ ] The parlor refuses to run without the specialty and says exactly what is missing.
- [ ] A withdrawal hold is visible on the milk lot and blocks the sale with a reason and a release date.
- [ ] Tank temperature and somatic cell count are visible before the milk check, with their effect explained.
- [ ] A missed milking is shown as missed and its consequence is recorded.
- [ ] No screen invents a separate milker wage band.
- [ ] An unread somatic cell count shows `No reading yet`, never 0, and every volume and temperature carries its unit.
- [ ] The milking and sale dialogs show volume, tank temperature after, quality deductions and net before confirm, and end in a receipt.
- [ ] `Milk now` and `Sell milk` are never disabled without a written reason and next action.
- [ ] Parlor card and dialogs are axe clean, keyboard-complete with Escape and focus return, and overflow-free at 360 px.
- [ ] A test names the behaviour: withdrawal blocks the sale with the release date, and a missed milking is shown as missed with its consequence.

## Core dependencies (out of scope)

- The exact milking hours per cow, quality penalties, mastitis rolls, tank cooling curve and specialty skill floor are engine rules. The UX displays and explains them.
- The robotic milker's internal automation effects are engine-side; the UX can show its status and schedule but not change what it does.
- Off-duty life is intentionally absent; do not add housing or family screens for the milker.
