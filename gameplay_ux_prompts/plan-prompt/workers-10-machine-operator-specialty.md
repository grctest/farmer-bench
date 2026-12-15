# Machine operator specialty - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-10-machine-operator-specialty.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the one who keeps the iron moving. You match the right operator to the right machine and header, watch hours and condition, fix things before they break, and know when to call in a custom crew instead of pretending one person can be everywhere.

## Goals

- Make field and harvest work a staged, checkable plan: operator, machine, implement, field, settings.
- Teach care: engine hours, service intervals, condition bands, grounding and lay-up.
- Make setup matter: header fit for the crop and combine settings inside the window, with harvest loss shown.
- Make limits honest: fuel reserve, cold starts, mud, one operator on one machine.
- Offer a clear contractor fallback when your own capacity is short.

## Where it appears

- **Guided Farm:** the Work order builder for tillage, planting, harvest and hauling; the machine card; the operator card; the field operations board.
- **Manual:** machine-operator workforce tools, work-order creation, and machine configuration in the tool browser.
- **AI cockpit:** an operations job view with the bind decision, machine state, settings, hours, loss and cost.

## Core loop

1. **Notice.** A field says "Ready to harvest", a machine says "Service due in 6 h" or a board card says "No operator".
2. **Choose.** Start a work order and pick the operation. The builder filters machines and operators to the ones that qualify.
3. **Configure.** Match a header to the crop, set concave, fan and speed inside the green window, and check fuel.
4. **Confirm.** Preview hours, fuel, wear, expected loss and cost. Book a contractor if the summary says capacity is short.
5. **See.** The operation runs, hours and condition update, the field changes, and the journal records the result.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Assign the machine-operator specialty | Crew panel → Worker → Specialties | specialty, skill floor | Worker can be bound to field and harvest operations |
| Create a work order | Field card → Operate, or the operations board | operation, field, machine, implement, operator | Staged order with a preview |
| Choose a header | Work order → Harvest setup | header from the compatible list | Header scope matches or blocks the crop |
| Set combine settings | Work order → Harvest setup | concave, fan, ground speed | Loss estimate updates live |
| Service a machine | Machine card → Service | parts if needed | Condition and hours-to-service reset, cost posted |
| Refuel | Machine card → Fuel | litres | Fuel gauge clears the reserve |
| Lay up or warm up | Machine card → Seasonal | lay up / warm up | Season state changes and the scheduler reflects it |
| Book a contractor | Work order → Capacity short | service, window | Contractor job created with cost and availability |
| Pick the operator | Work order → Operator | operator from the crew list with status | Busy or off-shift operators stay listed with the reason they are unavailable |

## Screens and panels

- **Machine card:** a condition ring with a band label (good, worn, poor, grounded), engine hours, hours to next service, fuel gauge with a reserve line, and badges for cold start, laid up, leased or out of service.
- **Operator card:** specialty, skill, fatigue, today's assignment and reliability.
- **Work order builder:** operation picker, field picker, a machine/implement/operator trio with compatibility ticks, a settings panel for harvest, and a right-hand summary.
- **Combine setup panel:** three sliders with green target windows, a "why" line for each setting, and a live harvest-loss estimate.
- **Header picker:** headers that cover the standing crop are enabled; others say "Doesn't fit this crop".
- **Contractor fallback card:** "No operator free. Custom combine: $X, available in 3 days, 2 crew days left."
- **Empty state:** "No work orders. Pick a field or a machine to begin."

## Feedback and consequences

- **Before commitment:** required hours, fuel burn versus reserve, wear added, expected harvest loss, wage and contractor cost, and the completion window.
- **Warnings:** "Machine grounded: condition below 40." "Fuel below reserve." "Header doesn't match corn." "Concave outside the window: loss will rise." "This operator is already on a job."
- **After commitment:** a journal line, updated machine hours and condition, a field progress bar, and a loss or delay line if the settings or weather hurt the result.
- A blocked bind always names the exact gate and the next valid action.
- **The deal, visible before commitment:** the summary restates machine, operator, field, hours, fuel, wear, loss and cost, and Review is the only way to spend them.
- **In-dialog receipt:** after the order runs, the builder shows the settled lines - hours used, fuel burned, wear added, loss and cost - with "Do another order" and "Done", so the outcome never arrives only as a journal line.

## Progression and unlocks

- **First tractor:** basic tillage and planting with the owner operating.
- **First hire:** the operator card and specialty assignment appear.
- **First harvest:** the header and combine setup panels unlock with the loss preview.
- **First breakdown:** the service and repair flow is taught.
- **Later:** winter lay-up, cold starts, contractor fallback at peak, and multi-machine coordination.

## Failure and recovery

- **No qualified operator:** "No machine operator is free. Hire one, train a hand, or book a contractor." Three buttons, one per path.
- **Grounded machine:** "The tractor is grounded at condition 32. Repair it to use it." Button: Repair.
- **Out of fuel:** "The tank is below the reserve. Refuel before starting." Button: Refuel.
- **Overdue service:** "Service is overdue. Breakdown risk is higher." Button: Service now or Go anyway with the risk shown.
- **Mismatched header:** "This header can't cut corn." Button: Choose a compatible header.
- **Capacity short:** "Your crew can't cover this window." Button: Book contractor with the quote.

