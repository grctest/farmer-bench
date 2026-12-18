# Equipment operator - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-03-equipment-operator.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — the operator is legible, the qualification checklist is not.** Hiring defaults to an operator (`src/_astro/src/game/action-fields.ts:645-649`), skill is bounded 0.3–2.0 with a hint and wage is `¢/hour` (`action-fields.ts:650-664`), and the People desk's `WorkerCard` shows skill, wage, specialty, fatigue band, overtime, no-show, certification attempts with retry day and spend limit, qualified operations and blocked capabilities with alternatives (`src/_astro/src/components/game/people-desk.tsx:325-441`). `fatigueBand`/`dayRing` treat the 80/90 line honestly (`src/_astro/src/game/crew-plan.ts:901-952`). But assignment runs through a *generic* `WorkerTaskWizard` whose only gate is a published skill floor (`worker-task-wizard.tsx:54-63,126-133`) — there is no row-by-row checklist for spray certificate pair, haul CDL/exemption, specialty minimum, fatigue limit, hours cap, machine calibration or cold-start delay. The operator is visible; the discipline of the seat is missing.

## What the prompt asks for

- Make the operator the default hire, so "hire someone" just works, with a clear role name.
- Expose skill, hourly wage, shift length, certifications, specialty, reliability and no-show risk.
- Gate assignments honestly: spray needs both certificates, haul needs skill + CDL or mileage exemption, specialised machines need the specialty, exhaustion stops everything.
- Show fatigue and overtime as a budget: hours against shift cap, 1.5× beyond shift, `exhausted` at the hard limit.
- Explain machine readiness: calibration due and cold-start delays before the operator is booked.
- Guided Farm Hire card, operator card with cert badges and fatigue, assignment sheet with qualification checklist, journal/inbox.
- Manual Operator detail tabs and Labour/Workforce tools for hire, train, certify, assign, coach, warn.
- AI Crew job view with hire terms, qualification checklist and assignment decisions.
- Candidate picker grouped by availability with skill, wage band and certs; wage clamped to band, shift 1-12 default 8, machines with calibration state.
- Assign preview with full checklist, expected hours, overtime at 1.5× and cold-start delay; receipt after Hire/Assign.
- Accessibility: text + icons for cert/fatigue/risk, units, real payroll table, checklist rows announce pass/blocked with reason, reduced motion, tooltips, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = end to end; **partial** = a projection or form exists but the decision-critical piece is missing; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Operator is default hire with clear role | yes | yes | partial | `hire_worker.role` defaults `operator` (`action-fields.ts:645-649`); role shown on card (`people-desk.tsx:326`) |
| Skill/wage/shift with bounded ranges | partial | yes | no | Skill 0.3-2, wage `¢/h` (`action-fields.ts:650-664`); shift not a bounded field override |
| Certification attempts, retry day, spend limit | partial | yes | no | "Certification: N exam attempts · retry day X · spend limit" (`people-desk.tsx:375-387`) |
| Cert badges (sprayer, WPS, CDL), specialty badge | partial | yes | no | Cert badges list (`:451-462`); specialty (`:327-330`); no distinct sprayer/WPS/CDL labels |
| Fatigue band, overtime, no-show, morale | partial | yes | no | Fatigue badge + overtime "unpaid for owner" + no-show + morale (`people-desk.tsx:340-368`) |
| Fatigue 90 hard limit blocks assignment | no | partial | no | Band `Overloaded` at 80 (`crew-plan.ts:904-908`); wizard blocks on skill only (`worker-task-wizard.tsx:126-133`) |
| Qualification checklist with rows + fixes | no | no | no | One skill-floor line in wizard (`worker-task-wizard.tsx:126-133`); no spray/haul/specialty/calibration rows |
| Spray needs both certificates | no | no | no | No cert-pair gate in UI; engine only |
| Haul needs skill + CDL or exemption miles | no | partial | no | `cdlExemptMiles` shown on card (`people-desk.tsx:437-439`); no gate in assignment |
| Machine calibration + cold-start before booking | no | partial | no | Generic machine options append ids (`entity-options.ts:198-200`); no calibration state in wizard |
| Candidate picker grouped by availability | partial | partial | no | `workerOptions` groups Available/Tired, disables with detail (`entity-options.ts:122-139`); wizard worker list is flat (`worker-task-wizard.tsx:176-232`) |
| Hire/Assign ends on in-dialog receipt | no | partial | no | "Open task form" closes wizard (`worker-task-wizard.tsx:103`); shared receipt unused (`game-flows.tsx:216,295`) |
| Wage outside band kept with suggested valid value | no | no | no | Only `min: 0` on hourlyWageCents (`action-fields.ts:664`) |

## Gaps

