# Equipment operator - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-03-equipment-operator.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your machines are only as good as the person in the seat. You want to hire operators like a real crew boss: pick the skill, agree the wage, set the shift, get the spray and haul certificates sorted, and keep them fresh enough that a tired hand never climbs into a combine.

## Goals

- Make the operator the default hire, so "hire someone" just works, with a clear role name.
- Expose the levers that matter: skill, hourly wage, shift length, certifications, specialty, reliability and no-show risk.
- Gate assignments honestly: spray needs both certificates, haul needs skill plus a CDL or the mileage exemption, specialised machines need the specialty, and exhaustion stops everything.
- Show fatigue and overtime as a budget: hours against the shift cap, 1.5x pay beyond the shift, `exhausted` at the hard limit.
- Explain machine readiness: calibration due and cold-start delays before the operator is booked.

## Where it appears

- **Guided Farm:** `Hire` card in the crew panel, an operator card with cert badges and fatigue, an assignment sheet with a qualification checklist, journal and inbox.
- **Manual:** `Crew` panel -> Operator detail (Overview, Certifications, Schedule, Fatigue, Payroll, History); `More Tools` -> `Labour` / `Workforce` for hire, train, certify, assign, coach and warn.
- **AI cockpit:** a `Crew` job view showing the hire terms, the qualification checklist and the model's assignment decisions.

## Core loop

1. **Hire** from the market list or `Hire worker` with no role chosen (you get an operator).
2. **Tune** the terms: skill, wage within the allowed band, shift length.
3. **Certify** for the work you need: spray certificates, a CDL, the machine specialty.
4. **Assign** a machine task; the checklist turns green row by row or explains what is missing.
5. **Watch** hours and fatigue; rest, reassign or hire a second operator before exhaustion.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Hire operator | Crew panel / Shop | Skill, wage, shift | Creates the worker |
| Set wage | Operator detail | ¢/h within band | Updates pay terms |
| Set shift | Operator detail | Hours (up to 12) | Changes the daily cap |
| Train | Operator detail | Course | Raises skill |
| Certify | Certifications tab | Exam | Grants a certificate |
| Assign machine task | Task card | Task, operator | Binds if qualified |
| Rest operator | Operator detail | - | Lowers fatigue for the next day |
| Coach / warn | Operator detail | Note | Changes performance |

- **Hire and assign controls:** operator candidates are a picker grouped by availability with skill, wage band and certs on each row; wage is a ¢/h number clamped to the posted band (default mid-band), shift is a 1-12 h stepper defaulting to 8, and the task field lists machines with their calibration state.
- **Defaults and bounds:** the assignment preselects the first operator whose checklist is fully green, never a disabled one; the hours stepper is bounded by the shift cap and shows `h` plus the overtime band before confirm.

## Screens and panels

- **Operator card:** name, role `operator`, skill number and bar, wage, shift, cert badges (`sprayer applicator`, `WPS handler`, `CDL`), specialty badge, fatigue meter, reliability, no-show risk chip, availability.
- **Hire sheet:** market candidates with skill, expected wage band, shift, certs, reliability and a `Hire` button; a custom hire form with valid ranges shown inline.
- **Qualification checklist (assignment):** rows for machine skill, spray certificate pair, haul skill and CDL or exemption miles, specialty minimum, fatigue below the limit, hours under the cap, machine calibrated, cold-start delay. Each row is a green check or a red reason with a fix button.
- **Fatigue card:** today's hours against the shift cap, the overtime band, the exhaustion line at 90, and a `Rest` action.
- **Payroll row:** base hours, overtime at 1.5x, penalties, workers' comp premium, total.
- **History:** assignments, certs earned, no-shows and injuries.
- **Empty state:** "No operators. Hire one to run your machines."

## Feedback and consequences

- **Before assigning:** the full checklist, expected hours, overtime cost if any, and cold-start delay.
- **After assigning:** work completes, hours and fatigue rise, the journal records the task, and payroll accrues.
- **Warnings:** fatigue above 75, hours near the cap, calibration overdue, certification expiring, no-show risk high, wage outside the band, specialty missing.
- **Never hide:** the difference between base and overtime pay, or that a machine is uncalibrated.
- **Deal visible before commitment:** the assign block keeps the checklist, expected hours, overtime hours at 1.5x and cold-start delay together; overtime pay is labelled `estimate` until payroll posts.
- **In-dialog receipt:** after `Hire` or `Assign`, the dialog stays on the result - operator, task, hours charged, overtime paid, fatigue after, cash after - with `Do another` and `Done`.

## Progression and unlocks

- **New player:** the first hire is an operator for the starter tractor; the tutorial covers shift and wage.
- **Mid game:** spray and haul certification; the specialty for a combine or sprayer.
- **Later:** multiple operators, shifts, coaching, and mastery badges ("Never dispatched an exhausted operator", "Every spray pass fully certified").

## Failure and recovery

- `This operator is exhausted (fatigue 90) - they cannot be assigned.` -> `Rest` or `Assign another operator`.
- `Spray needs both sprayer applicator and WPS handler certificates.` -> `Send to certification`.
- `Hauling needs skill 0.5 and a CDL or an exemption of 150 miles.` -> `Train` or `Assign a licensed operator`.
- `This machine needs the machine operator specialty at 0.6 or more.` -> `Assign a specialist`.
- `Hours over the shift cap are overtime at 1.5x.` -> `Split the shift` or `Accept overtime`.
- `The machine is not calibrated.` -> `Schedule calibration`.
- `Not enough cash for this wage.` -> shows the gap and the allowed range.
- Refusals leave the operator's hours and the task unchanged.

