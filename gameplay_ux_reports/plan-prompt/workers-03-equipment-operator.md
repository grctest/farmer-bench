# Equipment operator - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-03-equipment-operator.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - operators can be hired, certified, rested and assigned, and the engine enforces the certificate, CDL, specialty and fatigue gates, but the UI shows a flat crew list with no qualification checklist, no shift or overtime preview and no calibration warning at booking time.

## What the prompt asks for

- Make the operator the default hire, so "hire someone" just works, with a clear role name.
- Expose the levers that matter: skill, hourly wage, shift length, certifications, specialty, reliability and no-show risk.
- Gate assignments honestly: spray needs both certificates, haul needs skill plus a CDL or the mileage exemption, specialised machines need the specialty, and exhaustion stops everything.
- Show fatigue and overtime as a budget: hours against the shift cap, 1.5x pay beyond the shift, `exhausted` at the hard limit.
- Explain machine readiness: calibration due and cold-start delays before the operator is booked.
- Provide an operator card, hire sheet, qualification checklist, fatigue card, payroll row, history and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire an operator with no role chosen | partial | partial | no | `hire_worker` defaults to role `operator` (`src/farmbench/tools/registry/labor.ts:344`), offered as a Guided chore (`src/_astro/src/game/action-catalog.ts:425-432`); the form is generic |
| Hire sheet with market candidates | no | no | no | `get_hire_market` reads the seeded pool (`labor.ts:892-950`) and `hire_worker` accepts an index (`labor.ts:363-430`), but no UI lists candidates; the player types wage, skill and index |
| Operator card with skill, wage, shift, cert badges, specialty, fatigue, reliability, no-show | partial | partial | no | The crew panel lists role, skill, wage, fatigue, morale and certs (`src/_astro/src/components/game/workforce-panel.tsx:61-128`); `people-desk.tsx:187-265` shows the first three certs. Shift, specialty, no-show and reliability are not in the projection (`src/_elysia/app/src/sessions/observation.ts:1049-1078`) though `readiness.crew` carries them (`src/farmbench/engine/observe-views.ts:4090-4116`) |
| Qualification checklist before assignment | no | no | no | The operator input is a free-text field (`action-catalog.ts:1136-1150`); the engine checks qualifications at booking (`src/farmbench/engine/scheduler/index.ts:287-410`) and refuses after the fact |
| Spray requires both certificates | no | partial | no | Enforced for workers (`scheduler/index.ts:195-201, 342-348`); the UI never lists the pair |
| Haul needs CDL or exemption miles | no | partial | no | `FARM_CDL_EXEMPT_MILES = 150` (`src/farmbench/engine/task-assignments.ts:215`) and the haul gate (`scheduler/index.ts:391`); the exemption is not shown |
| Specialty machine needs the specialty | no | partial | no | `SPECIALTY_FOR_OPERATION` and the specialty skill floor (`scheduler/index.ts:250-270, 353-367`; `src/farmbench/engine/workforce.ts:39-44`); the specialty is set through `manage_workforce` and never badged in the UI |
| Exhaustion at fatigue 90 blocks assignment | partial | partial | no | `workerAvailable` stops at 90 (`src/farmbench/engine/labor.ts:465-476`); `assign_task` returns `OPERATOR_EXHAUSTED` (`labor.ts:1184-1205`) and `rest_worker` exists (`labor.ts:830-875`). The wizard gauge turns danger at 80 and warning at 50 (`worker-task-wizard.tsx:171-181`), disagreeing with the 90 cutoff |
| Overtime hours and 1.5x pay shown before and after | partial | partial | no | The engine pays 1.5x beyond the shift (`labor.ts:176-181`) and caps the day at shift x 1.5 (`labor.ts:522-553`); the wizard shows base wage only and a warning above 8 h (`src/_astro/src/game/worker-plan.ts:55-69`; `worker-task-wizard.tsx:88-116`) |
| Shift length set and shown (up to 12) | no | partial | no | `hire_worker` validates `shiftHours` 1-12 (`labor.ts:501-507`); `set_worker_schedule` exists (`labor.ts:959-1057`) and the UI never shows or edits the shift |
| Certifications earned by exam, not declared | no | partial | no | Hire refuses declared certs (`labor.ts:509-524`); `manage_workforce` runs the seeded exam (`src/farmbench/tools/registry/workforce.ts:37-60`) with no exam UI |
| Calibration and cold-start visible before booking | partial | partial | no | Calibration is a board in the Equipment desk (`src/_astro/src/components/game/equipment-desk.tsx:455-458, 981-1010`) and `MachineView.calibration` (`src/_elysia/app/src/protocol.ts:1048-1054`); cold-start risk is engine-side (`src/farmbench/engine/machinery-system.ts:380-528`) and not projected |
| Payroll row with base, overtime, penalties, premium, total | no | partial | no | `PayrollBoardCard` shows hourly rates only (`people-desk.tsx:371-434`; `src/_astro/src/game/crew-plan.ts:577-605`); overtime and comp premium (`src/farmbench/engine/labor-system.ts:51-53, 1040`) are unrendered |
| AI cockpit view of the checklist and choice | no | no | partial | The AI screen is a job log (`src/_astro/src/islands/AIScreen.tsx`); tool calls appear as text |
| Empty state explains hiring | partial | partial | no | `No workers employed.` (`workforce-panel.tsx:57-59`) and `No operators. Hire one to run your machines.` does not exist |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No checklist at the point of decision.** The engine knows every gate (`scheduler/index.ts:287-410`), but the player picks an operator from a text box and learns the reason only from a refusal code.
- **The operator's terms are hidden.** Shift hours, specialty, no-show probability, CDL exemption miles, qualified operations and hours used today are all in `readiness.crew` (`observe-views.ts:4090-4116`) and none of it is read by the client.
- **The fatigue scale disagrees with itself.** The wizard gauge warns at 50 and turns danger at 80 (`worker-task-wizard.tsx:171-181`), the coverage gap starts at 70 (`crew-plan.ts:467-468`), and the hard stop is 90 (`labor.ts:465-476`).
- **Overtime is a warning, not a number.** `taskWageEstimate` computes base pay only (`worker-plan.ts:55-69`); no 1.5x line or post-shift hours appear before confirm.
- **Machine readiness is a separate room.** Calibration lives under Equipment (`equipment-desk.tsx:981-1010`) and is not echoed on the assignment form; cold-start risk is not projected at all.
- **Certification is paperwork without a face.** Exams run inside `manage_workforce` (`workforce.ts:37-60`), with retry days in the People desk training list (`people-desk.tsx:996-1041`), but no badge, expiry or "required for spray" link.
- **The default hire is not explained.** Nothing tells the player that leaving the role blank yields an operator.
- **No recovery shortcut.** `rest_worker` exists (`labor.ts:830-875`) but no UI offers `Rest` beside an exhausted operator.

