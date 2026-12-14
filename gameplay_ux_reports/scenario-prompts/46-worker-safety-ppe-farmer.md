# Worker safety and PPE - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/46-worker-safety-ppe-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - crew readiness is well surfaced on the People desk (crew hierarchy with fatigue and morale, coverage gaps, certification ledger, payroll board, training progress) and the safety tools exist (PPE purchase, exposure read, bin-entry gate, bin safety status, safety inspection, labour compliance status, payroll and workers' comp), but there is no Safety desk: no PPE store with stock and hazard coverage, no heat card, no bin-entry checklist, no incident log and no compliance calendar.

## What the prompt asks for

- The crew's safety in one place: certifications, coverage, incidents, PPE stock, fatigue, heat, filing deadlines and bin-entry hazards.
- Certifications that gate real work: who may spray, haul, run equipment or enter a bin, and what each certificate unlocks.
- PPE that measurably reduces injury risk, with stock, unit cost and the crew members short of it visible.
- Heat and strain managed before exposure becomes injury: schedule, rotate and rest.
- Bin entry gated on oxygen, crust, harness and observer, with a refusal that is never talked around.
- Employment kept current: paperwork filed, payroll paid, workers' comp funded.
- The season reconciled: certification, PPE and compliance spend against injuries, lost labour, claims, cash and NAV.
- Guided Farm gets a Safety desk with the crew safety board, PPE store, heat card, bin-entry checklist and compliance calendar; Manual is brief; the AI cockpit reports safety calls and rejected codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew safety board (certs, fatigue, morale, next gating task) | partial | partial | no | Crew hierarchy cards with fatigue and morale badges (`people-desk.tsx:205-250`, `:299-370`); roster with fatigue column (`:650-730`); `workerRoster` (`crew-plan.ts:178-223`) |
| Coverage gaps with a response | yes | partial | no | `coverageGaps` with fatigue and morale thresholds (`crew-plan.ts:468-553`); rendered at `people-desk.tsx:637-649` |
| Certifications and what they unlock | partial | partial | no | Certification ledger (`people-desk.tsx:444-540`, `crew-plan.ts:607-644`); `train_worker` (`labor-training.ts:26`); train action (`action-catalog.ts:440-448`); no unlocked-work list |
| PPE stock, cost and hazard coverage | no | partial | no | `buy_ppe` exists (`compliance.ts:955-985`); `get_labour_compliance_status` reports PPE allocation and hazard factor (`:986-1050`); nothing in the UI |
| Heat band and strain with rotation or rest | no | partial | no | `get_worker_exposure` reports heat factor and strain (`labor.ts:2098-2148`); no heat card |
| Fatigue rest and rotation | partial | partial | no | Fatigue badges (`people-desk.tsx:225-230`); `rest_worker` (`labor.ts:830`), `set_worker_schedule` (`:959`); crew-rest suggestion (`suggestions.ts:276-289`) |
| Bin-entry checklist (oxygen, crust, harness, observer) | no | partial | no | `bin_entry` enforces the gates and records a denied entry (`operations.ts:633-670`); `get_bin_safety_status` publishes oxygen, harness, observer and per-lot risk (`infrastructure.ts:486-556`); no checklist UI |
| Incidents and workers' comp | partial | partial | no | Injured/ill badges (`people-desk.tsx:205-230`); incident count in exposure (`labor.ts:2115`); `set_workers_comp` (`labor-payroll.ts:229`); no incident log |
| Payroll and filing deadlines | partial | partial | no | Payroll board (`people-desk.tsx:375-435`, `crew-plan.ts:577-605`); `pay_payroll` (`labor-payroll.ts:19`); filing previews (`compliance.ts:1008-1030`); no compliance calendar |
| Season safety record | no | no | no | No component; `season-recap.tsx:50-120` is generic money rows |
| AI cockpit safety calls with rejected codes | no | no | partial | Decision trace groups and rejected calls (`decision-trace-panel.tsx:120+`, `decision-trace.ts`); no safety entity view |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No Safety desk at all: `office-dialog.tsx:53-188` has People, Animals, Equipment and Certification tabs but no safety surface, so PPE, heat, bin gates and filings are scattered or invisible.
- PPE is purchasable only through a generic tool form (`compliance.ts:955-985`); no store lists item, stock, unit cost, hazard covered or the crew short of it, and the hazard factor is never shown.
- Heat has no UI: `get_worker_exposure` (`labor.ts:2098-2148`) publishes the heat factor and strain but the People desk shows only a static fatigue number (`people-desk.tsx:225-230`).
- Bin entry is a raw form: the gate readings (`infrastructure.ts:486-556`) and the denial record (`operations.ts:633-670`) never appear as a checklist with pass, fail or unmeasured.
- Certification is a ledger of strings (`crew-plan.ts:607-644`); no card names the exam cost, the skill gate or the exact work a certificate unlocks.
- There is no incident log: injuries appear as badges (`people-desk.tsx:205-230`), and the comp exposure is only reachable through a tool.
- No compliance calendar: filing requirements and late penalties are returned by `get_labour_compliance_status` (`compliance.ts:986-1050`) but are not scheduled or surfaced with deadlines (`journal-panel.tsx` renders engine deadlines only).
- The People-desk suggestion for a fatigued worker (`suggestions.ts:276-289`) has no `actionId`, so it cannot take the player to a rest action.
- No season record reconciles spend against injuries, lost labour, claims, cash and NAV.
- The code-to-text map (`language.ts:3-46`) has no PPE, heat, bin-entry or filing refusal codes, so refusals read mechanically.

