# Crew-development farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/55-crew-development-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk is the strongest of the six scenario surfaces with a crew hierarchy of per-worker cards, availability coverage gaps, an hourly payroll board, a certification ledger, training and exam progress, a task queue and a guided task wizard, but worker-record tabs, specialty floors, spend authority, performance scores with sample sizes, duty rounds and coaching or autonomy controls are missing or reachable only through generic forms.

## What the prompt asks for

- See each worker as a record: role, skill, certifications, specialty, spend limit, standing duties and three rolling scores with sample sizes.
- Assign specialties from a closed list with skill floors and a clear rejection path when the floor is not met.
- Train and certify: paid skill gain, seeded exam outcomes and named safety certificates that gate dangerous work.
- Set spend authority: a dollar limit that delegation checks, with an approval path above it.
- Build rosters: standing duties, rounds and gaps that actually materialize on the farm.
- Read the scores: quality, reliability and review discipline stay separate, and a failed review has a pay consequence.
- Reconcile the season: hiring, training, certification, wages, withholding, incidents and output to NAV.
- A People desk with a Worker record, Training room, Roster board and Performance review, plus suggestion cards and journal results.
- A specialty refusal with the gap, a failed exam with its fee and retry date, spend authority in dollars, a duty round with last completion and next due.
- Warnings for an unqualified worker, over-limit spend, an overdue duty, low reliability and an expiring certificate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Worker record with Specialty, Certifications, Authority, Duties and Performance tabs | partial | partial | no | `people-desk.tsx:187-266` worker cards show role, skill, wage, fatigue, morale and cert badges; `809-853` is a flat field list; no tabs |
| Assign a specialty with the floor and a rejection gap | partial | yes | partial | `manage_workforce action=specialty` (`registry/workforce.ts:213-234`); floors `workforce.ts:39-45`; `setWorkerSpecialty` `959`; the UI never shows a floor or the gap |
| Train and certify with fee, gain, odds and the certificate | partial | yes | partial | `train-worker` action `action-catalog.ts:438-444`; `train_worker` `labor-training.ts:24-162` ($125, +0.1, cap 2.0); `manage_workforce certify` `registry/workforce.ts:262-283` with seeded exams `workforce.ts:55-63`; Training & exams card `people-desk.tsx:996-1041` shows certs, attempts and retry day only |
| Spend authority control with a plain sentence | partial | partial | no | `manage_workforce action=spend_limit` (`registry/workforce.ts:201-212`); `setSpendLimit` `workforce.ts:850`; no slider, no sentence, and the limit is absent from the worker projection (`observation.ts:1049-1065`) |
| Roster board: duty, interval, assignee, last completed, next due | partial | partial | no | `manage_workforce action=roster` (`registry/workforce.ts:92-128`); `setStandingDuty` `workforce.ts:312`; task queue table `people-desk.tsx:887-955` from `crew-plan.ts:277-319`; duties list `783-805` |
| Run a duty round | partial | partial | no | `manage_workforce action=run_round` (`registry/workforce.ts:161-182`); `runDutyRound` `workforce.ts:496`; no dedicated Guided verb |
| Delegate with limit and qualification checks | partial | yes | partial | `assign-task` `action-catalog.ts:459-465`; `delegate_work_order` `delegation.ts:276`; `withinSpendAuthority` `workforce.ts:30` |
| Review with a verdict and withheld pay | partial | partial | no | `verify_task` `delegation.ts:69`; withholding `labor.ts:444-462`; `get_worker_performance` returns `reviewWithheldCents` (`labor-performance.ts:142-145`); no UI shows it |
| Coach or warn | partial | yes | no | `coach_worker` and `warn_worker` (`labor-performance.ts:23-64`); they surface as quick-action buttons through the `worker` regex (`people-desk.tsx:33-39`) but have no record or result card |
| Autonomy policy | no | yes | no | `set_autonomy_policy` (`labor-performance.ts:69-106`); its tool name matches no desk regex (`people-desk.tsx:33-39`), so it never appears in the People desk |
| Performance card: quality, reliability, review discipline with sample size and provisional label | no | no | no | `workerPerformanceReport` (`worker-performance.ts:368-403`) publishes score, tier, reliability, tasks, coaching, warnings and rework; `get_worker_performance` is never called in `_astro` |
| Gap list with the worker and the cost to close | partial | partial | no | Coverage gaps are absence only (`crew-plan.ts:518-552`, `people-desk.tsx:634-644`); no specialty or certificate gap with cost |
| Hire market with candidate cards | partial | partial | no | `hire-worker` action `action-catalog.ts:425-430`; `get_hire_market` `labor.ts:896`; both appear as quick actions but there is no candidate card |
| Warnings: unqualified, over limit, overdue duty, low reliability, expiring certificate | partial | partial | no | Coverage gaps and absence hints (`crew-plan.ts:359-394`); `suggestions.ts:276-289` rests a fatigued worker; no certificate expiry or limit warning |
| Accessibility: values with sample size and trend word, units, keyboard tables, reduced motion | partial | partial | partial | Tables carry captions and row headers (`people-desk.tsx:387-419,659-722,899-951`); `MetricGauge` `game-ui.tsx:45-85`; no sortable table, no score card, reduced motion `global.css:216-232` |

