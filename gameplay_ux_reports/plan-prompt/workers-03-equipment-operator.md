# Equipment operator - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-03-equipment-operator.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the operator is the default hire with a rich crew card (cert badges, fatigue, no-show, specialty, qualified operations), an availability-grouped worker picker, a certification ledger and a machine calibration board, but there is no qualification checklist before assignment, no wage band or shift field in the hire form, no overtime-at-1.5x preview, no cold-start or exhaustion line in the assignment, and the "operator not qualified" verdict arrives only after the order exists.

## What the prompt asks for

- The operator as the default hire, so "hire someone" just works, with a clear role name; the levers exposed (skill, hourly wage, shift length, certifications, specialty, reliability and no-show risk); honest assignment gates (spray needs both certificates, haul needs skill plus a CDL or the mileage exemption, specialised machines need the specialty, exhaustion stops everything); fatigue and overtime as a budget (hours against the shift cap, 1.5x beyond it, `exhausted` at the hard limit); machine readiness explained (calibration due and cold-start delays before the operator is booked).
- Guided Farm: a `Hire` card, an operator card with cert badges and fatigue, an assignment sheet with a qualification checklist, journal and inbox; Manual: `Crew` panel -> Operator detail (Overview, Certifications, Schedule, Fatigue, Payroll, History), `More Tools` -> `Labour`/`Workforce` for hire, train, certify, assign, coach and warn; AI cockpit: a `Crew` job view with hire terms, the checklist and the model's assignment decisions.
- Actions: hire, set wage, set shift, train, certify, assign machine task, rest, coach/warn. Hire and assign controls: candidates a picker grouped by availability with skill, wage band and certs on each row; wage a ¢/h number clamped to the posted band (default mid-band); shift a 1-12 h stepper defaulting to 8; the task field lists machines with calibration state. Defaults: the assignment preselects the first fully green operator, never a disabled one; the hours stepper is bounded by the shift cap and shows `h` plus the overtime band before confirm.
- Operator card: name, `operator`, skill, wage, shift, cert badges (`sprayer applicator`, `WPS handler`, `CDL`), specialty, fatigue meter, reliability, no-show chip, availability. Hire sheet: market candidates with skill, expected wage band, shift, certs, reliability and `Hire`, plus a custom form with valid ranges inline. Qualification checklist rows: machine skill, spray certificate pair, haul skill and CDL/exemption, specialty minimum, fatigue below the limit, hours under the cap, machine calibrated, cold-start delay - each a green check or a red reason with a fix button. Fatigue card: hours vs the shift cap, overtime band, exhaustion line at 90, `Rest`. Payroll row: base hours, overtime at 1.5x, penalties, comp premium, total. History: assignments, certs, no-shows, injuries.
- Before assigning: the full checklist, expected hours, overtime cost and cold-start delay. After: work completes, hours and fatigue rise, the journal records it, payroll accrues. Warnings: fatigue above 75, hours near the cap, calibration overdue, certification expiring, no-show risk high, wage outside the band, specialty missing. Never hide base vs overtime pay or an uncalibrated machine. The assign block keeps the checklist, hours, overtime at 1.5x (estimate) and cold-start delay together; the receipt keeps operator, task, hours, overtime, fatigue after and cash after with `Do another` and `Done`.
- Failure recovery for exhaustion, missing spray certs, haul licence, specialty, overtime, calibration, cash and refusals that leave hours unchanged. Accessibility: keyboard path, text + icon states, units, a real payroll table, checklist rows announced as pass/blocked with reasons, tooltips for specialty/WPS/CDL/cold start/overtime band, 360 px single column with 44 px fix buttons, axe clean.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Operator is the default hire with a clear role | yes | yes | no | The engine defaults `role` to operator (`labor.ts:343-351`); the hire form's role picker defaults to `Operator` (`action-fields.ts:633-635`, options at `157-165`) |
| Operator card with certs, fatigue, no-show, specialty | yes | yes | no | `WorkerCard` prints role, skill, wage, cert badges (3 + overflow), specialty, fatigue band, day ring, overtime, span, no-show, morale, qualified ops, blocked capabilities, pay (`people-desk.tsx:290-483`) |
| Hire sheet with candidates, wage band and shift | no | partial | no | `get_hire_market` exists as a read tool (`action-catalog.ts:1508-1516`; `labor.ts:896-940`) but no card shows the pool; the wage input has `min 0` with no band (`action-fields.ts:635-640`) and shift is not a field at all, though the engine accepts 1-12 h (`labor.ts:493-503`) |
| Set shift after hire | no | no | no | `setWorkerSchedule` exists (`labour-management.ts:32-39`) but no tool calls it; `manage_workforce` actions do not include shift (`action-fields.ts:234-244`) |
| Wage bounded with an inline band | partial | partial | no | Engine validates against catalog bands and returns `WAGE_OUT_OF_BAND` with min/max (`labor.ts:458-492`); the form shows no band and the copy is generic (`language.ts:239-240`) |
| Certifications gated honestly | partial | partial | no | Spray needs both certs (`scheduler/index.ts:197-203, 347-348, 383-384`); haul needs skill 0.5 plus CDL or 150 mi exemption (`scheduler/index.ts:388-400`; `task-assignments.ts:215`); the UI shows cert badges and the exam picker (`action-fields.ts:173-180`) but no gate explanation before assignment |
| Specialty requirement | partial | partial | no | Engine enforces the specialty and its min skill (`scheduler/index.ts:337-345`; `workforce.ts:39-45`); the UI shows the specialty badge and a picker (`action-fields.ts:166-170`), not the requirement |
| Qualification checklist before assignment | no | no | no | No checklist component exists; the order row reports `operator not qualified` only after binding (`work-orders-desk.tsx:140-142`) and the refusal copy is a sentence (`language.ts:290-292`) |
| Exhaustion at fatigue 90 blocks and offers rest | partial | partial | no | Engine blocks at 90 (`labor.ts:498-500`; `registry-work-order-activation.ts:306-312`); refusal carries `enablingTool: rest_worker` (`registry/labor.ts:1191`); the operator card shows fatigue but no 90 line or Rest verb (`people-desk.tsx:339-345`) |
| Overtime at 1.5x shown before and after | partial | partial | no | Pay is regular + OT x 1.5 (`labor-system.ts:186-200, 795-796`; `labor.ts:171-188`); the card shows overtime hours (`people-desk.tsx:347-352`) and the task wizard warns above 8 h with base wage only (`worker-task-wizard.tsx:104-124`; `worker-plan.ts:78-104`), no 1.5x money preview |
| Machine calibration visible before booking | partial | partial | no | The equipment desk has a calibration board with due dates and a Calibrate verb (`equipment-desk.tsx:641-651, 1662-1750`; `machine-dossier.ts:795-...`); work orders show `machine service due` (`work-orders-desk.tsx:146-148`); the assignment form does not list calibration per machine |
| Cold-start risk shown | partial | no | no | `coldStartRiskPct` is published (`protocol.ts:2149`) and read on the equipment desk (`equipment-desk.tsx:386-387`); the assignment sheet has no row for it |
| Hours against the shift cap | partial | partial | no | The day ring shows used/limit (`people-desk.tsx:220-257, 344`); the shift cap is 1.5x for the day (`labor.ts:559-581`); the assignment form has no projected hours line |
| Fatigue card with Rest action | partial | no | no | Fatigue band and ring on the card (`people-desk.tsx:339-345`); `rest_worker` exists (`labor.ts:830-...`) but is not one of the per-worker verbs (`people-desk.tsx:157-167`) |
| Payroll row with base, OT, penalties, comp | partial | partial | - | Rate, hours, overtime, accrued, withheld (`people-desk.tsx:1099-1137`); no penalties or comp premium line (`labor-payroll.ts:19-24`) |
| History of assignments, certs, no-shows, injuries | partial | partial | no | Certification ledger and training/exam cards (`people-desk.tsx:1169-1207, 1890-1935`); generic crew records (`1685-1808`); no operator history page |
| Empty state `No operators...` | partial | partial | - | `No workers are employed yet.` and `No certifications on file.` (`people-desk.tsx:1598-1601, 1180-1183`); no operator-specific empty state |
| Pickers grouped by availability | yes | yes | no | `workerOptions` groups Available/Tired/Off shift/Off today/Unavailable with a reason and disables the unavailable (`entity-options.ts:27-120`) |
| Refusals with a next action | partial | partial | no | `OPERATOR_NOT_QUALIFIED` and `OPERATOR_BUSY` have copy (`language.ts:290-292`); `OPERATOR_EXHAUSTED`, `OWNER_HOURS_EXCEEDED` and `WAGE_OUT_OF_BAND` have no tailored next-step copy; the enabling tool appears only when supplied (`outcome-banner.tsx:535-556`) |
| AI cockpit crew view | no | no | no | `hire_worker`, `train_worker`, `assign_task` and `start_work_order` group under `workers` (`decision-trace.ts:49-55`); counts and errors only (`decision-trace-panel.tsx:295-380`), no checklist or terms |