## Proposed UX

- **Safety desk header:** chips for crew at risk, PPE coverage %, heat band, bin entries open, filings due and comp claims, each labelled with a number and a word.
- **Crew safety board:** one row per worker with certificate chips (each with its icon and text), PPE coverage (stocked versus assigned), fatigue hours, heat band and the next gating task ("may spray tomorrow; respirator assigned").
- **Certification card:** the certificate, the exam cost, the skill gate, the exact work it unlocks and who else is certified, with one Train action that previews fee and time.
- **PPE store:** one row per item (respirator, gloves, goggles, hearing, cut gloves, applicator respirator, fall harness) with stock, unit cost, the hazard it covers, the crew short of it, and a Buy button that previews the cost and the hazard factor improvement.
- **Heat card:** live temperature as number and word ("31 C, high"), heat band, strain hours per worker, a rest recommendation and a Rotate control that previews who moves where.
- **Bin-entry checklist:** lot, oxygen reading with source, crusting, harness, standby observer - each with pass, fail or unmeasured; the Enter button stays disabled until every gate passes, and a refusal is recorded honestly.
- **Incident log:** who, what, when, the cost and the recovery, plus the comp claim line when one is filed.
- **Compliance calendar:** filing rows with due day, late days, penalty preview and a File action; payroll and comp rows with their deadlines.
- **Season record:** certification, PPE and compliance spend against injuries, lost labour, claims, cash and NAV.
- **Empty state:** "No crew yet. Hiring your first hand opens the safety board; the first certification comes before the first spray."
- Primary flow: open Safety -> read the board -> certify a hand (fee preview) -> buy the respirator (stock and hazard preview) -> read the heat card and rotate -> open the bin checklist and see a gate fail -> ventilate and retest -> enter -> file the labour paper before its deadline.

## Data and server needs

- Add a typed `desks.safety` projection (`protocol.ts:931-962`) with PPE stock and allocation by item, hazard factor, per-worker heat and strain, bin gate readings, incidents, comp status, filing deadlines and season totals.
- Reuse the existing engine reads: `ppeStatus`/`ppeHazardFactor` (`compliance.ts:1000-1002`), `get_worker_exposure` (`labor.ts:2098-2148`), `get_bin_safety_status` (`infrastructure.ts:486-556`) and the filing previews (`compliance.ts:1008-1030`).
- Project the PPE catalog with unit costs and the hazard each item covers, so the store is honest about what a purchase changes.
- Project certifications with the work each unlocks from the task allowlists, not just the certificate name.
- Project incident and claim records with cost, lost labour and recovery, and the workers' comp funding state.
- Add filing rows with due day, late days, penalty and enabling tool to the deadline surface.
- Map safety refusal codes (`PPE_REQUIRED`, `OXYGEN_LOW`, `HARNESS_REQUIRED`, `OBSERVER_REQUIRED`, filing-late codes) in `language.ts` with the next valid action.

## Accessibility

- Heat is a number and a word ("31 C, high"), never a colour.
- PPE and certificate chips carry an icon plus a text label.
- The bin checklist is keyboard-navigable and reads each gate as pass, fail or unmeasured.
- Emergency copy is short, plain and never styled as a joke; a denial states what to do next.
- Reduced motion removes the warning pulse; the text remains.
- Units everywhere: head, C, min above range, % efficacy, coverage %, $ and days.

## Player mental model and learnability