## Proposed UX

- **Operator card** in the Crew panel: name, `Operator` badge, a skill bar with the number, `¢/h`, `Shift 8 h`, cert badges with icons (`sprayer`, `WPS`, `CDL`) and expiry if reported, specialty badge, a fatigue meter with ticks at 70 and 90, a no-show chip (`low`, `medium`, `high`) and availability.
- **Hire sheet:** a candidate list from the seeded market (`skill`, expected wage band, shift, certs, reliability) with `Hire`, plus a custom form whose wage range is printed inline; the header says `No role chosen hires an operator`.
- **Assignment checklist** in the action dialog whenever the tool takes an `operator`: rows for machine skill, spray certificate pair, haul skill and CDL or exemption miles, specialty minimum, fatigue below 90, hours under the cap, machine calibrated and cold-start delay. Each row is a green check or a red reason with a fix button (`Send to certification`, `Assign another operator`, `Schedule calibration`).
- **Operator picker** replaces the free-text field: a select of workers with their qualification state, with unqualified rows disabled and their reason shown.
- **Fatigue card** on the operator detail: `6 of 8 h today`, the overtime band, the 90 line, `1.5x beyond the shift` and a `Rest` button.
- **Wage preview:** `Base 4 h x 1,800¢ = 7,200¢ · Overtime 1 h x 2,700¢ = 2,700¢ · Estimate`, with the engine-modifier note kept.
- **Calibration row** links to the Equipment desk machine and shows `Calibrated day 41 · 23 days ago` or `Not calibrated - schedule before booking`.
- **Empty state:** `No operators. Hire one to run your machines.`
- **Primary flow:** hire -> set shift -> assign a tractor task with every row green -> certify before spray -> watch fatigue and rest before 90.