## Gaps

- **No qualification checklist.** Every gate - skill 0.5, the spray certificate pair, the CDL/exemption, the specialty minimum, fatigue 90, the 1.5x shift cap, calibration - is enforced in the engine (`scheduler/index.ts:289-400`; `labor.ts:493-581`) but the player sees only a post-hoc `operator not qualified` chip (`work-orders-desk.tsx:140-142`) or a one-line refusal (`language.ts:290-292`).
- **The hire form hides the levers.** Wage has no inline band (`action-fields.ts:635-640`) even though the engine validates one (`labor.ts:458-492`); shift is accepted by the engine (`labor.ts:493-503`) but is absent from the form; the hire-market pool is a separate read tool with no card (`action-catalog.ts:1508-1516`).
- **Shift cannot be changed after hire.** `setWorkerSchedule` exists (`labour-management.ts:32-39`) but no registry tool calls it, so the prompt's `Set shift` action has no route.
- **Overtime is never priced before commitment.** The engine pays 1.5x beyond the shift (`labor-system.ts:186-200, 795-796`), while the wizard preview shows base wage only and a warning (`worker-task-wizard.tsx:104-140`; `worker-plan.ts:78-104`).
- **Exhaustion has no recovery verb on the card.** The refusal offers `rest_worker` (`registry/labor.ts:1191`), but the per-worker verbs are train/assign/review (`people-desk.tsx:157-167`), so the next action is not where the problem is shown.
- **No fatigue 90 line or projection.** The card shows a band and ring but not the hard limit or where the next task lands.
- **Calibration is on another desk.** The board lives in Equipment (`equipment-desk.tsx:1662-1750`), while the assignment form does not list machine calibration state.
- **Cold-start has a risk number but no preview.** `coldStartRiskPct` is read only on the Equipment desk (`equipment-desk.tsx:386-387`).
- **Certifications are badges, not requirements.** The exam list separates `Sprayer applicator` and `WPS handler` (`action-fields.ts:173-180`) but nothing says both are needed for spray or that hauling needs a CDL or 150 exempt miles.
- **No per-operator history.** Certs and exam attempts have cards, but assignments, no-shows and injuries live in generic records (`people-desk.tsx:1685-1808`).
- **No operator empty state** and no candidate cards (`people-desk.tsx:1180-1183, 1598-1601`).
- **The AI trace has no operator decision.** It groups tools under `workers` and shows counts only (`decision-trace.ts:49-55`; `decision-trace-panel.tsx:295-380`).

