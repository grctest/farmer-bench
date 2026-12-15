# Preventive herd health - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/48-preventive-herd-health-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page already shows a Herd work card with fridge temperature, excursion count, vaccine efficacy, open sessions and drench resistance, and its Health tab gathers withdrawal clocks, mineral safety, alerts and the sale gate, while Manual offers schedule_health_programme, run_herd_diagnostic and husbandry vaccinate; but there is no Health Programme screen, no due/overdue list, no diagnostic band result surface, no vaccine inventory or cold-chain log, no coverage card and no season reconciliation.

## What the prompt asks for

- See the programme: every scheduled task, what is due or overdue, the last result, coverage, fridge state, quarantine and the next enabling action.
- Schedule well: set tasks by interval, read due dates across the year boundary, and know whether a diagnostic can run early or only when due.
- Run diagnostics: submit samples with the operator's real skill, read a noisy result honestly, and see what it changes - production, treatment or sale.
- Route vaccination: the right vaccine to the right herd, no duplicate doses or charges, and which disease risks actually consume coverage.
- Keep the fridge cold: watch temperature and excursions, recover after a power outage, and know how efficacy decayed.
- Understand coverage: farm-wide and per-herd, and whether coverage affects disease risk only or sale eligibility too.
- Weigh the programme: reconcile prevention cost against what it avoided in a complete-programme season and a deliberate-gap season.
- Screens: Herd Health card, Health Programme screen with Today, Schedule, Diagnostics, Vaccines, Cold chain, Coverage and History tabs; suggestion cards; journal and inbox.
- Feedback: task cost, vet charge, vaccine cost, expected efficacy, created due date and coverage change before commitment; the record, fridge efficacy used, coverage delta and next due date after; warnings for overdue task, warm fridge, falling efficacy, low coverage and quarantine.
- Never hide that a diagnostic is a band, that a fridge is not measured for this herd, or whether coverage affects sale eligibility or only infection risk.
- Accessibility: full keyboard path, no colour-only states, units everywhere, fridge log and coverage text summaries, reduced motion, 8th-grade copy, 360 px stacking and a fridge accessible name that includes its source.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Programme overview: due, overdue, last result, coverage, quarantine | partial | partial | no | Herd work sessions list (`animals-desk.tsx:119-139`); fridge/efficacy badges (`:100-118`); Health tab (`:1968-1979`); sale gate (`herd-plan.ts:781-830`) |
| Fridge temperature, excursions, efficacy | partial | partial | no | Badges "Fridge N °C", "Excursions N", "Vaccine efficacy N%" (`animals-desk.tsx:111-117`); engine tracks excursions (`herd-work.ts:631-663`) and efficacy (`vaccine-efficacy.ts:6-7`) |
| Schedule by interval with due-date preview | partial | yes | no | `schedule_health_programme` catalog action (`action-catalog.ts:632-637`); sessions carry scheduled day and year (`animals-desk.tsx:130-132`); no interval picker or preview |
| Diagnostics with operator skill and noisy band | partial | yes | no | `run_herd_diagnostic` action (`action-catalog.ts:520-526`); no result-band surface in the dashboard |
| Vaccinate with duplicate exclusion and fridge efficacy | partial | yes | no | `husbandry-vaccinate` (`action-catalog.ts:592-600`); no vaccine inventory, covered-animal list or duplicate warning |
| Cold-chain log, excursion minutes, service action | no | partial | no | Only the aggregate badge (`animals-desk.tsx:111-114`); no log, power action or decay history |
| Coverage: farm-wide and per-herd, what it gates | no | no | no | No coverage card; only the sale gate encodes quarantine and withdrawal (`herd-plan.ts:781-830`) |
| Quarantine card with reason and next action | partial | partial | no | `standstillReadout` (`herd-plan.ts:1302-1316`) and the sale gate banner (`animals-desk.tsx:1890-1894`); no dedicated quarantine card |
| Season reconciliation: cost versus avoided disease | no | no | no | No health aggregation in `season-recap.ts` |
| Programme suggestions | partial | partial | no | Herd-risk suggestion for heat/bedding/withdrawal (`suggestions.ts:227-258`); nothing for an overdue health task or a warm fridge |
| In-dialog receipt with efficacy and coverage delta | no | no | no | Generic action dialogs only |
| Empty state | no | no | no | No health-programme empty state |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- No Health Programme screen. Health is one card and one tab (`animals-desk.tsx:85-171`, `:1968-1979`), not the Today/Schedule/Diagnostics/Vaccines/Cold chain/Coverage/History set the prompt describes.
- No due/overdue list. Sessions are a flat list with kind, herd, day and cost (`animals-desk.tsx:119-139`); nothing sorts overdue first or attaches one action per row.
- No interval picker or due-date preview. `schedule_health_programme` is a schema form (`action-catalog.ts:632-637`), so "every 21 days" and the resulting due date are not shown before confirm.
- No diagnostic band. The action exists (`action-catalog.ts:520-526`) but no surface shows the result as a band with confidence and a "what this means" line.
- No vaccine inventory or duplicate exclusion. `husbandry-vaccinate` is a form (`action-catalog.ts:592-600`); the UI does not show doses, fridge requirement, covered animals or the animals already protected.
- No cold-chain card. The fridge is one number and an excursion count (`animals-desk.tsx:111-114`); there is no temperature log, excursion minutes, efficacy decay, power state or service action, though the engine holds them (`herd-work.ts:631-663`).
- No coverage card. Nothing separates farm-wide from per-herd coverage or states that coverage affects infection risk but not the sale gate.
- No quarantine card. Quarantine appears only inside the sale gate (`herd-plan.ts:1302-1316`).
- The fridge reading has no source label. A herd with no sensor cannot show "not measured for this herd"; the badge always shows a number.
- No receipt that keeps the fridge efficacy used, the coverage delta and the next due date.
- No season review of prevention spend against avoided disease.

