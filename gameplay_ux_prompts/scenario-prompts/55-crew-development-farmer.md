# Crew-development farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/55-crew-development-farmer.md`. Focus: the Guided Farm experience of turning raw hires into a skilled, certified, reliable crew over a full season.

## Player fantasy

You build people, not just a payroll. A hand arrives raw; you give them a specialty, pay for the exam, set a limit they can grow into, and watch their work get better. The fantasy is mentorship with a scoreboard you can read honestly: quality, reliability and review discipline each move for reasons you can see, and the crew you end the season with is one you made.

## Goals

- **See each worker as a record**: role, skill, certifications, specialty, spend limit, standing duties and three rolling scores with sample sizes.
- **Assign specialties**: a closed list with skill floors, and a clear rejection path when the floor is not met.
- **Train and certify**: paid skill gain, seeded exam outcomes, and named safety certificates that gate dangerous work.
- **Set spend authority**: a limit in dollars that delegation checks, with an approval path above it.
- **Build rosters**: standing duties, rounds and gaps that actually materialize on the farm.
- **Read the scores**: quality, reliability and review discipline stay separate, and a failed review has a pay consequence.
- **Reconcile the season**: hiring, training, certification, wages, withholding, incidents and output to NAV.

## Where it appears

- **Guided Farm:** the People desk with the Worker record, Training room, Roster board and Performance review; suggestion cards ("Maria is 1 skill point from the herd specialty"); journal and inbox results.
- **Manual:** the workforce and labor tool groups (hire market, specialty, train, certify, spend limit, roster, coach, warn, autonomy) with entity pickers - brief here.
- **AI cockpit:** the worker calls made, the score deltas and any rejected call with its code - brief here.

## Core loop

1. **Notice** the worker record or the gap list: an unmet floor, an expiring certificate, an overdue duty, a falling reliability score.
2. **Choose** the investment: train, certify, reassign, raise a limit, set a duty, coach.
3. **Confirm** after a preview of cost, expected gain, exam odds and what the change unlocks.
4. **See** the result: the skill or certificate updates, the score moves, the task qualifies, the journal records it.
5. **Plan** the next step - the next exam window, the next duty round - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse the hire market | People desk > Hire | Filters | Candidate cards with skill, reliability, wage and certifications |
| Hire | Hire card | Candidate, role, wage | Adds the worker with an onboarding ramp |
| Assign a specialty | Worker record > Specialty | Specialty | Sets the role if the skill floor is met; otherwise refuses with the gap |
| Train | Training room | Worker, course | Pays the fee and raises skill |
| Certify | Training room | Worker, certificate | Takes the seeded exam; passes or fails with a retry date |
| Set a spend limit | Worker record > Authority | Limit in dollars | Allows delegation up to that amount |
| Set a standing duty | Roster board | Duty, interval, worker | The crew performs it on schedule, including at night |
| Run a round | Roster board | Duty | Executes the round and records completion once |
| Delegate | Delegation queue | Task, worker | Queues the task; checks the limit and qualification |
| Review | Review inbox | Task, verdict | Grades the work; a failure withholds pay |
| Coach or warn | Worker record > Actions | Worker, note | Moves morale and conduct, never the quality score directly |
| Set autonomy | Worker record > Autonomy | Policy | Decides what the worker can do without review |

