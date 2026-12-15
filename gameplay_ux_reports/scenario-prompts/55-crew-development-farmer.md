# Crew development - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/55-crew-development-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk already carries crew cards with specialty, skill, fatigue, certifications, spend limit, exam attempts and retry day, blocked capabilities with alternatives, withheld pay and duties; a delegation board with four lanes; a certification ledger; coverage gaps; a payroll board and employer obligations; and a guided task wizard that refuses a worker below the task's minimum skill; but there are no performance scores with sample sizes, no hire market, no spend-authority control, no specialty assignment surface, no standing-duty round card and no season crew page.

## What the prompt asks for

- See each worker as a record: role, skill, certifications, specialty, spend limit, standing duties and three rolling scores with sample sizes.
- Assign specialties from a closed list with skill floors and a clear rejection path when the floor is not met.
- Train and certify: paid skill gain, seeded exams, and named safety certificates that gate dangerous work.
- Set spend authority in dollars that delegation checks, with an approval path above it.
- Build rosters: standing duties, rounds and gaps that actually materialize on the farm.
- Read the scores: quality, reliability and review discipline stay separate, and a failed review has a pay consequence.
- Reconcile the season: hiring, training, certification, wages, withholding, incidents and output to NAV.
- Screens: People desk with Worker record, Training room, Roster board and Performance review; suggestion cards; journal and inbox.
- Feedback: fee, expected gain, exam odds and what a change unlocks before commitment; the updated record, journal line, payroll accrual and withheld pay after.
- Never hide a failed exam, a withheld payment, or a score that is provisional rather than settled.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Worker record with role, skill, specialty, certs, limit | partial | partial | no | `WorkerCard`: specialty text, skill, wage, fatigue band, certifications, cert attempts and retry day, spend limit, blocked capabilities with alternatives, duties overdue, withheld pay (`people-desk.tsx:290-491`; `workerReadiness` at `crew-plan.ts:986-1058`) |
| Three scores: quality, reliability, review discipline | no | no | no | No score card anywhere; only a per-task `workQuality` string in the delegation board (`people-desk.tsx:1356-1360`) |
| Score sample size and "provisional" label | no | no | no | Nothing carries a sample size or a provisional state |
| Specialty assignment with floor refusal and gap | partial | partial | no | The specialty is displayed with a note (`people-desk.tsx:326-328`, `:401-404`); assignment is the generic `manage_workforce` form (`action-catalog.ts:674-678`), not a closed picker with floors |
| Train with fee and skill gain | partial | partial | no | `train-worker` verb (`action-catalog.ts:681-685`); Training & exams card (`people-desk.tsx:1892+`); `trainingProgress` reads certs, attempts, retry day and training days (`crew-plan.ts:854-898`) |
| Certify with seeded exam, pass/fail and retry date | partial | partial | no | Cert attempts and retry day on the card (`people-desk.tsx:371-387`); certification ledger (`:1169-1208`; `crew-plan.ts:827-852`); no exam odds, no result card |
| Spend authority in dollars with an approval path | partial | partial | no | Read-only spend limit text (`people-desk.tsx:383-387`) and foreman policies (`:559-678`; `crew-plan.ts:1091-1118`); no bounded control, no approval path in the UI |
| Roster duties with last completion and next due | partial | partial | no | Delegation board lanes with due day and review state (`people-desk.tsx:1265-1424`); duties list (`:1740-1765`); no standing-duty round card with last/next |
| Coverage gaps with reasons | yes | partial | no | `CoverageGapList` with injured, ill, time-off, fatigued and low-morale reasons and a response line (`people-desk.tsx:679-707`; `crew-plan.ts:629-696`) |
| Hire market with candidate cards | partial | partial | no | `hire-worker` action (`action-catalog.ts:667-671`); the tool supports a seeded candidate index (`labor.ts:322`), but the UI is a generic form |
| Payroll, withholding and obligations | yes | partial | no | Payroll board with deadline and hold (`people-desk.tsx:995-1168`; `crew-plan.ts:697-810`); Employer obligations card (`:898+`; `protocol.ts:1764-1776`) |
| Season crew reconciliation to NAV | no | no | no | No crew section in `season-recap.ts` |
| In-dialog receipt with skill delta, fee, unlocked work | partial | partial | no | The generic action receipt (`action-dialog.tsx:443-457`) has no crew-specific block |
| Empty state | partial | partial | no | "No workers are employed yet." in the roster (`people-desk.tsx:1597-1601`); no teaching empty state or starter hand |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- No performance scores. Quality, reliability and review discipline are never shown separately, with no sample size and no provisional label (`people-desk.tsx:290-491` shows none).
- No hire market. Hiring is a generic form (`action-catalog.ts:667-671`), even though the tool can draw a seeded candidate (`labor.ts:322`); there are no candidate cards with skill, reliability, wage and certifications.
- No spend-authority control. The limit is a text badge (`people-desk.tsx:383-387`); there is no bounded dollar slider, no worked example and no approval path above it.
- No specialty assignment surface. The specialty is text plus a note (`:326-328`), and assignment is buried in the generic workforce form; below-floor options are not listed with the gap and a training link.
- No worker record tabs. The card is a long stack rather than Specialty, Certifications, Authority, Duties and Performance tabs, and there is no one enabling action per tab.
- No exam result card with the fee spent and the retry date; the retry day only appears as a line on the card (`:371-387`).
- No standing-duty round card with last completed and next due; the roster board in the prompt does not exist as a guided surface.
- No season crew page: hiring, training, certification, wages, withholding, incidents and output are not reconciled to NAV.
- No receipt that names the skill or score delta, the fee or withheld pay, the work unlocked and the next exam date.

