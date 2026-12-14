# Preventive herd health - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/48-preventive-herd-health-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine has a real preventive-health surface (scheduling tasks by kind, paid skill-gated diagnostics with noisy results, vaccine efficacy decayed by fridge excursions, coverage, quarantine) and the herd page shows health rows, withdrawal clocks and alerts, but there is no Health Programme screen: no today list, schedule calendar, diagnostic bands, vaccine inventory, cold-chain card, coverage bars, quarantine card or vet account.

## What the prompt asks for

- The programme at a glance: every scheduled task, what is due or overdue, the last result, coverage, fridge state, quarantine and the next enabling action.
- Schedule well: tasks by interval, due dates across the year boundary, and whether a diagnostic may run early or only when due.
- Run diagnostics honestly: submit samples with the operator's real skill, read a noisy result as a band, and see what the result changes (production, treatment or sale).
- Route vaccination: the right vaccine to the right herd, no duplicate doses or charges, and the disease risks that consume coverage.
- Keep the fridge cold: temperature, excursions, recovery after a power outage, and how efficacy decayed.
- Understand coverage: farm-wide versus per-herd, and whether coverage gates infection risk only or sale eligibility too.
- Weigh the programme: prevention cost against what it avoided, in a complete-programme season and a deliberate-gap season.
- Guided Farm gets a Herd Health card and a Health Programme screen with Today, Schedule, Diagnostics, Vaccines, Cold chain, Coverage and History tabs; Manual is brief; the AI cockpit reports health calls, due states, results and rejected codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Health header (coverage, due, overdue, fridge, quarantine, vet account) | no | no | no | Herd page health tab shows only per-herd rows (`animals-desk.tsx:711-721`); no programme header |
| Today due list with one action per row | partial | partial | no | `get_herd_health_status` returns tasks, due and coverage (`herd-health.ts:137-180`, `herd-health-programme.ts:449-468`); alerts can mention a herd (`herd-plan.ts:573-602`); no due list component |
| Schedule by interval with reschedule semantics | partial | partial | no | `schedule_health_programme` (`herd-health.ts:24-52`) and the health-programme action (`action-catalog.ts:394-402`); no calendar, next-due display or reschedule dialog |
| Diagnostics with a noisy band and meaning | partial | partial | no | `run_herd_diagnostic` charges the vet account and records a bounded noisy result (`herd-health.ts:54-135`, `herd-health-programme.ts:211-414`); no band, confidence word or "what this means" line in the UI |
| Vaccination routed to the right herd, no duplicate charge | partial | partial | no | Vaccinate action (`action-catalog.ts:354-362`, `husbandry_task` in `animal-care.ts:344-350`); no vaccine inventory, animals covered or duplicate-dose warning |
| Vaccine efficacy and cold chain | partial | partial | no | `vaccineEfficacy` decays with fridge excursions (`vaccine-efficacy.ts:1-9`); fridge temp and excursions in `get_herd_status` (`foundation.ts:389-392`, `:480-484`); no cold-chain card or power action |
| Coverage farm-wide and per herd | partial | partial | no | `coveragePct` in `get_herd_health_status` (`herd-health.ts:160`, `herd-health-programme.ts:488+`); no bars, diseases or gating note |
| Quarantine visible and explained | partial | partial | no | Quarantine action (`action-catalog.ts:264-270`), herd flags (`herd-plan.ts:124-135`); no quarantine card or sale-gate explanation |
| Vet charge tied to its visit or diagnostic | partial | partial | no | Diagnostic invoke charges the veterinary account (`herd-health.ts:54-70`); no account statement |
| History as a filterable table | partial | partial | no | Herd-page History tab lists linked records (`animals-desk.tsx:745-757`); no programme history table |
| Season recap of prevention cost versus avoided disease | no | no | no | No component; `season-recap.tsx:50-120` is generic money rows |
| AI cockpit health-programme view | no | no | partial | Decision trace groups calls by domain (`decision-trace-panel.tsx:120+`, `decision-trace.ts`); no task or result entity view |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No Health Programme screen: `office-dialog.tsx:53-188` has no health tab, and the herd page health tab (`animals-desk.tsx:711-721`) is a per-herd summary, not a programme.
- The fridge is a pair of raw numbers when `get_herd_status` is called (`foundation.ts:389-392`); no card shows temperature, excursion minutes, efficacy or a power action, even though efficacy decays from excursions (`vaccine-efficacy.ts:1-9`).
- Diagnostic results never surface as a band with uncertainty; the tool records them (`herd-health-programme.ts:211-414`) but the UI has no result row or "what this means" line.
- No vaccine inventory: doses given, animals covered, fridge requirement and duplicate-dose warnings are absent.
- Coverage is a single percentage inside a tool envelope (`herd-health.ts:160`); no farm-wide versus per-herd bars, no disease list and no statement of what coverage gates.
- Quarantine is a flag on a herd (`herd-plan.ts:124-135`) with no card explaining the sale gate.
- No due/overdue calendar: scheduling is a form (`action-catalog.ts:394-402`) and due dates are only visible if the player runs a tool.
- No vet account statement: the diagnostic charge cannot be tied to a visit.
- There is no deliberate-gap comparison or season recap for prevention, so prevention never proves its value.
- The herd-risk suggestion (`suggestions.ts:228-260`) can flag heat, bedding or a withdrawal block but has no programme task or fridge trigger.