## Proposed UX

- **Operator card** (People desk, crew level): name, `Operator`, skill bar, `wage $16.00/h · band $14-$19`, `shift 8 h`, cert badges (`Sprayer applicator`, `WPS handler`, `CDL`), specialty badge, a fatigue meter with the 90 line, no-show chip and an availability word. Header actions: `Assign`, `Train`, `Certify`, `Rest`, `Payroll`.
- **Qualification checklist** inside the assignment dialog, one row per gate with a green check or a red reason plus its fix:
  - `Machine skill 0.62 - needs 0.50` (green)
  - `Spray certificates - 1 of 2 (sprayer applicator)` (red) -> `Send to certification`
  - `Hauling - skill 0.62, CDL or within 150 mi` (green, with the exemption named)
  - `Specialty machine_operator 0.6 - has 0.62` (green)
  - `Fatigue 64 - below the 90 limit` (green)
  - `Hours 6 / 12 today` (green)
  - `Calibration - due in 3 days` (amber) -> `Schedule calibration`
  - `Cold start - winter diesel risk 18%` (amber)
- **Assign summary**: `Tractor · Field 4 · 4 h · 2 h overtime at 1.5x · $64 base + $24 OT estimate · fatigue 64 -> 74 · cash after $11,980`. Overtime is labelled `estimate` until payroll posts.
- **Hire sheet**: candidate rows `Skill 0.72 · ask $16/h · 8 h shift · no certs · reliability 78%` with `Hire`, plus a custom form where the wage field shows `Band $14-$19/h`, the default mid-band, and shift is a 1-12 h stepper with 8 h default.
- **Fatigue card**: `6 of 8 h today · overtime band 1.5x · exhaustion at 90` with `Rest` and `Reassign`.
- **Receipt**: operator, task, hours charged, overtime paid, fatigue after, cash after, `Do another`, `Done`.
- **Empty state**: `No operators. Hire one to run your machines.`
- **Primary flow**: hire (default role operator) -> set the shift -> certify for spray -> open a machine task -> the checklist turns green row by row -> assign with the overtime estimate shown -> the card's fatigue rises -> at 90 the assign button disables with `Rest` beside it.