Legend: yes = surfaced and usable; partial = exists but incomplete, buried or read-only; no = absent.

## Gaps

- The workforce seam is not projected: specialty, spend limit, exam attempts, next attempt day, review threshold and auto-verify exist in state and `desks.readiness.crew` but not in `context.workers` (`observation.ts:1049-1065`), so the desk can only guess.
- No worker record tabs: the record detail is a generic field list (`people-desk.tsx:809-853`) with no Specialty, Authority, Duties or Performance sections.
- Specialty floors and exam odds are engine-only (`workforce.ts:39-45,58-63`); a refusal returns a code without the gap or the training link.
- Spend authority is a raw cents field in a long schema form; nothing says what the number buys, and the delegation preview cannot name the limit.
- Performance is unread: `get_worker_performance` exists (`labor-performance.ts:108-151`) and the People desk never calls it, so quality, reliability, sample size and `provisional` never appear.
- Withheld pay is invisible: `failedReviewWithholdingCents` (`labor.ts:444-462`) is computed but the payroll board states it projects rates only (`people-desk.tsx:382-384`).
- The duty board lacks last-completed and next-due per standing duty even though `manage_workforce gaps` returns `lastDoneDay` (`registry/workforce.ts:189-195`).
- `set_autonomy_policy` is unreachable from the desk by its name filter, and `coach_worker`/`warn_worker` open forms with no result card or record of the coaching count.
- No certificate expiry warning and no suggestion card for a specialty one point away.
- No season crew page: `season-recap.ts:139-163` has no hiring, training, wages or incident lines.

## Proposed UX

- **People desk, reordered around one worker:** the crew hierarchy stays, but selecting a worker opens a record drawer with tabs - Specialty, Certifications, Authority, Duties, Performance - each showing the current state and one enabling action.
- **Specialty tab:** the closed list with each floor, the worker's skill, and a refusal line "Skill 2.0 is below the herd floor 3.0 - the cheapest course that closes it costs $125"; the action is disabled with that reason, not a bare code.
- **Certifications tab:** certificate chips with expiry, the exam card with fee, pass odds if published, retry date and the last result.
- **Authority tab:** a dollar slider with the sentence "This authorizes work up to $1,200; above that, you approve", plus a worked example of one delegated job.
- **Duties tab:** standing duties with interval, assignee, last done and next due, an overdue callout, and a `Run this round` button.
- **Performance tab:** three separate rows - quality, reliability, review discipline - each with value, sample size, trend word and `Provisional` when the sample is thin; withheld pay sits under the payroll line with the failed task that caused it.
- **Roster board:** duties grouped by next due, with the morning board showing what completed and what was skipped overnight.
- **Gap list:** every unfilled requirement - specialty, certificate, duty - with the worker and the cost to close, sorted by cost.
- **Primary flow:** the gap list names "Maria needs 1 skill point for the herd specialty" -> open her record -> Specialty explains the floor -> Training offers the cheapest course with fee and gain -> pay and confirm -> the certificate or skill updates -> the task she could not take becomes eligible -> the payroll line reflects the change.

## Data and server needs

