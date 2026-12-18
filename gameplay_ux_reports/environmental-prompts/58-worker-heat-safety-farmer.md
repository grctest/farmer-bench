# Worker heat safety - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/58-worker-heat-safety-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported on crew state, not on safety. The People desk already shows each worker's fatigue with a word band, certifications, injury/illness flags, a readiness line, coverage gaps and a certification ledger (`src/_astro/src/components/game/people-desk.tsx:80-98,342-378,451-459,682,748,1168-1194,1519`), and the worker-task wizard warns that the engine applies skill, fatigue and overtime and offers a fatigue/skill gauge (`src/_astro/src/components/game/worker-task-wizard.tsx:123,168,214-219`; `src/_astro/src/game/worker-plan.ts:86-87`). Curated actions exist for `buy-ppe` ("Stock the gear that lowers crew injury risk") and `certification` ("Apply for certification") (`src/_astro/src/game/action-catalog.ts:1528-1532,1129-1133`), and the language layer has `PPE_REQUIRED`, `SAFETY_BLOCK` and `SAFETY_INCIDENT` codes (`src/_astro/src/game/language.ts:243-245,890-893`). But there is no Safety desk card with today's heat band or a 32 °C threshold, no PPE coverage percentage, no assignment-gate dialog that names the missing certification with an enabling verb, no incident record carrying cash + hours + owner workload, and no week summary. The observation publishes worker fatigue and an `injured` flag (`src/_elysia/app/src/sessions/observation.ts:5520-5526`) but no heat reading, PPE state, hazard factor or incident loss. The crew is visible; the risk is not.

## What the prompt asks for

- A safety card with today's maximum temperature and heat band, certification counts, PPE coverage and open incidents.
- A visible injury-factor rise above 32 °C, with strain past six hours and PPE reducing but not zeroing the rate.
- An assignment gate refusing uncertified or unprotected work with the missing requirement and enabling action.
- A gate dialog receipt (assigned or refused, worker, requirement, condition, heat band at the time) kept until dismissed.
- An incident that books cash, hours and owner-workload loss and stays in the record with cause and prevention note.
- Forged certification or PPE claims rejected with the verified state shown.
- Gear and training controls bounded with cost and days; shift shortening with a work trade-off.
- Work orders binding crew to assignments; automation suggesting rotation but a human confirming above the authority limit.
- Foreman override shown with who overrode what, why and the risk.
- Empty state, plain copy for strains / certification / PPE, and a week summary.
- Accessibility: word + icon + number heat bands, °C/currency/hours tabular, 360 px dialog, 44 px buttons, axe clean.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable through a generic card, form or log; no = absent from the current client.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Today's heat band and 32 °C rise | no | no | no | No heat-band symbol in the client; `weather-strip.tsx:173-186` shows seeded day bands, not an afternoon safety band. |
| Certification counts and roster chips | partial | partial | partial | `src/_astro/src/components/game/people-desk.tsx:80-98,451-459,1519` shows certifications and a "Certified" count; no sprayer-specific requirement. |
| PPE coverage percentage | no | no | no | `buy-ppe` action exists (`action-catalog.ts:1528-1532`) but no coverage readout is published. |
| Fatigue / strain meter | partial | partial | partial | `people-desk.tsx:342-343` shows "Fatigue N/100 · band"; `worker-task-wizard.tsx:214-219` gauges fatigue and skill. |
| Assignment gate with missing requirement | no | no | no | No gate dialog in `action-fields.ts`; `language.ts:243-245,890` has refusal codes only. |
| Verified vs forged flags | no | no | no | No verified-state field in the observation; `people-desk.tsx` simply lists certification strings. |
| Incident record with cash/hours/workload | no | no | no | `people-desk.tsx:98` flags `injured`; no incident line or loss is rendered. `language.ts:891-892` names the code only. |
| Week safety summary | no | no | no | `src/_astro/src/game/season-recap.ts:810-816` has a People tab but no safety panel. |
| Buy/issue PPE | partial | partial | partial | Curated `buy-ppe` action (`action-catalog.ts:1528-1532`) with no cost preview in the card. |
| Certification course | partial | partial | partial | Curated `certification` action ("Apply for certification", `action-catalog.ts:1129-1133`). |
| Shorten a shift / rotation | partial | partial | partial | Generic hours controls may exist in worker forms; no heat-linked shift trade-off is shown (`worker-task-wizard.tsx:123`). |
| Work-order crew binding | partial | partial | partial | `src/_astro/src/components/game/work-orders-desk.tsx:222-248` shows queued orders, not certification gates. |
| Foreman override visibility | no | no | no | No override record in the UI. |
| 360 px / 44 px / axe | partial | n/a | n/a | `src/_astro/src/components/ui/button.tsx:21-31` gives h-6 to h-9 controls, below 44 px. |

