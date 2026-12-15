# Cold-start machinery farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/45-cold-start-machinery-farmer.md`. Focus: the Guided Farm experience of keeping diesel equipment usable through freezing months.

## Player fantasy

You are the operator who hears the first hard freeze and thinks about the fleet. Summer diesel turns waxy, batteries go flat, a starter grinds, and a machine that started in October may refuse in January - or start and wear twice as fast. You want to feel the cold coming, know which machine is at risk, and spend the right money on warming, fuel and planning before the breakdown, not after.

## Goals

- **See the fleet and the cold:** each machine's condition, fuel, job, and whether the freezing season is active on one desk.
- **Understand the risk:** a cold-start risk read per machine that comes from the fuel in it, the temperature and its condition - with the reason spelled out.
- **Prevent rather than repair:** warm, refuel with winter blend, park under cover, or avoid the cold start, each with a cost and an expected effect labeled as an estimate.
- **See consequences honestly:** a failed start becomes a real breakdown with a repair cost and a delayed work order, and cold-season wear is visibly heavier.
- **Learn the budget:** the season panel shows repair spend and avoided failures, so the player feels the trade-off rather than just paying it.

## Where it appears

- **Guided Farm:** the Equipment desk "Cold watch" strip, the machine care card, the refuel and warm-up dialogs, and the breakdown receipt.
- **Manual:** the machinery-status form with the cold fields - brief.
- **AI cockpit:** the fleet view showing each machine's cold risk, the calls made and the resulting breakdowns or avoided ones - brief.

## Core loop

1. **Notice** the cold watch: tonight's low with a band, the machines at risk, and their fuel type.
2. **Choose** a machine and a mitigation: refuel, warm, park, or defer its job.
3. **Confirm** the mitigation with its cost and expected risk reduction labeled as an estimate.
4. **See** the morning result: started, struggled, or broke down, with the receipt.
5. **Adjust** the fleet plan and read the season's repair spend.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the fleet | Equipment desk | - | Condition, fuel, job, freezing season state |
| Refuel with winter blend | Machine card > Refuel | Machine, litres | Lowers cold-start risk; cost shown |
| Warm the machine | Machine card > Warm | Machine, method | Raises starting odds for the night; fuel or power cost |
| Park under cover | Machine card > Park | Machine, bay | Reduces overnight cold exposure if a bay is free |
| Defer the job | Work order > Defer | Order, new day | Avoids the cold start; delays the job |
| Repair | Breakdown receipt | Machine | Restores condition at the quoted cost |

- Machine fields are pickers listing each machine with condition, fuel type and cold-start risk, grouped At risk / OK / In a job, with disabled groups carrying the reason.
- Refuel litres are bounded (tank capacity as max) with the unit chip, a default to the winter-blend shortfall, and the risk before/after shown as an estimate on the same row.
- Warm method is a select of available methods, each with its fuel or power cost, and the defer dialog requires a new day that is bounded to the work window with the delay stated.

## Screens and panels

- **Cold watch strip:** `Tonight -8 °C (-11 to -5)`, a freezing-season badge, and a count of machines at risk with their names.
- **Machine care card:** condition bar, fuel type and level, the cold-start risk as Low / Moderate / High with the reason ("summer diesel at -8 °C"), and the mitigation buttons with costs.
- **Mitigation dialog:** the chosen action, its cost, the risk before and after as an estimate, and what it does not fix.
- **Breakdown receipt:** the failed machine, the repair quote, the work order delayed and the season repair total.
- **Season panel:** repair spend, breakdowns, avoided starts, deferred jobs.
- **Empty state:** "No machines at risk tonight. The cold watch still shows the low."

## Feedback and consequences

- **Before commitment:** cost of fuel or warming, the risk reduction labeled an estimate, and the job delay if deferred.
- **After commitment:** the morning start result, the machine condition delta, and a journal line.
- **Warnings:** hard freeze forecast with a band, a machine with summer diesel, a worn machine in the cold, a critical job scheduled on a cold night.
- **Never hide:** that risk reduction is not certainty, that cold wear is heavier, that a breakdown delays the job and costs more than the mitigation would have, and that the forecast low is a band.
- **The deal is visible before commitment:** the mitigation dialog shows cost, the risk before and after as an estimate, and what it does not fix (a flat battery, a worn starter) before Confirm.
- **In-dialog receipt:** the morning result is a receipt stage on the machine card - started, struggled or down, the condition delta, and the delayed order if any - not a toast that vanishes with the night.

## Progression and unlocks

- **New player:** one machine, the cold watch, and a single refuel mitigation.
- **Early:** warming and parking; the first breakdown receipt.
- **Mid game:** the fleet view, deferral trade-offs, and the season repair budget.
- **Later:** planning winter jobs around the cold spell and comparing mitigation spend to repair spend.
- **Deliberately withheld:** the wear multiplier until the first cold-season service shows it, then explained on the machine card.

## Failure and recovery

- "The machine did not start: battery flat at -8 °C. Jump it or repair it." -> both verbs with costs.
- "No covered bay is free. Parking outside leaves the full cold exposure." -> the bay list and the option to build another.
- "The job was deferred 2 days; the harvest window is closing." -> the trade-off stated with the window.
- "Cold-start risk is unavailable for this machine: it has no fuel tank." -> an honest unavailable state.
- Every refusal stays in the journal with the reason and the enabling action.