## Proposed UX

- **Herd Health card** on the farmstead map/desk list: coverage %, tasks due today, fridge chip ("3.2 C, in range" or "12 C for 40 min"), quarantine chip and the next enabling verb.
- **Health Programme screen** with a header (programme coverage, due, overdue, fridge temperature and efficacy, quarantine, vet account) and seven tabs: Today, Schedule, Diagnostics, Vaccines, Cold chain, Coverage, History.
- **Today:** a due list with task, herd, due day, cost and one action per row; overdue rows sort first and carry an icon plus the word "overdue".
- **Schedule:** a year calendar of tasks with interval, next due, last done, and a reschedule dialog that states the effect on the due date and on the year boundary.
- **Diagnostics:** a request form with kind, herd, samples and the operator skill shown read-only as derived from state; results as a band with a confidence word and a "what this means" line that suggests a recheck when the band is wide.
- **Vaccines:** vaccine inventory, fridge requirement, doses given, animals covered and duplicate-dose warnings; the coverage chip is shown beside "task completed", never merged with it.
- **Cold chain:** a temperature log with excursion minutes, efficacy decay, power source, and a Service power action that previews cost and recovery.
- **Coverage:** two bars (farm-wide, per herd) with the diseases they protect against and a note on what coverage does and does not gate (infection risk yes, sale no - the sale gate is separate).
- **History:** every task, result, vaccine and excursion as a filterable table.
- **Season view:** tasks done, coverage, cost and avoided disease, with a deliberate-gap comparison when the engine can attribute one.
- **Empty state:** "No health programme yet. Schedule your first vaccination to start the herd's preventive record."
- Primary flow: open Health -> schedule a task -> do it on time -> read the diagnostic band -> vaccinate -> watch the fridge chip -> service power -> read coverage -> handle a quarantine.

## Data and server needs

- Add a typed `desks.health` projection (`protocol.ts:931-962`) sourced from `get_herd_health_status` (`herd-health.ts:137-180`), the herd-work fridge state (`foundation.ts:389-392`) and `vaccineEfficacy`.
- Project diagnostic results with their band, confidence and the enabled follow-up (treat, recheck, sale block), not just a raw number.
- Project vaccine inventory and coverage per disease per herd, with the duplicate-dose check.
- Project quarantine state, its remaining days and the sale outlets it blocks.
- Project the vet account charges with the visit or diagnostic id that caused them.
- Add due and overdue tasks to the deadline surface with their enabling tool, and map `UNKNOWN_TASK`, `TASK_NOT_DUE`, `OPERATOR_NOT_QUALIFIED`, `QUARANTINE_ACTIVE` and vaccine-mismatch codes in `language.ts`.
- If the engine cannot attribute a fridge reading to a herd, return an explicit "not measured" state instead of a zero-excursion reading.

## Accessibility

- Full keyboard path: map -> Health card -> tab -> task -> dialog -> confirm; focus is trapped and restored.
- No colour-only states: due, overdue, quarantine, excursion and efficacy each have an icon and a word.
- Units everywhere: "48 head", "3.2 C", "40 min above range", "96% efficacy", "coverage 82%".
- The fridge log and coverage have text summaries and table toggles.
- Reduced motion removes the temperature-gauge animation; the numbers are final.
- 8th-grade copy; efficacy, excursion, coverage, quarantine and reportable disease are explained on first use.

## Player mental model and learnability

- **Prerequisites:** vaccines prevent disease; they can stop working if warm; a diagnostic is a sample, not a certainty; some diseases are reportable.
- **Likely misconception:** a done task means protected animals. The Vaccines tab must show efficacy and coverage separately from "task completed", and the fridge chip must sit on the same card.
- **First success:** scheduling a task, doing it on time and seeing coverage rise.
- **Teaching order:** schedule -> do a task -> read a diagnostic -> vaccinate -> watch the fridge -> read coverage -> handle a quarantine.
- **Safe practice:** practice mode with a small herd; a task can be rescheduled; a diagnostic can be previewed for cost.