- **Prerequisites:** farm work can hurt people, and gear and training reduce the risk.
- **Likely misconception:** that PPE is a badge or that one pair covers everyone. Stock, fit and the hazard factor must be visible, and certification must gate specific work.
- **First success:** certifying a hand and watching a spray task unlock.
- **Teaching order:** certify -> buy PPE -> manage heat -> gate bin entry -> file.
- **Safe practice:** practice mode and safety drills; no real injury occurs in practice.

## Usability risks

- **Fatigue is ignored until injury** - prevention: a fatigue chip with hours and a rest action on the crew row; recovery: reassign from the same row.
- **A worker is blamed for a system skip** - prevention: the skip reason names capacity or certification, not the person; recovery: the queue shows what was skipped and why.
- **PPE is bought but not worn** - prevention: coverage shows stocked versus assigned; recovery: assign it from the worker row.
- **Bin entry is treated as a door** - prevention: the checklist requires every reading and disables Enter; recovery: ventilate and retest, and the denial is recorded.

## Emotional experience and pacing

- **Before:** responsibility - these are people, not resources.
- **During:** watchful care, especially in heat and around bins.
- **After:** relief when the crew is safe; a sober pause when someone is hurt.
- **Peak and ending:** the peak is a zero-incident month with a fully covered crew; the ending is the season safety record. Remove the feeling of nagging - precautions should feel like competence, not scolding.

## Juice and feedback moments

- **Certification earned** (level 2): the certificate chip lands on the worker row and the gated task lights up; reduced motion: static chip; sound: one warm chime, opt-in.
- **PPE delivered** (level 1): the stock number rises and the coverage chip fills; reduced motion: final number; sound: none.
- **Bin entry cleared** (level 2): each gate ticks to "pass" in order and the entry records; reduced motion: static checklist; sound: one steady tone, opt-in.
- **Incident recorded** (level 2): a calm card states who, what and the cost - never celebratory; reduced motion: static card; sound: none.

## Open questions

- How much injury realism is right for a student audience?
- Should the player see injury odds or only the contributing factors?
- How do we teach bin-entry danger without gore or fear-mongering?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each certificate names the work it unlocks and is enforced at the task.
- [ ] PPE stock and hazard coverage are visible and change injury risk.
- [ ] Heat exposure shows a rotation or rest action before injury.
- [ ] Bin entry requires every gate and records a denied entry honestly.
- [ ] Incidents and workers' comp claims appear in the record and in cash.
- [ ] Payroll and filings show deadlines and penalties.

## Core dependencies (out of scope)

- Injury rolls, hazard factors and heat effects are engine models; the UI shows their inputs and results.
- Certification exams, allowlists and task gates are engine rules.
- Bin-entry oxygen and safety physics, workers' comp and payroll settlement are engine and Night truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): workspace tabs; ~75 code sentences.
- **Still open:**
  - No Safety desk at all: `office-dialog.tsx:53-188` has People, Animals, Equipment and Certification tabs but no safety surface, so PPE, heat, bin gates and filings are scattered or invisible.
  - PPE is purchasable only through a generic tool form (`compliance.ts:955-985`); no store lists item, stock, unit cost, hazard covered or the crew short of it, and the hazard factor is never shown.
  - Heat has no UI: `get_worker_exposure` (`labor.ts:2098-2148`) publishes the heat factor and strain but the People desk shows only a static fatigue number (`people-desk.tsx:225-230`).
  - Bin entry is a raw form: the gate readings (`infrastructure.ts:486-556`) and the denial record (`operations.ts:633-670`) never appear as a checklist with pass, fail or unmeasured.
  - Certification is a ledger of strings (`crew-plan.ts:607-644`); no card names the exam cost, the skill gate or the exact work a certificate unlocks.
  - There is no incident log: injuries appear as badges (`people-desk.tsx:205-230`), and the comp exposure is only reachable through a tool.
  - No compliance calendar: filing requirements and late penalties are returned by `get_labour_compliance_status` (`compliance.ts:986-1050`) but are not scheduled or surfaced with deadlines (`journal-panel.tsx` renders engine deadlines only).
  - The People-desk suggestion for a fatigued worker (`suggestions.ts:276-289`) has no `actionId`, so it cannot take the player to a rest action.
  - No season record reconciles spend against injuries, lost labour, claims, cash and NAV.
  - The code-to-text map (`language.ts:3-46`) has no PPE, heat, bin-entry or filing refusal codes, so refusals read mechanically.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