- **Spend authority:** a bounded dollar slider (0 to the owner's approval cap) with a default of the current limit and a worked example sentence, never a raw number field.
- **Train and certify:** worker and course are pickers with fee, skill gain and the certificates they can grant on the row; exam odds are labelled published or unknown.
- **Assign a specialty:** a closed picker grouped by skill floor, with below-floor options disabled and the gap written out ("needs 3, has 2").
- **Delegate:** the task is picked from the queue and the worker from qualified hands; the limit check and qualification check are shown side by side before it queues.

## Screens and panels

- **Worker record:** a header with name, role and skill, then tabs for Specialty, Certifications, Authority, Duties and Performance. Each tab shows the current state and the one enabling action.
- **Training card:** course name, fee, skill gain, exam pass odds if published, and the certificates it can grant.
- **Spend authority control:** a dollar slider with a plain sentence ("This authorizes work up to $1,200; above that, you approve").
- **Roster board:** duties with interval, assignee, last completed and next due; overdue rounds are called out.
- **Performance card:** quality, reliability and review discipline as three scores, each with a sample size, a trend and "provisional" when the sample is thin.
- **Gap list:** every unfilled requirement - specialty, certificate, duty - with the worker and the cost to close it.
- **Empty state:** "No workers yet. The hire market opens with one hand; a specialty comes after the first week of work."

## Feedback and consequences

- **Before commitment:** fee, expected skill gain, exam odds, the work unlocked, the wage over the season, and the approval consequences of a limit.
- **After commitment:** the updated record, the journal line, the payroll accrual, and any withheld pay.
- **Warnings:** unqualified worker, over the spend limit, overdue duty, low reliability, expiring certificate.
- **Never hide:** a failed exam, a withheld payment, or a score that is provisional rather than settled.
- **In-dialog receipt:** each training, certification, limit change and review ends on a receipt - the skill or score delta, the fee or withheld pay, the work unlocked and the next exam date - with a "Do another".
- **Deal visible before commitment:** the training card shows fee, expected gain and exam odds; the delegation dialog names the task cost and the limit side by side before it queues.

## Progression and unlocks

- **New player:** one hire and one task; the record starts with a specialty tab greyed until the first week.
- **Early:** the first specialty and the first certificate.
- **Mid game:** spend limits, standing duties and autonomy policies.
- **Later:** a fully certified crew, coaching, and a season performance summary.

## Failure and recovery

- "This worker's skill (2) is below the specialty floor (3). Train first." -> The training card shows the cheapest course that closes the gap.
- "The exam was failed. The fee is spent; the next attempt is in 7 days." -> The result card keeps the date and the retry.
- "This work order costs more than the hand's spend limit. Approve it yourself or raise the limit." -> The delegation dialog names the amount and the limit.
- "A standing duty was missed yesterday. The crew shows 1 overdue round." -> The roster board names the duty and the assignee.
- "No reviews yet: this score is unestablished, not zero." -> The performance card explains the sample size.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- This is the workers feature: crew pools, duties, owner hours and contractor capacity are the player's own decisions.
- Standing duties and duty rounds run at night; the morning board shows what completed and what was skipped.
- The scheduler uses each worker's skill, specialty and certificate for qualification; a person, not an automation, decides who to develop.

## Accessibility and comfort

- Score cards show a value, a sample size and a trend word, never a sparkline alone.
- Money and hours carry units; spend authority is always in dollars with a worked example.
- Tables are keyboard-navigable and sortable; the worker tabs support arrow keys.
- Reduced motion removes score count-ups; the final values are shown.
- Plain 8th-grade copy; "specialty", "autonomy" and "withholding" are explained on first use.
- At 360 px the worker record tabs, training cards and roster board stack without horizontal overflow; the slider and tab rows keep 44 px targets, and axe reports no serious/critical violations with the training dialog open.
- Each score's accessible name carries its value, sample size and trend word, never a sparkline alone.

## Player mental model and learnability

- **Prerequisites:** the student knows skill is learned, people get tired, and authority can be delegated.
- **Likely misconception:** that a specialty is just a label, or that more workers always means more output. Floors and gates must be visible, and rest and review must matter.
- **First success:** training a hand and watching them qualify for a task they could not take before.
- **Teaching order:** specialty -> training -> certification -> spend limit -> roster -> review.
- **Safe practice:** practice mode; reassignment is reversible and every paid action is previewed.

## Usability risks

- **A worker is assigned beyond their skill** - prevention: the floor and the gap are shown on the assignment; recovery: train or pick another hand.
- **Spend authority is in the wrong unit** - prevention: dollars plus what it buys; recovery: the delegation preview names both.
- **A low score is read as final** - prevention: the sample size and "provisional" label; recovery: more reviews and the trend.
- **A failed exam is hidden** - prevention: a result card with the retry date; recovery: the training tab.
- **A duty looks done because the roster says so** - prevention: last-completed and next-due are both shown; recovery: run the round.
- **A specialty option is disabled with no reason** - prevention: below-floor options stay listed with the gap and a training link; recovery: the cheapest course that closes it.
- **A low score is read as settled** - prevention: "provisional, 2 reviews" sits beside the value; recovery: more reviews and the trend.
- **The spend limit is read as a budget rather than an authority** - prevention: dollars plus what it buys ("authorizes work up to $1,200") and the approval path above it; recovery: the delegation preview names both amounts.

## Emotional experience and pacing

- **Before:** curiosity about the people you hire.
- **During:** the investment feeling - paying for training and waiting for it to pay off.
- **After:** pride when a hand you trained clears a task alone.
- **Peak and ending:** the peak is the first fully certified crew; the ending is the season crew page. Remove the feeling of disposable labour: every worker has a record you can read.

## Juice and feedback moments

- **Specialty assigned** (level 2): the specialty chip lands and the eligible tasks light up; reduced motion: static chip; sound: one warm tone, opt-in.
- **Certification passed** (level 3): the exam card flips to pass and the certificate seals onto the record; reduced motion: static seal; sound: a short celebratory chime, opt-in.
- **Duty round completes** (level 2): the round row checks off and the next due date advances; reduced motion: static row; sound: none.

## Open questions

- How much worker personality is useful before it distracts from the management read?
- Should scores be visible before the first review, or only after a sample?
- How do we teach spend authority without turning it into an accounting lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A specialty assignment is refused below the skill floor with the gap and the training link.
- [ ] A failed exam is shown with its fee and retry date.
- [ ] Spend authority is shown in dollars and checked at delegation with an approval path.
- [ ] A standing duty shows its round, last completion and next due.
- [ ] Quality, reliability and review discipline are shown separately with sample sizes.
- [ ] Withheld pay from a failed review appears on the payroll line.
- [ ] Workers, courses, specialties and duties are pickers; no raw id or tool name appears on the People desk.
- [ ] Spend authority is a bounded dollar control with a worked example and a default from the current limit; delegation checks it and offers approval.
- [ ] A below-floor specialty is disabled with the gap and a training link in words.
- [ ] Scores show value, sample size and "provisional" when thin, and a failed review's withheld pay appears on the payroll line.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the spend-limit approval path.

## Core dependencies (out of scope)

- Skill factors, specialty floors, exam seeding and spend-authority limits are engine rules.
- Standing-duty materialization, reliability rolls and task grading are engine/Night models.
- Wage, withholding, payroll and morale/resignation settlement are engine truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