## Workers and automation

- Operators bind to machines through work orders; the desk shows who is assigned, their skill, and whether their shift is on a cold night.
- An automation may warm or refuel by rule, but it posts a receipt and can be turned off.
- If no operator is available for a cold-start machine, the order shows the blocker rather than silently stalling.

## Accessibility and comfort

- Keyboard path: Equipment desk -> cold watch -> machine card -> mitigation dialog -> confirm -> receipt.
- Temperatures use °C with tabular figures and a text band; risk is icon + word.
- The condition bar has a numeric readout, not just a bar.
- Reduced motion: the condition bar snaps to its value; the receipt appears settled.
- Plain copy for "winter blend", "cold crank" and "wear multiplier", each explained on first use.
- The mitigation dialog is keyboard complete: the stepper takes arrows, Escape cancels with focus back to the machine card, and the confirm names the machine and action.
- At 360 px the cold watch strip wraps text under the temperature, the machine tiles stack with no horizontal overflow, and each risk chip is at least 44 px tall with an accessible name that includes its word and reason (axe serious/critical clean).

## Player mental model and learnability

- **Prerequisites:** the student knows engines need fuel, batteries, and maintenance, and that cold makes things harder.
- **Likely misconception:** that a machine either works or is broken. The condition bar, the fuel type and the risk reason teach that reliability is a slow budget that cold accelerates.
- **First success:** refuelling one machine before a hard freeze and seeing it start in the morning while an untreated one struggles.
- **Teaching order:** cold watch -> fuel type -> cold-start risk -> mitigation -> breakdown receipt -> wear.
- **Safe practice:** practice mode with a guaranteed freeze where the mitigation costs nothing and the lesson is the morning result.

## Usability risks

- **The forecast low is read as exact** - prevention: band and estimate label on every night; recovery: the morning result.
- **Risk reduction is read as a guarantee** - prevention: "lowers the chance", never "prevents", on every mitigation; recovery: the honest morning receipt.
- **A breakdown is blamed on the machine's age** - prevention: the receipt names the cause (fuel, battery, temperature) and the wear line; recovery: the service history.
- **Deferral looks free** - prevention: the dialog shows the job delay and the window it may miss; recovery: the work-order schedule.
- **A machine with no fuel tank reads as low risk** - prevention: "risk unavailable" with its reason, never a fabricated Low; recovery: the card names what data is missing.
- **The mitigation is pressed twice and charged twice** - prevention: the confirm disables while the order is pending and the card shows the applied mitigation; recovery: the receipt is linked from the journal and the charge is not repeated.

## Emotional experience and pacing

- **Before:** responsible worry as the first freeze appears.
- **During:** absorbed triage - which machine, which mitigation, which job can wait.
- **After:** satisfaction when the morning starts clean, and a fair, explained sting when one does not.
- **Peak and ending:** the peak is the morning start result across the fleet; the ending is the season repair total. Remove cheap drama: no engine-sputter loop, no random failure without a stated cause.

## Juice and feedback moments

- **Cold watch turns freezing** (level 1): the strip's badge appears with a text label and the machine count; reduced motion: static; sound: none.
- **Morning start result** (level 2): each machine tile settles to started or down in fleet order; reduced motion: all at once; sound: one short crank-and-catch, opt-in.
- **Mitigation pays off** (level 2): the risk chip steps down and the receipt shows "started - risk reduced"; reduced motion: final chip; sound: none.
- **Repair completes** (level 2): the condition bar fills to the settled value and the paused order flips to queued.

## Open questions

- Is the risk shown per machine better as a word, a percentage, or both?
- Should the player ever be allowed to gamble a start without mitigation, and how is that gamble framed?
- How much fleet detail is fun before it becomes a spreadsheet?
- Is the wear multiplier teachable without a service-history screen?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The cold watch shows the freezing season state and the night low with a band and an estimate label.
- [ ] Each machine shows fuel type, condition and a cold-start risk with its reason.
- [ ] A mitigation shows its cost and an estimated risk reduction before confirmation, and the morning result is honest.
- [ ] A cold-season breakdown posts a receipt with its cause and the delayed work order.
- [ ] A machine without usable data shows an honest unavailable risk, never a fabricated low risk.
- [ ] No raw tool name, JSON or machine id appears on a player surface; the mitigation dialog shows cost and estimated risk reduction before commitment and the morning result ends in a receipt.
- [ ] Litres are bounded with a unit chip and a sensible default, temperatures carry °C and a band, and the risk reduction is always labelled an estimate, never a certainty.
- [ ] Machine options are grouped with disabled reasons, and no default is a machine already in a job.
- [ ] The cold watch and mitigation dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: refuelling lowers the estimated risk, a failed start posts a receipt with its cause and a delayed order, and a mitigation cannot be charged twice.

## Core dependencies (out of scope)

- Freezing detection, cold-start risk, the upset magnitude and the cold wear multiplier are engine calibration; the UI displays them and never recomputes them.
- Whether cold risk converts into breakdowns and whether the cold path is wired into the season are engine behavior; the UI reports the settled outcomes.
- Fuel pricing, repair quotes and work-order scheduling are engine systems; the UI shows what they settle.
- Forecast temperatures come from the weather engine; the UI always shows the band, never a false precise low.