## Proposed UX

- **Herd Health card on the farmstead map** opens a **Health Programme screen** with seven tabs - Today, Schedule, Diagnostics, Vaccines, Cold chain, Coverage, History - and a persistent header.
- **Header strip:** coverage percentage, tasks due, overdue, fridge temperature with efficacy, quarantine chip and vet account. Each is a number with a unit and an icon-plus-word state.
- **Today:** a due list sorted overdue first; each row is task, herd, due date, cost and a single action. Completing a task stamps it done and slides in the next due date.
- **Schedule:** a calendar of tasks with interval, next due and last done; a reschedule dialog explains how it moves the due date, including across the year boundary.
- **Diagnostics:** kind, herd and bounded sample count; the operator's skill is read-only with its source named. The result is a band with a confidence word and a "what this means" line that suggests a recheck rather than a diagnosis.
- **Vaccines:** inventory rows with fridge requirement, doses given, animals covered and a duplicate-dose warning. The animals field defaults to the uncovered animals and names the ones excluded.
- **Cold chain:** a temperature log, excursion minutes, efficacy decay, power source and a service action. When the engine has no reading for this herd, the card says "not measured for this herd" - never a zero.
- **Coverage:** two bars, farm-wide and per-herd, with the diseases they protect against and a note on what coverage gates (infection risk) and what it does not (sale).
- **History:** every task, result, vaccine and excursion as a filterable table.
- **Receipt:** each task, diagnostic and vaccination ends on a receipt with the record, the fridge efficacy used, the coverage delta and the next due date, plus "Do another".
- **Primary flow:** schedule -> do a task -> read a diagnostic -> vaccinate -> watch the fridge -> read coverage -> handle a quarantine.
- **Empty state:** "No health programme yet. Schedule your first vaccination to start the herd's preventive record."

## Data and server needs

- Project programme tasks (kind, herd, interval, due day, last done, cost, status) rather than only open sessions (`animals-desk.tsx:119-139`; engine sessions at `herd-work.ts:105`).
- Expose the diagnostic result as a band with confidence and a recheck hint from `herd-health-programme.ts`.
- Expose vaccine inventory (vaccine, doses, fridge requirement, animals covered, excluded duplicates) and the efficacy applied.
- Expose the fridge log: temperature samples, excursion minutes, reading source, efficacy decay and power state. The engine already tracks excursions (`herd-work.ts:631-663`) and efficacy (`vaccine-efficacy.ts:6-7`), and the protocol publishes `fridgeTempC` and `vaccineEfficacy` (`protocol.ts:3896-3898`).
- Add farm-wide and per-herd coverage with the diseases they affect and an explicit "gates infection risk, not sale" note.
- Add a season aggregation of programme cost against avoided disease and mortality.
- Make the source of the fridge reading explicit ("from the barn sensor" or "not measured for this herd").

## Accessibility

- Keyboard path: map -> Health card -> tab -> task -> dialog -> confirm; focus is trapped and restored.
- No colour-only states: due, overdue, quarantine, excursion and efficacy each have an icon and a word.
- Units everywhere: "48 head", "3.2 C", "40 min above range", "96% efficacy", "coverage 82%".
- The fridge log and coverage have text summaries and table toggles.
- Reduced motion removes the temperature gauge animation; the numbers are final. Sound is opt-in.
- 8th-grade copy; efficacy, excursion, coverage, quarantine and reportable disease are explained on first use (cold chain already at `glossary.ts:901`).
- At 360 px the due list, fridge log and coverage bars stack without horizontal overflow, rows and steppers keep 44 px targets, and axe reports no serious/critical violations with the vaccination dialog open.
- The fridge reading's accessible name includes its source ("3.2 C from the barn sensor" or "not measured for this herd"), matching the visible card.