## Gaps

- **No heat reading reaches the UI.** The observation publishes worker fatigue and injury (`observation.ts:5520-5526`) but no daily maximum temperature or heat band for safety; the weather strip is a seeded outlook with "Today only - the engine publishes no future-day verdict" (`src/_astro/src/components/game/weather-strip.tsx:163-186`).
- **No PPE coverage.** `buy-ppe` exists (`action-catalog.ts:1528-1532`) but there is no coverage %, missing-gear list or cost on a safety card.
- **No assignment gate.** The worker wizard says the engine applies fatigue/skill/overtime (`worker-task-wizard.tsx:123`) but no dialog names "sprayer certification: Maria has none" with a training verb, and no receipt keeps the verdict.
- **Incidents are flags, not records.** `people-desk.tsx:98` reads `injured`; there is no date, cause, loss or prevention note, so an incident cannot be traced to a decision.
- **No verified-state display.** A forged certification or PPE claim has no surface on which to be accepted or rejected with a reason.
- **No week summary or override trail.** `season-recap.ts:810-816` has no safety panel; no override actor/reason/risk is rendered.
- **Glossary gaps.** Hazard factor (`src/_astro/src/game/glossary.ts:825-829`) and Workers' comp (`:821`) exist, but heat band, strain hazard and PPE are undefined.
- **Raw ids remain possible.** The people desk prints worker ids and role names in dense tables (`people-desk.tsx:1408`), not grouped pickers with certification and PPE state.

## Proposed UX

- **Add a Safety card to the People desk — no new desk.** Show `Today 34 °C · heat band: high`, `3 of 5 certified`, `PPE 80%`, open incident count and the 32 °C note in one card. Heat band is word + icon + number; PPE coverage is a bar with a numeric name.
- **Heat band on the day plan.** Reuse the existing work-window strip pattern (`src/_astro/src/components/game/work-window-strip.tsx:10-65`) to draw an afternoon band with the peak marked and a note "above 32 °C the injury factor rises (estimate)". It is a band with a source day, never a promise of temperature.
- **Assignment gate dialog.** From a work order, open a dialog with a worker picker grouped available / fatigued / off-shift / uncertified, each with the reason beneath, and a bounded hours stepper. The confirm step shows the verdict — allowed, refused, or allowed with a condition — plus the heat band, strain estimate for the hours and PPE effect labelled estimate. A refusal names the exact requirement and shows the enabling verb ("Book certification" / "Issue mask") as an enabled action.
- **Gate receipt.** Keep the verdict in-dialog until dismissed: assigned or refused, worker, requirement, condition and heat band at the time; journal it (`src/_astro/src/components/game/journal-panel.tsx:129`).
- **Incident record and week summary.** An incident line carries date, worker, cause (heat / strain / equipment), cash, hours and an owner-workload hit with a prevention note. `season-recap.ts:810-816` gains incidents, safety spend, hours lost and the owner-workload line.
- **Verified-state and override.** Show verified certification/PPE chips sourced from the server; a foreman override displays who, what, why and the stated risk. Never let a client-side flag count as protection.
- **Empty state:** "No incidents this week. Keep the heat band and the certifications in view."

## Data and server needs

- Project into the worker/people slice: `todayMaxTempC`, `heatBand` with threshold basis, `ppeCoveragePct`, `missingPpeByWorker`, `certifications` with `verified` state, `hazardFactor` (estimate), `strainHoursThreshold`, `incidents` with cause/cash/hours/ownerWorkload/prevention and `override` actor/reason/risk. None exists today (`observation.ts:5520-5526` has fatigue and injured only).
- Publish a gate verdict for each assignment through `src/_elysia/app/src/sessions/preview-details.ts:20-64`, with seed redaction (`:8,30`), so the UI never computes certification rules itself.
- Publish course cost/days and PPE cost so the gate's enabling verbs can show a price.
- Use worker display names and grouped pickers from `src/_astro/src/game/entity-options.ts:127,171`; never print a worker id as the only label.
- Keep the verified state server-authoritative; a caller-supplied certification flag must be rejected upstream.

## Accessibility