## Data and server needs

- Enrich the `workers` projection with `shiftHours`, `specialty`, `hoursUsedToday`, `noShowProb`, `cdlExemptMiles`, `qualifiedOperations`, `managerId` and `directReports` from `readiness.crew` (`observation.ts:1049-1078`; `observe-views.ts:4090-4116`).
- Project the machine calibration kinds and cold-start risk (`protocol.ts:1048-1054`; `machinery-system.ts:380-528`).
- Project the specialty catalog and certification definitions (`workforce.ts:39-44`; `scheduler/index.ts:195-201`).
- Return typed refusals from the work-order and task tools with the enabling action already mapped (`OPERATOR_EXHAUSTED -> rest_worker`, `OPERATOR_NOT_QUALIFIED -> manage_workforce`) (`src/farmbench/tools/registry/delegation.ts:300-330`).
- Project payroll: accrued pay, overtime premium and comp premium (`labor-system.ts:51-53, 1040`; `src/farmbench/engine/finance/payroll-night.ts:97-115`).
- Add plain `CODE_TEXT` sentences for the labour refusal codes (`src/_astro/src/game/language.ts:3-30`).

## Accessibility

- Keyboard path from the Crew panel to the operator card, the checklist and confirm; focus returns to the checklist.
- Cert, fatigue and risk states use text plus icon, never colour alone.
- Wage, hours and overtime carry units (`¢/h`, `h`, `¢`), and the payroll table is a real table.
- The checklist announces each row as `pass` or `blocked` with its reason via polite live regions.
- Reduced motion: meters update instantly.
- Tooltips define `specialty`, `WPS`, `CDL`, `cold start` and `overtime band`, and the terms are also in the glossary.

## Player mental model and learnability

- **Prerequisites:** the student knows a machine needs a driver and that some work needs a licence.
- **Likely misconception:** any worker can run any machine. Spray needs both certificates, hauling needs a CDL or exemption miles, specialty machines need the specialty, and an exhausted operator stops at 90.
- **First success:** hire an operator, set a shift, and assign a tractor task with every checklist row green.
- **Teaching order:** hiring and the wage band, the checklist, certification, fatigue and overtime, then specialty machines.
- **Safe practice:** the first tractor task needs no certificate, so the checklist teaches its rows before spray or hauling.

## Usability risks

- **Assigning spray with one certificate** - prevention: the checklist row names both and offers `Send to certification`; recovery: certify and return.
- **Ignoring overtime** - prevention: the preview shows post-shift hours at 1.5x before confirm; recovery: `Split the shift` or accept knowingly.
- **Running an uncalibrated machine** - prevention: the calibration row blocks with `Schedule calibration`; recovery: book it and the row clears.
- **Entering a wage outside the band** - prevention: the hire form prints the allowed range and keeps the value on error with a suggested wage; recovery: correct it.
- **Reading the fatigue gauge as the cutoff** - prevention: one scale with labelled 70 and 90 marks everywhere; recovery: the exhausted refusal offers `Rest`.