## Proposed UX

- **People desk** keeps its cards but gains a **Worker record** with five tabs - Specialty, Certifications, Authority, Duties, Performance - and a header: name, role, skill, specialty, certification count, spend limit, duties overdue.
- **Specialty tab:** a closed picker grouped by skill floor; below-floor options stay listed and disabled with the gap written out ("needs 3, has 2") and a training link that opens the cheapest course. Confirm shows the fee and what the specialty unlocks.
- **Authority tab:** a dollar slider from 0 to the owner's approval cap, defaulted to the current limit, with a worked sentence ("This authorizes work up to $1,200; above that, you approve") and the delegation consequence. Delegation checks the limit and qualification side by side before queueing.
- **Certifications tab:** courses and certificates as cards with fee, skill gain, exam odds labelled published or unknown, and the certificates they can grant. A failed exam leaves a result card with the fee spent and the retry date.
- **Duties tab:** standing duties with interval, assignee, last completed and next due; overdue rounds called out; a round can be run from the row and records completion once.
- **Performance tab:** three separate scores - quality, reliability, review discipline - each with a value, a sample size, a trend word, and "provisional" when the sample is thin. A failed review shows the withheld pay and links to the payroll line.
- **Training room, Roster board and Gap list** stay as their own sections: the gap list names every unfilled requirement with the worker and the cost to close it.
- **Hire market:** candidate cards with skill, reliability, wage and certifications; hiring shows the onboarding ramp and the wage over the season.
- **Receipt:** each training, certification, limit change and review ends on a receipt - skill or score delta, fee or withheld pay, work unlocked, next exam date - with "Do another".
- **Primary flow:** read the record -> assign a specialty -> train -> certify -> set a limit -> set a duty -> review the work.
- **Empty state:** "No workers yet. The hire market opens with one hand; a specialty comes after the first week of work."

## Data and server needs