## Workers and automation

- The operator specialty chip appears on the worker card, the work order and the machine binding. No spray certification is required for this role, and the UI must not invent one.
- Standing duties place operators on the right days; the board shows who is committed where.
- Autonomy: a foreman can dispatch routine orders, while high-cost or high-risk orders can require owner approval, with the reason shown.
- AI mode shows the bind decision, the settings chosen, the gate results and the financial outcome for each machine-day.

## Accessibility and comfort

- The builder is keyboard-navigable; sliders also accept typed values.
- Condition, fuel and loss meters carry numbers and words.
- Harvest loss is shown as both percent and estimated bushels or dollars.
- Units follow Settings (acres/hectares, litres/gallons, mph/km/h) with exact values kept internally.
- Reduced motion stops the field progress animation; the progress text remains.
- Machine compatibility lists can be read as a table, not only as chips.
- Header picker, combine sliders and the summary are reachable in one keyboard tab order, at 360 px the builder stacks to one column with no horizontal overflow, and the bind and review buttons keep 44 px targets.
- Axe reports no serious or critical violations with the work order builder open, and each control's accessible name matches its visible label ("Concave", "Fan", "Ground speed"), not the engine argument name.

## Player mental model and learnability

- **Prerequisites:** the student knows a field operation needs a machine and an operator.
- **Likely misconception:** any header and any settings will harvest fine. The header must match the crop, and concave, fan and speed outside the green window raise harvest loss.
- **First success:** run a tillage order with the owner, then a harvest order with a matched header and a low loss estimate.
- **Teaching order:** the work order builder, the header picker, the combine settings, service and fuel, then the contractor fallback.
- **Safe practice:** the first tractor work needs no specialty, and the loss panel is live before confirm.

## Usability risks

- **Binding with a mismatched header** - prevention: incompatible headers say "Doesn't fit this crop"; recovery: `Choose a compatible header`.
- **Ignoring a grounded machine** - prevention: the condition ring shows the band and the bind is blocked below 40; recovery: `Repair`.
- **Skipping service** - prevention: "Service due in 6 h" on the card and a breakdown-risk warning; recovery: `Service now` or go with the risk shown.
- **Assuming the contractor fallback is the same economy** - prevention: the fallback card prices the custom crew separately; recovery: compare both in the summary.
- **Reading the harvest loss estimate as settled** - prevention: loss is labelled as an estimate with its basis beside the number; recovery: the post-run result line shows actual loss and the difference.
- **A combine slider accepting an out-of-window value** - prevention: the slider is bounded with the green window marked and the loss warning shown inline; recovery: the value clamps on blur with the reason, and Review stays blocked until it is inside the window.

## Emotional experience and pacing

- **Before:** the anticipation of harvest.
- **During:** tinkering with settings and watching the loss number.
- **After:** pride in a clean run; a clear lesson from a breakdown.
- **Peak and ending:** the harvest running at low loss is the peak; the field progress bar is the ending. Remove the feeling that settings are cosmetic.

## Juice and feedback moments

- **Settings inside the window** (level 1): each slider's target band turns green and the loss estimate falls; reduced motion: same; sound: none.
- **Harvest completes** (level 3): the field progress fills and the harvest total settles; reduced motion: final values with a highlight; sound: combine rumble, opt-in.
- **Breakdown** (level 2): the machine card shows the grounded band and the repair action; reduced motion: static card; sound: none.

## Open questions

- Is a three-slider combine setup teachable in one harvest, or does it need a guided preset first?
- Do students trust the loss estimate enough to tune settings?
- Should the contractor quote appear before or after the player sees their own capacity shortfall?

## Acceptance criteria

- [ ] A student can create, preview and run a harvest order without reading JSON.
- [ ] A machine that is grounded, laid up, cold, or out of fuel is blocked with a specific reason and a fix.
- [ ] Header fit is enforced and explained before the order can start.
- [ ] Combine settings show their effect on loss inside the setup panel.
- [ ] Capacity shortfall offers a priced contractor fallback instead of silently dropping work.
- [ ] Engine hours, condition and service due dates are visible on the machine card at all times.
- [ ] Rejected orders consume no fuel or engine hours and mint no crop work.
- [ ] No raw tool name, argument name, JSON or id appears on the work order builder; headers and operators are named, not keyed.
- [ ] Every combine setting is bounded with a unit, a default and the green window marked; the loss figure is labelled an estimate.
- [ ] The summary shows current machine state (hours, condition, fuel) beside each choice, and the whole deal is visible before Review.
- [ ] The completed order ends in an in-dialog receipt with hours, fuel, wear, loss and cost, and a "Do another order" action.
- [ ] At 360 px the builder has no horizontal overflow, axe reports no serious/critical violations, and a test fails if the header gate stops explaining itself.

## Core dependencies (out of scope)

- Wear curves, breakdown rolls, service intervals, loss math, cold-start penalties, trafficability and contractor pool sizing are engine rules. The UX surfaces them.
- The machine catalog's power, capacity and header scope are catalog data. The UX reads them.
- Off-duty life is not simulated; do not add housing or family screens for operators.
