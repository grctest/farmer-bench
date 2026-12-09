# Equipment operator - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-03-equipment-operator.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Operators can be hired, trained, certified and assigned through existing tools, and the crew panel shows skill, wage, fatigue and certificates, but there is no operator card, hire market, qualification checklist, fatigue/overtime budget or payroll table.

## What the prompt asks for

- Make the operator the default hire, so "hire someone" just works, with a clear role name.
- Expose the levers that matter: skill, hourly wage, shift length, certifications, specialty, reliability and no-show risk.
- Gate assignments honestly: spray needs both certificates, haul needs skill plus a CDL or mileage exemption, specialised machines need the specialty, and exhaustion stops everything.
- Show fatigue and overtime as a budget: hours against the shift cap, 1.5x pay beyond it, `exhausted` at the hard limit.
- Explain machine readiness: calibration due and cold-start delays before the operator is booked.
- Provide an operator card, hire sheet, qualification checklist, fatigue card, payroll row, history and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Operator card with skill, certs, fatigue, risk | partial | partial | no | Crew list shows role, skill, wage, fatigue, morale, certs, injured/ill/off (`src/_astro/src/components/game/workforce-panel.tsx:60-127`); no reliability or no-show |
| Hire with default role operator | partial | partial | no | `hire_worker` defaults `role` to `operator` (`src/farmbench/tools/registry/labor.ts:339-348`); Guided `Hire a worker` form (`action-catalog.ts:289-295`) |
| Hire market candidates | no | partial | no | `get_hire_market` (`labor.ts:889`) is a raw tool; no candidate list UI |
| Wage band and shift ranges shown | no | partial | no | Enforced in `hire_worker` / `set_worker_schedule` (`labor.ts:952`); form shows schema min/max only |
| Certification (spray pair, CDL) | no | partial | no | `manage_workforce action=certify` (`src/farmbench/tools/registry/workforce.ts:37`) and `train_worker` (`labor-training.ts:26`); raw form |
| Specialty assignment | no | partial | no | `manage_workforce action=specialty` with `spray_hand` / `machine_operator` (`workforce.ts:37`) |
| Qualification checklist before assignment | no | no | no | Gate lives in `operatorQualifiedForOperation` (engine scheduler); the UI only sees the resulting tool code |
| Fatigue cap and overtime display | partial | partial | no | Fatigue is a number in the crew list; the `>= 90` block is in `assign_task` (`labor.ts:1123-1160`); 1.5x band is engine-side |
| Payroll table | no | no | no | No payroll UI in `src/_astro` |
| Calibration / cold-start before booking | no | partial | no | Alerts and `get_machinery_status` text; no checklist row |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No operator detail.** The crew row is a summary; there is no Overview / Certifications / Schedule / Fatigue / Payroll / History tabs.
- **Hiring is blind.** The form asks for role, skill, wage and shift without showing market candidates, expected wage bands or the 14-day onboarding ramp (`hire_worker` description).
- **No qualification checklist.** Spray certificate pairs, CDL or exemption, specialty minimum, fatigue and calibration are all engine gates, but the player sees only a failed code.
- **Fatigue has no budget.** There is no `hours today / shift cap` bar, no overtime band and no `exhausted at 90` line.
- **Overtime pay is invisible.** The 1.5x band and payroll accrual are not shown anywhere.
- **No payroll.** Wage cost is only a `¢/hr` chip.
- **Machine readiness is buried.** Calibration and cold-start live in alerts/tool text.

## Proposed UX

- **Operator card** in the Crew panel: name, `Operator`, skill bar, wage, shift, cert badges (`Sprayer applicator`, `WPS handler`, `CDL`), specialty badge, fatigue meter, reliability, no-show risk chip and availability.
- **Hire sheet:** market candidate rows (`skill`, `expected wage`, `shift`, `certs`, `reliability`) with `Hire`, plus a custom hire form with inline valid ranges and the onboarding ramp note.
- **Assignment checklist** shown in the task dialog before booking: machine skill, spray certificate pair, haul skill + CDL or exemption miles, specialty minimum, fatigue below limit, hours under cap, machine calibrated, cold-start delay. Each row is `Pass` or `Blocked` with a fix button (`Train`, `Certify`, `Rest`, `Assign another operator`, `Schedule calibration`).
- **Fatigue card:** `6 h of 10 h shift · overtime band above 10 h at 1.5x · exhausted at 90` with `Rest`.
- **Payroll row:** base hours, overtime at 1.5x, penalties, workers' comp premium, total.
- **Primary flow:** (1) hire from the market; (2) the card shows missing spray certificates; (3) open the checklist and choose `Certify`; (4) assign a spray task and watch every row turn green; (5) the fatigue bar and payroll accrue after the task.

## Data and server needs

- Extend the workers projection (`src/_elysia/app/src/sessions/observation.ts:94-111`) with `shiftHours`, `hoursToday`, `overtimeHours`, `specialty`, `reliabilityScore`, `noShowProb`, `managerId`, `onboardingDaysRemaining`, `payAccruedCents` and `exhausted`.
- Add a hire-market projection (candidate index, skill, expected wage, shift, certs, reliability) so the sheet is not blind.
- Expose a qualification checklist computed from the same engine predicate as the gate, with a `fix` per row.
- Project machine calibration/cold-start state from machinery.
- Add payroll totals (`wagesPayableCents`, per-worker accrual) to the context.

## Accessibility

- Keyboard path crew panel -> operator -> checklist -> confirm.
- Cert, fatigue and risk states use text and icons, not colour alone.
- Wage, hours and overtime carry units; the payroll table is a real table.
- The checklist announces each row as pass or blocked with its reason.
- Reduced motion: meters update instantly.
- Tooltips explain `specialty`, `WPS`, `CDL`, `cold start` and `overtime band`.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can hire an operator and assign a tractor task without reading JSON or a tool name.
- [ ] Hiring with no role chosen produces an operator.
- [ ] Skill, wage and shift show their valid ranges and reject outside values.
- [ ] The qualification checklist is shown before assignment and blocks with reasons.
- [ ] Spray requires both certificates, haul requires skill plus CDL or exemption, specialty work requires the specialty.
- [ ] Exhaustion at fatigue 90 blocks assignment and offers rest or reassignment.
- [ ] Overtime hours and 1.5x pay are shown before and after.

## Core dependencies (out of scope)

- Wage bands, skill ranges, fatigue rates, no-show and injury probabilities are engine calibration.
- Certification exam definitions and machine specialty requirements are catalog and engine rules.
- Calibration and cold-start machinery state are engine values.
