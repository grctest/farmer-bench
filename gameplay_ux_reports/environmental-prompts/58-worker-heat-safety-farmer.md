# Worker heat safety - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/58-worker-heat-safety-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine computes heat, strain, PPE and certification factors and can record incidents, inspections and exposure reads, but the dashboard has no Safety desk: the crew panel shows only certification strings, fatigue and injury flags, and nothing shows a heat band, PPE coverage, a gate verdict or an incident record.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/58-worker-heat-safety-farmer.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 218 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The safety desk shows today's heat band, certifications, PPE coverage and incidents | UNEXPECTED FAIL | Error: the four certifications are published · expect(received).toBe(expected) // Object.is equality · Expected: 4 · Received: undefined (artifact: ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-58-w-83b9d-PPE-coverage-and-incidents-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-58-w-83b9d-PPE-coverage-and-incidents-/error-context.md) |
| A hot day visibly raises the injury risk read, and the cause is stated | gap holds | gap: heatInjuryFactor above 32 °C is engine-only - the weather strip shows just tMax and there is no injury-risk readout with a cause line (safety-system.ts:70-76; weather-strip.tsx:45); the injury kind is day % 4 rather than heat-driven (S4) and a hot week is barely observable at the published rates (S6) [assertion: Error: expect(locator).toBeVisible() failed] |
| An uncertified or unprotected assignment is refused with the missing requirement and… | gap holds | gap: the gate has no face - certification refusals come back as codes in the generic receipt, and the worker picker neither groups nor explains (safety.ts:71-116; worker-task-wizard.tsx:64-165); the spray and CDL gates do refuse with NOT_CERTIFIED, but any one certification grants the full hazard discount (S2) [assertion: Error: expect(locator).toBeVisible() failed] |
| An incident books a real cash, hours and workload loss and stays in the record with its… | gap holds | gap: state.safety holds only an incident count - cause, cash split, hours and prevention live in the notice text and the People desk never lists incidents (types.ts:487; safety.ts:150-228); recordSafetyIncident posts 5,000c to professional fees with AP deferral, but a Night worker injury never reaches it (S1) [assertion: Error: expect(locator).toBeVisible() failed] |
| Forged certification or PPE flags are rejected and the verified state is shown | gap holds | gap: the desk prints raw certification strings with no verified-vs-claimed state, so a forged flag is neither rejected nor shown (workforce-panel.tsx:148-150); the engine gates only read persisted certifications and purchased PPE stock (stage 5) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw worker, order or course id appears; workers are grouped pickers with their… | gap holds | gap: workers are listed as records with raw ids, and no grouped picker carries certification and PPE state (worker-task-wizard.tsx:64-107) [assertion: Error: expect(locator).toBeVisible() failed] |
| The heat band, strain estimate and PPE effect are labelled estimates and shown before… | gap holds | gap: there is no assignment confirm step showing a heat band, strain estimate or PPE effect - the wizard shows skill and wage only (worker-task-wizard.tsx:120-140); strain uses shift hours rather than worked hours (L1) and one PPE line protects every hazard (S5) [assertion: Error: expect(locator).toBeVisible() failed] |
| The gate ends in an in-dialog verdict receipt with the missing requirement and the… | gap holds | gap: there is no gate dialog, so no verdict receipt with the missing requirement and enabling action exists, and the refusal is not kept in the journal [assertion: Error: expect(locator).toBeVisible() failed] |
| An incident line carries cash, hours and owner workload together and stays in the record | gap holds | gap: incident lines are absent, so cash, hours and owner workload are never shown together; owner wellbeing has no heat, PPE or injury term (S8) [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the uncertified sprayer refusal and asserts the training verb renders | gap holds | gap: the uncertified-sprayer refusal and its training verb do not exist on the People desk - the engine refusal is a NOT_CERTIFIED code in the generic receipt (stage 4) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The safety desk shows today's heat band, certifications, PPE coverage and incidents` fails before its gap marker: Error: the four certifications are published · expect(received).toBe(expected) // Object.is equality · Expected: 4 · Received: undefined.



### Notes

- `get_safety_status` publishes `heatFactor` but `requiredCertifications?.length` reads `undefined`, so the test stops at the four-certification assertion and never reaches `ppeStatus` or `enablingTool`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- One safety card: certifications, PPE coverage, open incidents and today's maximum temperature with the heat band.
- A hot afternoon that visibly raises the injury factor above 32 °C rather than hiding it in a rate.
- Strain causes: long repetitive work past six hours, PPE clamping the rate, a certified operator being safer.
- A gate that refuses an uncertified or unprotected assignment, naming the missing requirement and the enabling action.
- Honest incidents: a real cash, hours and owner-workload loss that stays in the record with a cause and prevention note.
- Trustworthy flags: forged certification or PPE claims rejected, verified state shown.
- An outcome read from a fixed hot week.
- Accessibility: heat bands as word + icon + number, `°C`, money and `h` with tabular figures, a gate dialog that keeps the verdict above the buttons at 360 px, axe-clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Safety desk: heat band, certifications, PPE, incidents | no | partial | partial | No safety desk in `DESKS` (`office-dialog.tsx:252-283`); `WorkforcePanel` shows crew count, fatigue, morale, cert strings and injured/ill flags (`workforce-panel.tsx:101-150`); the People desk shows labour penalties and reserve (`people-desk.tsx:899-990`) |
| Hot afternoon raises the injury factor visibly | no | no | no | `heatInjuryFactor` above `HEAT_STRESS_TEMP_C = 32` (`safety-system.ts:70-76`) is used by the Night roll (`labor-system.ts:841-852`) and `get_worker_exposure` (`labor.ts:2110-2140`); the weather strip shows only `tMax` (`weather-strip.tsx:45`) |
| Strain, PPE clamp and certified-operator causes | no | no | partial | `ergonomicInjuryRate` past `ERGONOMIC_HOURS_THRESHOLD = 6` and `workerStrainExposure` (`safety-system.ts:21-66`); PPE profiles and `ppeHazardFactor` (`labour-compliance.ts:132-212`); certification discount (`safety.ts:5-22`) |
| Gate an uncertified or unprotected assignment | no | partial | partial | `evaluateWorkSafety` refuses missing certifications (`safety.ts:71-116`) and activation enforces spray applicator and WPS handling (`registry-work-order-activation.ts:360-400`); `planChore` gates skill and fatigue but not certification, PPE or heat (`task-assignments.ts:869-960`); the worker wizard has no requirement preview (`worker-task-wizard.tsx:64-107`) |
| Incident books a real loss and stays in the record | no | partial | partial | `recordSafetyIncident` posts $50 to professional fees and files a `SAFETY_INCIDENT` notice (`safety.ts:150-228`); `state.safety` holds only a count (`types.ts:487`); the People desk never lists incidents |
| Trust the flags | partial | partial | partial | Certifications are engine-held and gates read them (`safety.ts:24-41,71-100`); the UI prints raw cert strings (`workforce-panel.tsx:148-150`) with no verified state or rejection story |
| Read the outcome of a hot week | no | no | no | `season-recap.ts:365-410` has a heat-dome row; no incident, PPE or safety-spend lines |
| Buy or issue PPE | partial | partial | no | `buy_ppe` is a curated action (`action-catalog.ts:1506-1512`; `action-fields.ts:1000-1005`) and `buyPPE` exists (`labour-compliance.ts:486-560`); coverage is never shown |
| Inspections | no | partial | no | `schedule_safety_inspection` and `complete_safety_inspection` (`labor.ts:2149-2275`) are generic specialist forms only |
| Accessibility: heat band, gate focus | no | partial | no | No heat band exists; `MetricGauge` would give `aria-valuetext` if used (`game-ui.tsx:136-196`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or record; no = absent.

## Gaps

- No Safety desk and no heat band: `DESKS` (`office-dialog.tsx:252-283`) has people and money but no safety surface, and the only temperature is the weather strip's `tMax` (`weather-strip.tsx:45`).
- Heat exposure is on demand only: `get_worker_exposure` returns `heatFactor`, `ppeFactor`, `strainRate`, incidents and capacity (`labor.ts:2110-2140`), but it is a generic specialist tool, not a projected desk value.
- PPE coverage is invisible: `ppeStatus` and the stock lines exist in `labour-compliance.ts:95-115,184-252`, yet no `TurnContext` desk carries them; the player can buy PPE (`action-catalog.ts:1506-1512`) without ever seeing coverage move.
- Incidents are a number, not a record: `state.safety` is `{ incidents: number }` (`types.ts:487`); cause, cash split, hours and prevention live only in the notice text (`safety.ts:216-226`).
- The gate has no face: certification refusals come back as codes in the generic receipt, and the worker picker does not group or explain (`worker-task-wizard.tsx:64-165`).
- No strain or heat preview before an assignment: the wizard shows skill and wage only (`worker-task-wizard.tsx:120-140`).
- No week summary: inspection, PPE spend and incident cost are scattered across the ledger.
- The fixed hot week cannot be read: the heat dome row is about weather, not whether the safety system bit.

## Proposed UX

- **Safety desk** as a People-office tab beside Crew and Payroll, headed by one card: `Today 34 °C - heat band: high (icon + word)`, `3 of 5 certified`, `PPE 80%`, `Open incidents 1`, `Inspection due in 12 days`.
- **Heat band on the day plan:** a horizontal band across the afternoon hours with the peak marked and the note "above 32 °C the injury factor rises - today ×1.16 (est.)". The band is words + icon + number, never colour alone.
- **Crew roster:** one row per worker with role, certification chips that read as requirements (`sprayer: none`), PPE chips (`mask: issued`, `gloves: none`), hours this week, and a fatigue meter with its number and a red state word.
- **Assignment gate dialog** (from a work order): worker picker grouped available / fatigued / off-shift / uncertified with the reason under each; an hours stepper bounded to the shift; a verdict area above the buttons - Allowed, Refused or Allowed with condition - the missing requirement ("sprayer certification: Maria has none"), the enabling verb (Train or Issue PPE), the heat band at the time, the strain estimate for the hours and the PPE effect, both tagged `est.`.
- **In-dialog receipt:** assigned or refused, the worker, the requirement, the condition and the heat band; kept until dismissed and mirrored in the journal.
- **Gear panel:** PPE stock lines with coverage bars and the cost on each buy control; a purchase preview with before -> after coverage.
- **Training panel:** course, cost and days per worker; on completion the roster chip flips to certified.
- **Incident record:** date, worker, cause (heat, strain, equipment), cash, crew-days, owner workload and the prevention note, each incident one line; empty state "No incidents this week. Keep the heat band and the certifications in view."
- **Week summary:** incidents, cash spent on safety, hours lost and the owner-workload line, with a clean-week stamp.
- **Primary flow:** Safety desk -> read the band and roster -> pick an order -> gate dialog -> verdict -> fix the cause (train, issue, shorten) -> confirm -> receipt -> week summary.

## Data and server needs

- Add a `safety` desk slice to `DeskViews`: today's `tMaxC`, heat band word and `heatInjuryFactor`; per-worker `heatFactor`, `ppeFactor` and `strainRate` from `workerStrainExposure` (`safety-system.ts:42-66`); PPE coverage and stock (`labour-compliance.ts:95-115,184-252`); incidents; inspection due day and item id.
- Publish the certification gate map: task -> required certification and human label (`safety.ts:103-116`), so the picker can say what is missing before submit.
- Promote incident details from the notice into state or a typed notice view: cause, worker, cash cents, hours, owner workload and prevention (`safety.ts:150-228` currently only bumps a count).
- Expose the inspection schedule item through the labour desk (`schedule_safety_inspection`, `labor.ts:2149-2230`) and show its cost up front.
- Return the gate verdict, the missing requirement and the enabling tool in the assignment result, not just a code (`registry-work-order-activation.ts:360-400`; `safety.ts:71-100`).
- Add PPE purchase to the safety panel with before/after coverage from `buyPPE` (`labour-compliance.ts:486-560`).
- Feed the week summary and recap from incidents, PPE postings and inspection costs.
- Keep hazard flags state-derived: no caller boolean may set heat, PPE or certification.

## Accessibility

- Heat bands use word + icon + number; colour is never the only signal, and the peak temperature is in the band's accessible name.
- Temperatures in `°C`, money in currency, hours in `h`, all with tabular figures.
- The fatigue meter carries its number and state word, not just a colour; the worker picker's group labels are real headings.
- Keyboard path: Safety desk -> roster -> work order -> gate dialog -> confirm -> incident record, with focus returning to the roster row.
- Reduced motion: the heat band is static and incident lines appear settled; no value depends on animation.
- At 360 px the gate dialog keeps the verdict, the missing requirement and the enabling verb above the buttons with no horizontal overflow; buttons are 44 px.
- Axe reports no serious or critical violations with the gate dialog open.

## Player mental model and learnability

- **Prerequisites:** heat can make people sick, and some jobs need training and gear.
- **Likely misconception:** "safety gear makes a hot day safe", or "an incident is random bad luck" - the card shows PPE clamping the rate without zeroing it, and every incident carries a cause and a prevention note.
- **First success:** refusing an uncertified assignment and finding the right person or the training path instead.
- **Teaching order:** heat band -> strain -> PPE -> certification -> the gate -> the incident record, with the injury-factor numbers withheld until the first hot incident and then shown plainly.
- **Safe practice:** practice mode with a guaranteed hot week where incidents are shown but no cash is lost, so the gate can be tried without ruin.

## Usability risks

- **The heat band is read as a temperature forecast** - prevention: label it a band with the peak marked and the source day; recovery: the day's actual high.
- **PPE is assumed to remove the risk** - prevention: "reduces the rate" wording and a nonzero floor shown; recovery: the incident record's cause.
- **A refused assignment looks like a bug** - prevention: the gate names the missing requirement and the enabling verb; recovery: the training or issue action from the same dialog.
- **An incident's cost is under-read** - prevention: cash, hours and owner workload on one line; recovery: the week summary.
- **PPE purchase is a hidden cost** - prevention: the cost sits on the gear control and in the deal line; recovery: the week summary's safety spend.
- **The fatigue meter looks decorative** - prevention: it carries hours and a red state with a word; recovery: the shorten-shift suggestion.
- **Trust risk: a cert chip is read as a licence to operate anything** - prevention: chips name the specific certification and the gate names the specific requirement; recovery: the gate verdict.

## Emotional experience and pacing

- **Before:** responsible attention - the crew is the point.
- **During:** a careful trade-off between getting work done and keeping people safe, with a jolt when the heat band climbs.
- **After:** relief when the week passes clean, and a fair, heavy moment when an incident posts.
- **Peak and ending:** the peak is a near-miss refused at the gate; the ending is the week summary. Remove the feeling of a nagging rulebook: safety choices should feel like competence, not paperwork.

## Juice and feedback moments

- **Heat band rises into high** (level 1): the band extends with a text label and the peak marker moves; reduced motion: static; sound: none.
- **Incident posts** (level 2): the record line appears with its cause and loss and the roster marks the affected worker; reduced motion: all at once; sound: one low tone, opt-in.
- **Clean week** (level 3, milestone): the week summary stamps "no incidents" and the crew morale line ticks up; reduced motion: static stamp; sound: none.
- **Certification earned** (level 2): the roster chip flips to certified with its course name; reduced motion: static; sound: none.

## Open questions

- Do students understand risk factors better as words (high) or as a percent?
- Should PPE be a real budget trade-off or a one-click baseline?
- How heavy should an incident feel before it stops teaching and starts punishing?
- Is the owner-workload hit legible as a cost once it exists in state?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The safety desk shows today's heat band, certifications, PPE coverage and incidents.
- [ ] A hot day visibly raises the injury risk read, and the cause is stated.
- [ ] An uncertified or unprotected assignment is refused with the missing requirement and the enabling action.
- [ ] An incident books a real cash, hours and workload loss and stays in the record with its cause.
- [ ] Forged certification or PPE flags are rejected and the verified state is shown.
- [ ] No raw worker, order or course id appears; workers are grouped pickers with their certification and PPE state.
- [ ] The heat band, strain estimate and PPE effect are labelled estimates and shown before the assignment commits.
- [ ] The gate ends in an in-dialog verdict receipt with the missing requirement and the enabling action, kept in the journal.
- [ ] An incident line carries cash, hours and owner workload together and stays in the record.
- [ ] A test names the uncertified sprayer refusal and asserts the training verb renders.

## Core dependencies (out of scope)

- Injury factors, strain hazard and incident rates are engine computation (`safety-system.ts`, `safety.ts`); the UI displays them and never recomputes them.
- Whether the work-safety gate refuses assignments and whether an incident books a real loss are engine behavior; the UI reports the verdict and the settled loss.
- Live daily temperature comes from the weather engine; the UI shows the day's value and band.
- Certification rules, PPE requirements and authority limits are engine and compliance systems; the UI shows what they enforce.
- Owner-workload consequences of an incident need engine state support before the UI can show them.