- **No qualification checklist.** `WorkerTaskWizard` checks a single `minSkill` from `desks.readiness.taskKindMinSkill` (`worker-task-wizard.tsx:54-63`) and shows one shortfall line (`:126-133`). Spray's two certificates, haul's CDL/exemption, specialty minimum, fatigue limit, hours cap, calibration and cold-start are nowhere in the assignment flow.
- **Certificates are an undifferentiated list.** `people-desk.tsx:451-462` badges the first three cert strings and a `+N`; there is no sprayer-applicator/WPS pair or CDL identity, so a player cannot tell which pair a spray task needs.
- **Exhaustion is a band, not a hard block.** `fatigueBand` returns `Overloaded` at 80 (`crew-plan.ts:904-908`) but `canNext` only checks `!skillShort` (`worker-task-wizard.tsx:66-71`); a fatigued operator can be assigned unless the engine refuses at dispatch.
- **No overtime preview.** `taskWageEstimate` warns "overtime may apply above 8 hours" (`worker-plan.ts:85`) and computes only `baseCents` (`:83`); the wizard's `SettlementTicket` shows base wage only (`worker-task-wizard.tsx:107-120`), no 1.5× line labelled `estimate`.
- **No wage band.** `hourlyWageCents` has `min: 0` but no max or band hint (`action-fields.ts:664`); an out-of-band value has no suggested valid wage.
- **Shift is not bounded in the UI.** No `shiftHours` field override exists; the 1-12 stepper appears only as a generic number.
- **Raw ids in the picker.** Chore rows render `id` in mono (`worker-task-wizard.tsx:157`) and worker rows render `entry.id` (`:185`); machine options append `(machineId)` (`entity-options.ts:198-200`).
- **No receipt.** Hire/Assign close to a toast-like result rather than the shared receipt stage (`game-flows.tsx:216,295`).

## Proposed UX

- **Operator card** keep skill bar, wage, shift, fatigue band, overtime, no-show, morale, cert badges with distinct names (sprayer applicator / WPS handler / CDL), specialty, reliability — all already projected (`people-desk.tsx:325-462`). Add a plain `Exhausted — rest required` state at the published hard limit and a `Rest` action.
- **Hire sheet:** market candidates as an availability-grouped picker with skill, wage band, certs and reliability on each row (`entity-options.ts:122-139` is the base); `hourlyWageCents` clamped to a posted band with the band shown inline and default mid-band; shift a 1-12 h stepper default 8; custom hire form shows valid ranges inline.
- **Assignment sheet with a qualification checklist:** one row per requirement — machine skill, sprayer applicator **and** WPS handler, haul skill + CDL or 150-mile exemption, specialty ≥0.6, fatigue below limit, hours under cap, machine calibrated, cold-start delay. Each row is a green check or a red reason with a fix button (`Send to certification`, `Train`, `Schedule calibration`, `Rest`, `Assign another operator`). Reuse `SaleGateBanner`'s reason + remedy pattern (`sale-gate-banner.tsx:70-132`). The confirm button should state "All 9 checks pass — 6 h, 1 h overtime at 1.5× (estimate), 20 min cold start."
- **Defaults:** preselect the first operator whose checklist is fully green, never a disabled one; the hours stepper is bounded by the shift cap and shows `h` plus the overtime band before confirm.
- **Receipt:** after Hire/Assign, stay on a receipt with operator, task, hours, overtime paid, fatigue after and cash after, with `Do another`/`Done` (`game-flows.tsx:216,295`).
- **Per mode:** Guided Farm gives the first tractor task with no certificate needed, teaching the checklist rows before spray/haul; Manual keeps the full certify/calibrate tools; the AI cockpit shows the checklist the model faced and its choice, with `humanizeTool` labels (`decision-trace-panel.tsx:48-50`), no juice.

## Data and server needs

- Publish `qualificationChecklist[]` per task/operator with `requirement`, `status: pass|blocked|not-published`, `reason` and `enablingTool`; include the spray cert pair, haul CDL/exemption miles, specialty, fatigue limit, hours cap, calibration and cold-start as first-class rows.
- Publish wage band min/max/default and shift max so the hire form can clamp and suggest a valid value; publish distinct cert identities rather than a string list.
- Publish `overtimeHours`, `overtimeRate` and `coldStartDelayMin` for the preview, with `estimate` status until payroll posts.
- Return a Hire/Assign receipt (operator, task, hours, overtime, fatigue after, cash after) into inbox/journal. Privacy: farm labour data; AI cockpit calls keep autonomy labels; wage bands are farm-private.

## Accessibility