- Add a typed `desks.workforce` view (`protocol.ts:931-962`) carrying the seams from `workerSeams`: specialty, min skill, spend limit, cert attempts, next attempt day, review threshold and auto-verify (`workforce.ts:39-68`, `worker-performance.ts:198-268`).
- Include `workerPerformanceReport` (quality, tier, reliability, morale band, resignation risk, tasks, coaching, warnings, rework) and `delegationQuality` in the desk projection (`worker-performance.ts:368-403`).
- Publish the withholding amount per worker (`labor.ts:444-462`) beside the payroll rate.
- Expose standing duties with `lastDoneDay`, `intervalDays` and next due (`registry/workforce.ts:183-200`).
- Expose exam odds and fee (`workforce.ts:58-63`) and the specialty floor table in the specialty form.
- Project hire-market candidates with skill, reliability, wage band and certifications from `get_hire_market` (`labor.ts:896`).

## Accessibility

- Score cards show a value, a sample size and a trend word, never a sparkline alone.
- Money and hours carry units; spend authority is always in dollars with a worked example.
- Tables stay keyboard-navigable and gain sort headers; worker tabs support arrow keys like the herd tablist (`animals-desk.tsx:608-626`).
- Reduced motion removes score count-ups; final values are shown (`global.css:216-232`).
- Plain 8th-grade copy; specialty, autonomy and withholding explained on first use and added to `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** the student knows skill is learned, people get tired, and authority can be delegated.
- **Likely misconception:** a specialty is just a label, or more workers always means more output. Floors and gates must be visible, and rest and review must matter.
- **First success:** training a hand and watching them qualify for a task they could not take before.
- **Teaching order:** specialty -> training -> certification -> spend limit -> roster -> review.
- **Safe practice:** practice mode; reassignment is reversible and every paid action is previewed.

## Usability risks

- **A worker is assigned beyond their skill** - prevention: the floor and the gap are shown on the assignment; recovery: train or pick another hand.
- **Spend authority is in the wrong unit** - prevention: dollars plus what it buys; recovery: the delegation preview names both.
- **A low score is read as final** - prevention: the sample size and `Provisional` label; recovery: more reviews and the trend.
- **A failed exam is hidden** - prevention: a result card with the retry date; recovery: the training tab.
- **A duty looks done because the roster says so** - prevention: last-completed and next-due are both shown; recovery: run the round.
- **Trust risk - withheld pay vanishes from the payroll line** - prevention: the performance tab and payroll show the same withheld amount; recovery: the failed task link.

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

## Core dependencies (out of scope)

- Skill factors, specialty floors, exam seeding and spend-authority limits are engine rules.
- Standing-duty materialization, reliability rolls and task grading are engine/Night models.
- Wage, withholding, payroll and morale/resignation settlement are engine truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - The workforce seam is not projected: specialty, spend limit, exam attempts, next attempt day, review threshold and auto-verify exist in state and `desks.readiness.crew` but not in `context.workers` (`observation.ts:1049-1065`), so the desk can only guess.
  - No worker record tabs: the record detail is a generic field list (`people-desk.tsx:809-853`) with no Specialty, Authority, Duties or Performance sections.
  - Specialty floors and exam odds are engine-only (`workforce.ts:39-45,58-63`); a refusal returns a code without the gap or the training link.
  - Spend authority is a raw cents field in a long schema form; nothing says what the number buys, and the delegation preview cannot name the limit.
  - Performance is unread: `get_worker_performance` exists (`labor-performance.ts:108-151`) and the People desk never calls it, so quality, reliability, sample size and `provisional` never appear.
  - Withheld pay is invisible: `failedReviewWithholdingCents` (`labor.ts:444-462`) is computed but the payroll board states it projects rates only (`people-desk.tsx:382-384`).
  - The duty board lacks last-completed and next-due per standing duty even though `manage_workforce gaps` returns `lastDoneDay` (`registry/workforce.ts:189-195`).
  - `set_autonomy_policy` is unreachable from the desk by its name filter, and `coach_worker`/`warn_worker` open forms with no result card or record of the coaching count.
  - No certificate expiry warning and no suggestion card for a specialty one point away.
  - No season crew page: `season-recap.ts:139-163` has no hiring, training, wages or incident lines.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