## Data and server needs

- Publish the wage band and hire-market rows into the crew surface (`labor.ts:896-940`; the catalog bands at `labor.ts:437-459`), instead of only in the hire tool's error.
- Add a shift setter built on `setWorkerSchedule` (`labour-management.ts:32-39`), or drop `Set shift` from the UI.
- Project per-operator qualification rows (skill, certs, CDL/exempt miles, specialty, fatigue, hours vs cap, calibration, cold-start risk) from the existing authorities (`scheduler/index.ts:289-400`; `machine-dossier.ts:795-...`; `protocol.ts:2149`).
- Project overtime hours and 1.5x premium for a requested task as an estimate (`labor-system.ts:186-200`; `labor.ts:171-188`).
- Surface penalties and comp premium on the payroll row (`labor-payroll.ts:19-24`).
- Add `language.ts` copy for `OPERATOR_EXHAUSTED`, `OWNER_HOURS_EXCEEDED` and the calibration refusal.
- Add worker history (assignments, certs, no-shows, injuries) from the records already collected (`people-desk.tsx:1685-1808`).
- Add a `workers` decision-trace view that carries the checklist and the model's assignment choice (`decision-trace.ts:49-55`).

## Accessibility

- Cert, fatigue and risk states use text and icons, not colour alone (`people-desk.tsx:346-368`).
- Wage, hours and overtime carry units (`¢/h`, `h`); the payroll board is a real table with a caption (`people-desk.tsx:1067-1154`).
- The checklist announces each row as pass or blocked with its reason and names the fix button.
- The fatigue meter has a text value and the 90 line is a labelled mark, not just a colour change.
- Keyboard path: crew panel -> operator -> checklist -> confirm; Escape closes the dialog with a discard guard and focus returns to the card (`action-dialog.tsx:215-235`).
- Reduced motion: meters update instantly.
- At 360 px the checklist stays a single column; each fix button is 44 px; the payroll table reflows or scrolls in a labelled region (`people-desk.tsx:1067`).
- Tooltips explain `specialty`, `WPS`, `CDL`, `cold start` and `overtime band`; each also has a glossary entry where it exists (`glossary.ts:816-821`).
- Axe serious/critical clean on the operator card and the assignment dialog.

## Player mental model and learnability

- **Prerequisites:** the student knows machines need a driver and some work needs a licence.
- **Likely misconception:** any worker can run any machine. Spray needs both certificates, hauling needs a CDL or exemption miles, specialty machines need the specialty, and an exhausted operator is stopped at fatigue 90.
- **First success:** hire an operator, set a shift, and assign a tractor task with every checklist row green.
- **Teaching order:** hiring and the wage band, the checklist, certification, fatigue and overtime, then specialty machines.
- **Safe practice:** the first tractor task needs no certificate, so the checklist teaches its rows before spray or hauling.

## Usability risks

- **Assigning spray with one certificate** - prevention: the checklist row states both certificates are needed with a fix button; recovery: `Send to certification`.
- **Ignoring overtime** - prevention: the preview shows overtime hours at 1.5x before confirm; recovery: `Split the shift` or accept it knowingly.
- **Running a machine uncalibrated** - prevention: the calibration row blocks and offers `Schedule calibration`; recovery: book it and the row clears.
- **Entering a wage outside the band** - prevention: the hire form shows the allowed range inline; recovery: the value is kept with the error and a suggested valid wage.
- **A fatigue projection with no overtime shown** - prevention: the preview shows projected hours against the shift cap with overtime at 1.5x labelled estimate; recovery: `Split the shift`.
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
- [ ] The operator card and assignment dialog are axe clean, keyboard-complete with Escape and focus return, and overflow-free at 360 px.
- [ ] A test names the behaviour: spray needs both certificates, fatigue 90 blocks assignment, and a refusal leaves hours unchanged.

## Core dependencies (out of scope)

- Wage bands, skill ranges, fatigue rates, no-show and injury probabilities are engine calibration (`labor.ts:437-500`; `labor-system.ts:165-200`).
- Certification exam definitions and machine specialty requirements are catalog and engine rules (`workforce.ts:39-62, 1185-1192`).
- The wage-band key versus role-string naming is an engine/catalog detail the UI surfaces only as a plain wage label.
- Calibration and cold-start machinery state are engine values (`machine-dossier.ts:795-...`; `protocol.ts:2149`).