## Usability risks

- **A completed task is read as immunity** - prevention: the task row shows "done" while the efficacy and coverage chip shows the actual protection; recovery: the herd card links to the vaccine record.
- **A noisy diagnostic is read as a diagnosis** - prevention: the result shows a band and a confidence word, never a single number; recovery: the "what this means" line suggests a recheck.
- **A fridge with no sensor reads as perfect** - prevention: the cold-chain card shows the reading source and says "not measured for this herd" when the engine has no data; recovery: install or service the sensor or power.
- **Coverage is read as sale permission** - prevention: the coverage card states what it gates (infection risk) and what it does not (sale); recovery: the sale gate stays the authority.
- **Trust risk - the vet charge is not tied to a visit** - prevention: each charge links to its visit or diagnostic; recovery: the vet account statement.

## Emotional experience and pacing

- **Before:** calm responsibility - a schedule is a promise.
- **During:** steady rounds with spikes at a fridge alarm, a positive diagnostic or a quarantine.
- **After:** quiet satisfaction when nothing happens; a sharp lesson when prevention fails.
- **Peak and ending:** the first year with no outbreak is the peak; the season recap is the ending - show tasks done, coverage, cost and avoided disease. Remove guilt: a missed task shows what it cost and how to recover, not a scolding.

## Juice and feedback moments

- **Task completed** (level 1): the due row stamps done and the next due date slides in; reduced motion: static stamp; sound: a soft pen tick, opt-in.
- **Cold-chain excursion** (level 2): a calm amber card with the temperature, duration and the power action; reduced motion: static card; sound: one low note, opt-in.
- **Diagnostic result** (level 2): the band resolves with a short explanation; reduced motion: static band; sound: none.
- **Outbreak-free year** (level 3, a milestone): the recap seal with coverage and avoided disease; reduced motion: static seal; sound: one warm chime, opt-in.

## Open questions

- Is prevention interesting without a visible crisis, or does it need a deliberate-gap comparison to feel meaningful?
- Should diagnostics ever be allowed early, and what does that teach about sampling?
- How much cold-chain detail is teachable before it becomes a thermostat simulator?
- Should coverage be a single number, a per-disease set, or a per-herd list?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A due task is distinguishable from an overdue one and from a completed one.
- [ ] A diagnostic result is presented as a band with its uncertainty, not a certainty.
- [ ] Vaccine efficacy and coverage are shown separately from task completion.
- [ ] The fridge card shows temperature, excursion time, efficacy and the power action.
- [ ] A vaccine mismatch is refused with the right vaccine named.
- [ ] Quarantine and sale gates are visible and explained.
- [ ] The coverage card states what coverage does and does not affect.

## Core dependencies (out of scope)

- Diagnostic result ranges, vaccine efficacy decay, disease transmission and coverage effects are engine models; the UI displays their outputs.
- Vaccine, vet and power costs and disease catalog entries are catalog and engine truth.
- Task due arithmetic, quarantine and sale gates are engine rules; the UI surfaces the state and reason.
- If the engine cannot attribute a fridge to this herd, the UI shows an honest "not measured" state instead of a zero-excursion reading.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - No Health Programme screen: `office-dialog.tsx:53-188` has no health tab, and the herd page health tab (`animals-desk.tsx:711-721`) is a per-herd summary, not a programme.
  - The fridge is a pair of raw numbers when `get_herd_status` is called (`foundation.ts:389-392`); no card shows temperature, excursion minutes, efficacy or a power action, even though efficacy decays from excursions (`vaccine-efficacy.ts:1-9`).
  - Diagnostic results never surface as a band with uncertainty; the tool records them (`herd-health-programme.ts:211-414`) but the UI has no result row or "what this means" line.
  - No vaccine inventory: doses given, animals covered, fridge requirement and duplicate-dose warnings are absent.
  - Coverage is a single percentage inside a tool envelope (`herd-health.ts:160`); no farm-wide versus per-herd bars, no disease list and no statement of what coverage gates.
  - Quarantine is a flag on a herd (`herd-plan.ts:124-135`) with no card explaining the sale gate. - likely addressed - verify
  - No due/overdue calendar: scheduling is a form (`action-catalog.ts:394-402`) and due dates are only visible if the player runs a tool.
  - No vet account statement: the diagnostic charge cannot be tied to a visit.
  - There is no deliberate-gap comparison or season recap for prevention, so prevention never proves its value.
  - The herd-risk suggestion (`suggestions.ts:228-260`) can flag heat, bedding or a withdrawal block but has no programme task or fridge trigger. - likely addressed - verify
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
