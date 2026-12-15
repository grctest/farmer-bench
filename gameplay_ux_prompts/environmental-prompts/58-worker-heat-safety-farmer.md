# Worker-heat-safety farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/58-worker-heat-safety-farmer.md`. Focus: the Guided Farm experience of keeping a crew safe in a hot season - live heat, fatigue, PPE and certifications reaching real injuries, incident records and cash.

## Player fantasy

You are responsible for people, not just crops. The afternoon is 34 °C, the crew has been at it since dawn, and one operator on the sprayer is not certified. You want to feel the heat on the schedule, assign the right person with the right gear, choose a short day or a shaded job when it matters, and see an incident recorded honestly - and an avoided one quietly credited to a good decision.

## Goals

- **Read the safety desk:** certifications, PPE coverage, open incidents and today's maximum temperature with the heat band on one card.
- **Respect the heat:** a hot afternoon raises the injury factor above 32 °C, and the card shows it rather than hiding it in a rate.
- **Manage strain:** long repetitive work adds hazard past six hours, PPE clamps the rate, and a certified operator is safer - each shown as a cause.
- **Gate assignments:** an uncertified or unprotected assignment is refused with the missing requirement and the enabling action.
- **Record honestly:** when an incident happens it books a real loss - cash, hours and an owner-workload hit - and stays in the record.
- **Trust the flags:** forged certification or PPE claims are rejected, and the desk shows the verified state.
- **Read the outcome:** a fixed hot week shows whether the safety system actually bit.

## Where it appears

- **Guided Farm:** the Safety desk card, the crew roster with certification and PPE chips, the heat band on the day plan, and the incident record.
- **Manual:** the safety-status form with the certification and incident fields - brief.
- **AI cockpit:** the safety view showing the hazard reads, the assignment gate results and the incident deltas - brief.

## Core loop

1. **Notice** the safety card: heat band, crew certifications, PPE coverage, open incidents.
2. **Choose** an assignment, a shorter shift, or a different task for the vulnerable crew.
3. **Confirm** with the gate's verdict - allowed, refused, or allowed with a condition.
4. **See** the day resolve: work completed, any incident booked, and the cash and workload lines.
5. **Review** the week and adjust rotation, certification and PPE purchasing.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the safety desk | Safety desk | - | Heat band, certifications, PPE, incidents |
| Assign a worker | Work order | Order, worker | Gate verdict with the reason |
| Shorten a shift | Day plan | Crew, hours | Less strain hazard; less work done |
| Buy or issue PPE | Safety desk > Gear | Crew, gear | Raises coverage; cost shown |
| Certify an operator | Safety desk > Training | Worker, course | Certification after a course; cost and days |
| Review an incident | Incident record | Incident | Cause, loss, and the lesson line |
| Confirm an assignment | Gate dialog > Confirm | Worker picker (with certification and PPE state), order | Records the assignment; a refused gate shows the missing requirement |

- Assignment controls: the worker is a picker grouped available, fatigued, off-shift and uncertified with the reason under each; hours are bounded to the shift length with a stepper; gear and course are labelled selects with cost and days.

## Screens and panels

- **Safety card:** `Today 34 °C - heat band: high`, the crew count with `3 of 5 certified`, `PPE 80%`, and the open incident count.
- **Heat band on the day plan:** a colored-in-text band across the afternoon hours with the peak marked, and a note that above 32 °C the injury factor rises.
- **Crew roster:** each person with their certification chips, PPE chips, hours worked this week, and a fatigue meter.
- **Assignment gate dialog:** the verdict, the missing requirement ("sprayer certification: Maria has none"), and the enabling verb.
- **Incident record:** date, worker, cause (heat, strain, equipment), the booked loss, and the prevention note.
- **Week summary:** incidents, cash spent on safety, hours lost, and the owner-workload line.
- **Empty state:** "No incidents this week. Keep the heat band and the certifications in view."

## Feedback and consequences

- **Before commitment:** the gate verdict with the exact requirement, the heat band, the strain estimate for the shift length, and the PPE effect labeled as an estimate.
- **After commitment:** work done, incidents booked with their cause and loss, and the owner-workload delta.
- **Warnings:** a hot day with a long shift scheduled, an uncertified operator on a machine, low PPE coverage, a fatigue meter in the red.
- **Never hide:** that the heat factor is a risk, not a certainty; that PPE reduces but does not eliminate injury; that an incident costs cash, hours and the owner's capacity; and that a forged flag is not a real protection.
- **In-dialog receipt:** the gate dialog ends with a receipt - assigned or refused, the worker, the requirement, the condition, and the heat band at the time - kept until dismissed.
- **Deal visible before commitment:** the confirm step shows the heat band, the strain estimate for the hours and the PPE effect (labelled estimate) before the assignment is booked.

## Progression and unlocks

- **New player:** a small crew, the heat band and one certification gate.
- **Early:** the incident record and the prevention note.
- **Mid game:** PPE purchasing, shift shortening, certification courses.
- **Later:** crew rotation across a heat wave and the season safety budget.
- **Deliberately withheld:** the injury-factor numbers until the first hot incident, then shown with a plain explanation.

## Failure and recovery