- Keyboard path from crew panel → operator → assignment checklist → confirm; cert/fatigue/risk states use text + icons, not colour alone; wage/hours/overtime carry units; the payroll table is a real table (`ui/table.tsx`).
- Each checklist row announces its requirement and pass/blocked reason as its accessible name (`worker-task-wizard.tsx:214-223` is a partial base); reduced motion updates meters instantly (`global.css:216-218,263-264`); tooltips for "specialty", "WPS", "CDL", "cold start", "overtime band" (reuse `glossary.ts`).
- At 360 px the checklist stays one column with no horizontal overflow; each fix button is 44 px; axe serious/critical clean; each blocked row names its requirement and fix on the same row.

## Player mental model and learnability

- **Prerequisites:** the student knows machines need a driver and that some work needs a licence.
- **Likely misconception:** any worker can run any machine. Spray needs both certificates, haul needs a CDL or exemption miles, specialty machines need the specialty, and an exhausted operator is stopped at the hard limit.
- **First success:** hire an operator, set a shift, and assign a tractor task with every checklist row green.
- **Teaching order:** hiring and wage band → checklist → certification → fatigue and overtime → specialty machines.
- **Safe practice:** the first tractor task needs no certificate, so the checklist teaches its rows before spray or hauling.

## Usability risks

- **Assigning spray with one certificate** - prevention: checklist row states both are needed with a fix button; recovery: `Send to certification`.
- **Ignoring overtime** - prevention: preview shows overtime hours at 1.5× labelled `estimate`; recovery: `Split the shift` or accept knowingly.
- **Running uncalibrated machine** - prevention: calibration row blocks and offers `Schedule calibration`; recovery: book it and the row clears.
- **Wage outside band** - prevention: hire form shows allowed range inline; recovery: keep the value with an error and a suggested valid wage.
- **Fatigue projection without overtime** - prevention: preview shows projected hours against shift cap with 1.5× pay labelled `estimate`; recovery: `Split the shift`.
- **Red checklist row with no fix** - prevention: every blocked row names the requirement and carries its fix button; recovery: fix opens certification/calibration with the row still visible.
- **Assign disabled by exhaustion with no face reason** - prevention: button reads "Exhausted — rest required" with `Rest` beside it; recovery: rest or assign another operator.

## Emotional experience and pacing

- **Before:** the pleasure of building a crew. **During:** the discipline of the checklist and the shift.
- **After:** pride in a fully certified spray pass; a clear lesson from an exhausted operator.
- **Peak and ending:** the first fully green checklist is the peak; the payroll row is the ending. Remove the feeling that certification is paperwork.

## Juice and feedback moments

- **Checklist turns green** (level 1): rows tick one by one with reason text; reduced motion: all at once; sound: none.
- **Certification earned** (level 2): badge appears on the operator card; reduced motion: instant badge; sound: none.
- **Exhaustion reached** (level 1): fatigue meter hits the line and assign disables with a rest option; reduced motion: same; sound: none.

## Open questions

- Is the difference between the two spray certificates clear, or do students treat them as one badge?
- Should overtime be shown as money or as a band on the fatigue card?
- How much specialty depth is needed before the operator's role feels distinct?
- Does a `not-published` calibration row read as "fine" or "blocked"?

## Acceptance criteria

- [ ] A student can hire an operator and assign a tractor task without reading JSON or a tool name.
- [ ] Hiring with no role chosen produces an operator.
- [ ] Skill, wage and shift show valid ranges and reject outside values.
- [ ] The qualification checklist is shown before assignment and blocks with reasons and fixes.
- [ ] Spray requires both certificates; haul needs skill + CDL or exemption; specialty work needs the specialty.
- [ ] Exhaustion at the hard limit blocks assignment and offers rest or reassignment.
- [ ] Overtime hours and 1.5× pay are shown before and after, labelled `estimate` until payroll posts.
- [ ] Calibration and cold-start delays are visible before booking.
- [ ] No raw tool name, JSON, worker/machine id or enabling-tool name appears on a player surface.
- [ ] Wage and shift inputs are bounded, unit-labelled and defaulted; an out-of-band value is kept with an error and suggestion.
- [ ] The assign dialog shows the full checklist, hours, overtime (estimate) and cold-start delay before confirm, and ends in a receipt.
- [ ] At 360 px the checklist has no horizontal overflow, 44 px fix targets and axe-clean.
- [ ] A test names that spray needs both certificates, exhaustion blocks, and a refusal leaves hours unchanged.

## Core dependencies (out of scope)

- Wage bands, skill ranges, fatigue rates, no-show and injury probabilities are engine calibration (`src/farmbench/engine/...`).
- Certification exam definitions and machine specialty requirements are catalog and engine rules.
- The wage-band key vs role-string naming is an engine/catalog detail surfaced only as a plain wage label.
- Calibration and cold-start machinery state are engine values; the UI reads them. A per-task checklist with plain reasons must be published before the UI can promise the gate described here.