## Emotional experience and pacing

- **Before:** the pleasure of building a crew, with a clear `who can run what` picture.
- **During:** the discipline of the checklist and the shift.
- **After:** pride in a fully certified spray pass; a clear lesson from an exhausted operator.
- **Peak and ending:** the first fully green checklist is the peak; the payroll row is the ending. Remove the feeling that certification is paperwork.

## Juice and feedback moments

- **Checklist turns green** (level 1): rows tick one by one with their reason text; reduced motion: all at once; sound: none.
- **Certification earned** (level 2): the badge appears on the operator card with a short rise; reduced motion: instant badge; sound: a paper stamp, opt-in.
- **Exhaustion reached** (level 1): the meter hits the 90 line and the assign button disables with a `Rest` option; reduced motion: same; sound: none.

## Open questions

- Is the difference between the two spray certificates clear, or do students treat them as one badge?
- Should overtime be shown as money or as a band on the fatigue card?
- How much specialty depth is needed before an operator feels distinct from a generic hand?

## Acceptance criteria

- [ ] A student can hire an operator and assign a tractor task without reading JSON or a tool name.
- [ ] Hiring with no role chosen produces an operator, and the UI says so.
- [ ] Skill, wage and shift show their valid ranges and reject outside values.
- [ ] The qualification checklist is shown before assignment and blocks with reasons.
- [ ] Spray requires both certificates; hauling requires skill plus a CDL or exemption; specialty work requires the specialty.
- [ ] Exhaustion at 90 blocks assignment and offers rest or reassignment.
- [ ] Overtime hours and 1.5x pay are shown before and after.
- [ ] Calibration and cold-start risk are visible before booking.
- [ ] The result appears in the journal/inbox, and a refused assignment changes nothing.

## Core dependencies (out of scope)

- Wage bands, skill ranges, fatigue rates, no-show and injury probabilities are engine calibration (`labor.ts:465-507`; `task-assignments.ts:439`).
- Certification exam definitions and machine specialty requirements are catalog and engine rules (`workforce.ts:39-44`; `scheduler/index.ts:195-201, 250-270`).
- The wage-band key versus role-string naming is an engine/catalog detail the UI surfaces only as a plain wage label.
- Calibration and cold-start machinery state are engine values (`machinery-system.ts:380-528`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - delegation board
- **Still open** (this report's own Gaps):
  - **No checklist at the point of decision.** The engine knows every gate (`scheduler/index.ts:287-410`), but the player picks an operator from a text box and learns the reason only from a refusal code. - still open
  - **The operator's terms are hidden.** Shift hours, specialty, no-show probability, CDL exemption miles, qualified operations and hours used today are all in `readiness.crew` (`observe-views.ts:4090-4116`) and none of it is read by the client. - still open
  - **The fatigue scale disagrees with itself.** The wizard gauge warns at 50 and turns danger at 80 (`worker-task-wizard.tsx:171-181`), the coverage gap starts at 70 (`crew-plan.ts:467-468`), and the hard stop is 90 (`labor.ts:465-476`). - still open
  - **Overtime is a warning, not a number.** `taskWageEstimate` computes base pay only (`worker-plan.ts:55-69`); no 1.5x line or post-shift hours appear before confirm. - still open
  - **Machine readiness is a separate room.** Calibration lives under Equipment (`equipment-desk.tsx:981-1010`) and is not echoed on the assignment form; cold-start risk is not projected at all. - still open
  - **Certification is paperwork without a face.** Exams run inside `manage_workforce` (`workforce.ts:37-60`), with retry days in the People desk training list (`people-desk.tsx:996-1041`), but no badge, expiry or "required for spray" link. - still open
  - **The default hire is not explained.** Nothing tells the player that leaving the role blank yields an operator. - still open
  - **No recovery shortcut.** `rest_worker` exists (`labor.ts:830-875`) but no UI offers `Rest` beside an exhausted operator. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