- "Assignment refused: the sprayer requires certification and none of the crew has it." -> the training verb and the alternative crew list.
- "Heat band is high and the shift is 9 hours: strain hazard is elevated. Shorten the shift?" -> the shortened plan with the work trade-off.
- "An incident was recorded: heat exhaustion. Loss: $1,200, 3 crew-days, owner fatigue +1." -> the prevention note and the rotation suggestion.
- "The PPE flag was rejected: Maria has no mask issued." -> the issue verb.
- Every refusal stays in the journal with the reason and the enabling action.

## Workers and automation

- Crew bind to orders with their certifications and PPE verified at the gate, and the roster shows it.
- Automation can suggest a rotation, but a human confirms assignments above the authority limit.
- If the foreman override is used, the card shows who overrode what and why, and the risk is stated.

## Accessibility and comfort

- Keyboard path: Safety desk -> crew roster -> work order -> gate dialog -> confirm -> incident record.
- Heat bands use word + icon + number; the color is never the only signal.
- Temperatures in °C, money in currency, hours in `h`, all with tabular figures.
- Reduced motion: the heat band is static; incident lines appear settled.
- Plain copy for "strains", "certification" and "PPE", each explained on first use.
- At 360 px the gate dialog keeps the verdict, the missing requirement and the enabling verb above the buttons with no horizontal overflow; the buttons are 44 px.
- Axe reports no serious or critical violations with the gate dialog open; the fatigue meter has a numeric name and the heat band's name includes the peak temperature.

## Player mental model and learnability

- **Prerequisites:** the student knows heat can make people sick and that some jobs need training and gear.
- **Likely misconception:** that safety gear makes a hot day safe, or that an incident is random bad luck. The card shows PPE clamping the rate but not zeroing it, and every incident carries a cause and a prevention note.
- **First success:** refusing an uncertified assignment and finding the right person instead.
- **Teaching order:** heat band -> strain -> PPE -> certification -> the gate -> the incident record.
- **Safe practice:** practice mode with a guaranteed hot week, where incidents are shown but no cash is lost.

## Usability risks

- **The heat band is read as a temperature forecast** - prevention: label it a band with the peak marked and the source day; recovery: the day's actual high.
- **PPE is assumed to remove the risk** - prevention: "reduces the rate" wording and a nonzero floor shown; recovery: the incident record's cause.
- **A refused assignment looks like a bug** - prevention: the gate names the missing requirement and the enabling verb; recovery: the training or issue action.
- **An incident's cost is under-read** - prevention: cash, hours and owner workload on one line; recovery: the week summary.
- **PPE purchase is a hidden cost** - prevention: the cost sits on the gear control and in the deal line; recovery: the week summary's safety spend.
- **The fatigue meter looks decorative** - prevention: it carries hours and a red state with a word; recovery: the shorten-shift suggestion.

## Emotional experience and pacing

- **Before:** responsible attention - the crew is the point.
- **During:** a careful trade-off between getting work done and keeping people safe, with a jolt when the heat band climbs.
- **After:** relief when the week passes clean, and a fair, heavy moment when an incident posts.
- **Peak and ending:** the peak is a near-miss refused at the gate; the ending is the week summary. Remove the feeling of a nagging rulebook: safety choices should feel like competence, not paperwork.

## Juice and feedback moments

- **Heat band rises into high** (level 1): the band extends with a text label and the peak marker moves; reduced motion: static; sound: none.
- **Incident posts** (level 2): the record line appears with its cause and loss and the roster shows the affected worker; reduced motion: all at once; sound: one low tone, opt-in.
- **Clean week** (level 3): the week summary stamps "no incidents" and the crew morale line ticks up; reduced motion: static stamp; sound: none.
- **Certification earned** (level 2): the roster chip flips to certified; reduced motion: static; sound: none.

## Open questions

- Do students understand risk factors better as words (high) or as a percent?
- Should PPE be a real budget trade-off or a one-click baseline?
- How heavy should an incident feel before it stops being teachable and starts being punishing?
- Is the owner-workload hit legible as a cost?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The safety desk shows today's heat band, certifications, PPE coverage and incidents.
- [ ] A hot day visibly raises the injury risk read, and the cause is stated.
- [ ] An uncertified or unprotected assignment is refused with the missing requirement and the enabling action.
- [ ] An incident books a real cash, hours and workload loss and stays in the record with its cause.
- [ ] Forged certification or PPE flags are rejected and the verified state is shown.
- [ ] No raw worker, order or course id appears; workers are grouped pickers with their certification and PPE state.
- [ ] The heat band, strain estimate and PPE effect are labelled estimates and shown before the assignment commits.
- [ ] The gate ends in an in-dialog verdict receipt with the missing requirement and the enabling action, kept in the journal.
- [ ] An incident line carries cash, hours and owner workload together and stays in the record.
- [ ] A test names the uncertified sprayer refusal and asserts the training verb renders.

## Core dependencies (out of scope)

- Injury factors, strain hazard and incident rates are engine computation; the UI displays them and never recomputes them.
- Whether the work-safety gate refuses assignments and whether an incident books a real loss are engine behavior; the UI reports the verdict and the settled loss.
- Live daily temperature comes from the weather engine; the UI shows the day's value and band.
- Certification rules, PPE requirements and authority limits are engine and compliance systems; the UI shows what they enforce.