## Player mental model and learnability

- **Prerequisites:** vaccines prevent disease; they can stop working if warm; a diagnostic is a sample, not a certainty; some diseases are reportable.
- **Likely misconception:** a done task means protected animals. The Vaccines tab must show efficacy and coverage separately from "task completed", with the fridge chip on the same card.
- **First success:** scheduling a task, doing it on time and seeing coverage rise.
- **Teaching order:** schedule -> do a task -> read a diagnostic -> vaccinate -> watch the fridge -> read coverage -> handle a quarantine.
- **Safe practice:** practice mode with a small herd; a task can be rescheduled; a diagnostic can be previewed for cost.

## Usability risks

- **A completed task is read as immunity** - prevention: the row shows "done" and the efficacy/coverage chip shows actual protection; recovery: the herd card links to the vaccine record.
- **A noisy diagnostic is read as a diagnosis** - prevention: the result is a band with a confidence word, not a single number; recovery: the "what this means" line suggests a recheck.
- **A fridge with no sensor reads as perfect** - prevention: the cold-chain card shows the reading source and says "not measured for this herd"; recovery: install or service the sensor/power.
- **Coverage is read as sale permission** - prevention: the coverage card states what it gates and what it does not; recovery: the sale gate remains the authority.
- **Trust risk: the vet charge is not tied to a visit** - prevention: each charge links to its visit or diagnostic; recovery: the vet account statement.
- **A missing fridge reading is read as zero excursions** - prevention: "not measured" is shown, never a zero; recovery: install or service the sensor.

## Emotional experience and pacing

- **Before:** calm responsibility - a schedule is a promise.
- **During:** steady rounds with spikes at a fridge alarm, a positive diagnostic or a quarantine.
- **After:** quiet satisfaction when nothing happens; a sharp lesson when prevention fails.
- **Peak and ending:** the first year with no outbreak is the peak; the season recap is the ending. Remove guilt - a missed task shows what it cost and how to recover, not a scolding.

## Juice and feedback moments

- **Task completed** (level 1): the due row stamps done and the next due date slides in; reduced motion: static stamp; sound: a soft pen tick, opt-in.
- **Cold-chain excursion** (level 2): a calm amber card with the temperature, duration and the power action; reduced motion: static card; sound: one low note, opt-in.
- **Diagnostic result** (level 2): the band resolves with a short explanation; reduced motion: static band; sound: none.
- **Outbreak-free year** (level 3, milestone): the recap seal with coverage and avoided disease; reduced motion: static seal; sound: one warm chime, opt-in.

## Open questions

- Is prevention interesting without a visible crisis, or does it need a deliberate-gap comparison to feel meaningful?
- Should diagnostics ever be early, and what does that teach about sampling?
- How much cold-chain detail is teachable before it becomes a thermostat simulator?
- Should coverage be a single number, a per-disease set, or a per-herd list?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A due task is distinguishable from an overdue one and from a completed one.
- [ ] A diagnostic result is presented as a band with its uncertainty, not a certainty.
- [ ] Vaccine efficacy and coverage are shown separately from task completion.
- [ ] The fridge card shows temperature, excursion time, efficacy and the power action.
- [ ] A vaccine mismatch is refused with the right vaccine named.
- [ ] Quarantine and sale gates are visible and explained.
- [ ] The coverage card states what coverage does and does not affect.
- [ ] Herds, vaccines and task kinds are pickers; no raw id or tool name appears on the health screen.
- [ ] Interval and sample counts are bounded, unit-labelled and defaulted, and the due-date preview updates before confirm.
- [ ] A missing fridge reading shows "not measured", never a zero-excursion reading.
- [ ] At 360 px there is no horizontal overflow, axe reports no serious/critical violations, and a test names the duplicate-dose exclusion.

## Core dependencies (out of scope)

- Diagnostic result ranges, vaccine efficacy decay, disease transmission and coverage effects are engine models; the UI displays their outputs.
- Vaccine, vet and power costs and disease catalog entries are catalog/engine truth.
- Task due arithmetic, quarantine and sale gates are engine rules; the UI surfaces the state and reason.
- If the engine cannot attribute a fridge to this herd, the UI shows an honest "not measured" state instead of a zero-excursion reading.