## Workers and automation

- Operators run machines under owner or foreman review; spray and harvest are owner-reviewed because the foreman is blocked from them.
- Autonomy policy, when set, decides whether a foreman can verify operator work.
- AI mode: the cockpit shows the checklist the model faced and the choice it made.

## Accessibility and comfort

- Keyboard path from crew panel -> operator -> assignment checklist -> confirm.
- Cert, fatigue and risk states use text and icons, not colour alone.
- Wage, hours and overtime carry units; the payroll table is a real table.
- The checklist announces each row as pass or blocked with its reason.
- Reduced motion: meters update instantly.
- Tooltips explain "specialty", "WPS", "CDL", "cold start" and "overtime band".
- At 360 px the qualification checklist stays a single column with no horizontal overflow, and each row's fix button is 44 px.
- Axe serious/critical clean on the operator card and assignment dialog; each checklist row's accessible name is its visible requirement and pass/blocked reason.

## Player mental model and learnability

- **Prerequisites:** the student knows machines need a driver and that some work needs a licence.
- **Likely misconception:** any worker can run any machine. Spray needs both certificates, hauling needs a CDL or exemption miles, specialty machines need the specialty, and an exhausted operator is stopped at fatigue 90.
- **First success:** hire an operator, set a shift, and assign a tractor task with every checklist row green.
- **Teaching order:** hiring and the wage band, the checklist, certification, fatigue and overtime, then specialty machines.
- **Safe practice:** the first tractor task needs no certificate, so the checklist teaches its rows before spray or hauling.

## Usability risks

- **Assigning spray with one certificate** - prevention: the checklist row states both certificates are needed with a fix button; recovery: `Send to certification`.
- **Ignoring overtime** - prevention: the preview shows overtime hours at 1.5x before confirm; recovery: `Split the shift` or accept it knowingly.
- **Running a machine uncalibrated** - prevention: the calibration row blocks and offers `Schedule calibration`; recovery: book it and the row clears.
- **Entering a wage outside the band** - prevention: the hire form shows the allowed range inline; recovery: the value is kept with the error and a suggested valid wage.
- **A fatigue projection with no overtime shown** - prevention: the preview shows projected hours against the shift cap with overtime hours and 1.5x pay labelled estimate; recovery: `Split the shift`.
- **A red checklist row with no fix** - prevention: every blocked row names the requirement and carries its fix button; recovery: the fix opens certification or calibration with the row still visible.

## Emotional experience and pacing

- **Before:** the pleasure of building a crew.
- **During:** the discipline of the checklist and the shift.
- **After:** pride in a fully certified spray pass; a clear lesson from an exhausted operator.
- **Peak and ending:** the first fully green checklist is the peak; the payroll row is the ending. Remove the feeling that certification is paperwork.

## Juice and feedback moments

- **Checklist turns green** (level 1): rows tick one by one with their reason text; reduced motion: all at once; sound: none.
- **Certification earned** (level 2): the badge appears on the operator card; reduced motion: instant badge; sound: none.
- **Exhaustion reached** (level 1): the fatigue meter hits the 90 line and the assign button disables with a rest option; reduced motion: same; sound: none.

## Open questions

- Is the difference between the two spray certificates clear, or do students treat them as one badge?
- Should the overtime rate be shown as money or as a band on the fatigue card?
- How much specialty depth is needed before a student feels the operator's role is distinct?

## Acceptance criteria

- [ ] A student can hire an operator and assign a tractor task without reading JSON or a tool name.
- [ ] Hiring with no role chosen produces an operator.
- [ ] Skill, wage and shift show their valid ranges and reject outside values.
- [ ] The qualification checklist is shown before assignment and blocks with reasons.
- [ ] Spray requires both certificates, haul requires skill plus CDL or exemption, specialty work requires the specialty.
- [ ] Exhaustion at fatigue 90 blocks assignment and offers rest or reassignment.
- [ ] Overtime hours and 1.5x pay are shown before and after.
- [ ] Calibration and cold-start delays are visible before booking.
- [ ] The result appears in the journal/inbox and a refused assignment changes nothing.
- [ ] Wage and shift inputs are bounded, unit-labelled (`¢/h`, `h`) and defaulted, and an out-of-band value is kept with an error and a suggested valid one.
- [ ] The assign dialog shows the full checklist, hours, overtime at 1.5x (estimate) and cold-start delay before confirm, and ends in a receipt.
- [ ] No checklist row is red without its reason and fix button on the same row.
- [ ] Operator card and assignment dialog are axe clean, keyboard-complete with Escape and focus return, and overflow-free at 360 px.
- [ ] A test names the behaviour: spray needs both certificates, fatigue 90 blocks assignment, and a refusal leaves hours unchanged.

## Core dependencies (out of scope)

- Wage bands, skill ranges, fatigue rates, no-show and injury probabilities are engine calibration.
- Certification exam definitions and machine specialty requirements are catalog and engine rules.
- The wage-band key versus role-string naming is an engine/catalog detail the UI surfaces only as a plain wage label.
- Calibration and cold-start machinery state are engine values.