- Publish per-worker performance scores with sample sizes and a provisional flag; today only per-task `workQuality` exists (`people-desk.tsx:1356-1360`).
- Publish the specialty catalog as a closed list with skill floors, labels and the courses that close each gap; `workerReadiness` carries the current specialty and note only (`crew-plan.ts:996-1010`).
- Publish exam odds or return "unknown", and the fee and retry date per attempt (`crew-plan.ts:854-898` already reads attempts and retry day).
- Publish the spend limit and the owner approval cap as one pair so the slider can be bounded (`protocol.ts` readiness, `crew-plan.ts:1012`).
- Publish standing-duty rows (duty, interval, assignee, last completed, next due) rather than only task records.
- Publish hire-market candidates with their seeded attributes.
- Add a season aggregation of hiring, training, certification, wages, withholding, incidents and output.
- Any value the engine does not publish (exam odds, a score before a review) keeps an honest unavailable or provisional state.

## Accessibility

- Score cards show a value, a sample size and a trend word, never a sparkline alone.
- Money and hours carry units; spend authority is always in dollars with a worked example.
- Tables are keyboard-navigable and sortable; worker tabs support arrow keys (the herd page's tab pattern at `animals-desk.tsx:1853-1885` is the model).
- The slider is a real range input with a 44 px thumb and a numeric spinbox alternative.
- Reduced motion removes score count-ups; final values are shown.
- Plain 8th-grade copy; specialty, autonomy and withholding are explained on first use.
- At 360 px the worker tabs, training cards and roster board stack without horizontal overflow; axe is clean with the training dialog open.
- Each score's accessible name carries its value, sample size and trend word.

## Player mental model and learnability

- **Prerequisites:** skill is learned, people get tired, and authority can be delegated.
- **Likely misconception:** that a specialty is just a label, or that more workers always means more output. Floors and gates must be visible, and rest and review must matter.
- **First success:** training a hand and watching them qualify for a task they could not take before.
- **Teaching order:** specialty -> training -> certification -> spend limit -> roster -> review.
- **Safe practice:** practice mode; reassignment is reversible and every paid action is previewed.

## Usability risks

- **A worker is assigned beyond their skill** - prevention: the floor and the gap are shown on the assignment (the task wizard already refuses a shortfall, `worker-task-wizard.tsx:55-70`); recovery: train or pick another hand.
- **Spend authority is in the wrong unit** - prevention: dollars plus what it buys; recovery: the delegation preview names both.
- **A low score is read as final** - prevention: the sample size and "provisional" label; recovery: more reviews and the trend.
- **A failed exam is hidden** - prevention: a result card with the retry date; recovery: the training tab.
- **A duty looks done because the roster says so** - prevention: last-completed and next-due are both shown; recovery: run the round.
- **A specialty option is disabled with no reason** - prevention: below-floor options stay listed with the gap and a training link; recovery: the cheapest course that closes it.
- **The spend limit is read as a budget rather than an authority** - prevention: "authorizes work up to $1,200" plus the approval path; recovery: the delegation preview names both amounts.

## Emotional experience and pacing

- **Before:** curiosity about the people you hire.
- **During:** the investment feeling - paying for training and waiting for it to pay off.
- **After:** pride when a hand you trained clears a task alone.
- **Peak and ending:** the peak is the first fully certified crew; the ending is the season crew page. Remove the feeling of disposable labour: every worker has a record you can read.

## Juice and feedback moments

- **Specialty assigned** (level 2): the specialty chip lands and the eligible tasks light up; reduced motion: static chip; sound: one warm tone, opt-in.
- **Certification passed** (level 3, milestone): the exam card flips to pass and the certificate seals onto the record; reduced motion: static seal; sound: a short celebratory chime, opt-in.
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
- [ ] Scores show value, sample size and "provisional" when thin.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the spend-limit approval path.

## Core dependencies (out of scope)

- Skill factors, specialty floors, exam seeding and spend-authority limits are engine rules.
- Standing-duty materialization, reliability rolls and task grading are engine/Night models.
- Wage, withholding, payroll and morale/resignation settlement are engine truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