- Keyboard path: People desk → Safety card → crew roster → work order → gate dialog → Confirm → incident record; focus the first picker and restore to the order on close (`action-dialog.tsx:282-285`).
- Heat bands use word + icon + number; fatigue meter has a numeric name and band; °C, currency and hours use tabular figures.
- Reduced motion: heat band static and incident lines appear settled; no flashing red for high heat (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: gate dialog keeps verdict, missing requirement and enabling verb above the buttons, stacked with no horizontal overflow; buttons ≥44 px — current buttons are h-6/h-9 (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the gate dialog open; heat-band name includes the peak temperature and fatigue name includes the number.
- Plain copy: add Heat band, Strain hazard, PPE and Certification gate to the glossary; only Hazard factor and Workers' comp exist (`glossary.ts:821-829`).

## Player mental model and learnability

- **Prerequisites:** heat can make people sick; some jobs need training and gear.
- **Likely misconception:** safety gear makes a hot day safe, or incidents are random bad luck. The card shows PPE reducing but not zeroing risk; every incident carries cause and prevention.
- **First success:** refusing an uncertified assignment and finding the right person instead.
- **Teaching order:** heat band → strain → PPE → certification → gate → incident record.
- **Safe practice:** Practice mode with a guaranteed hot week where incidents are shown but no cash is lost.
- **Withholding:** injury-factor numbers stay hidden until the first hot incident, then shown with a plain explanation.

## Usability risks

- **Heat band read as a forecast** - prevention: label it a band with peak and source day; recovery: the day's actual high. Today no band exists.
- **PPE assumed to remove risk** - prevention: "reduces the rate" wording and a nonzero floor; recovery: incident cause. No floor is published today.
- **Refused assignment looks like a bug** - prevention: name the missing requirement and enabling verb; recovery: training/issue action. `language.ts:243-245` has generic copy only.
- **Incident cost under-read** - prevention: cash, hours and workload on one line; recovery: week summary. No line exists.
- **PPE purchase a hidden cost** - prevention: cost on the gear control and deal line; recovery: safety spend in the summary.
- **Fatigue meter looks decorative** - prevention: hours + red state with a word; recovery: shorten-shift suggestion (`people-desk.tsx:342-343`).

## Emotional experience and pacing

- **Before:** responsible attention — the crew is the point.
- **During:** a careful trade-off between work done and people safe; a jolt when the band climbs, then a calm dialog (level 1).
- **After:** relief when the week passes clean; a fair, heavy moment when an incident posts.
- **Peak and ending:** the peak is a near-miss refused at the gate; the ending is the week summary. Remove the feeling of a nagging rulebook — safety choices should feel like competence.
- Never celebrate a clean week as a jackpot; a quiet stamp is enough (`src/_astro/src/game/juice.ts:7-16`).

## Juice and feedback moments

- **Heat band rises into high** (level 1): band extends with text label and peak marker; reduced motion: static; sound: none.
- **Incident posts** (level 2): record line appears with cause and loss; reduced motion: all at once; sound: one low tone, opt-in.
- **Clean week** (level 3, earned): summary stamps "no incidents" and morale ticks up; reduced motion: static stamp; sound: none.
- **Certification earned** (level 2): roster chip flips to certified; reduced motion: static; sound: none.
- No alarm, buzzer or shaming copy for an incident.

## Open questions

- Do students understand risk factors better as words (high) or as a percent?
- Should PPE be a real budget trade-off or a one-click baseline?
- How heavy should an incident feel before it stops being teachable and starts being punishing?
- Is the owner-workload hit legible as a cost when the crew is the focus?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The safety card shows today's heat band, certifications, PPE coverage and incidents.
- [ ] A hot day visibly raises the risk read and states the cause.
- [ ] An uncertified or unprotected assignment is refused with the missing requirement and enabling action.
- [ ] An incident books cash, hours and workload and stays in the record with its cause.
- [ ] Forged certification/PPE flags are rejected and the verified state is shown.
- [ ] No raw worker, order or course id appears; workers are grouped pickers with certification and PPE state.
- [ ] Heat band, strain estimate and PPE effect are labelled estimates and shown before commit.
- [ ] The gate ends in an in-dialog verdict receipt kept in the journal.
- [ ] At 360 px the dialog stacks with no overflow, targets are 44 px and axe is serious/critical clean.
- [ ] A test names the uncertified sprayer refusal and asserts the training verb renders.

## Core dependencies (out of scope)

- Injury factors, strain hazard and incident rates are engine computation; the UI displays them and never recomputes them.
- Whether the work-safety gate refuses assignments and whether an incident books a real loss are engine behaviour; the UI reports the verdict and settled loss.
- Daily temperature comes from the weather engine; the UI shows the day's value and band.
- Certification rules, PPE requirements and authority limits are engine/compliance systems; the UI shows what they enforce.
