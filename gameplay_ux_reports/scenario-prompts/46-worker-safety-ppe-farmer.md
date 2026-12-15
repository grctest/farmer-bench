# Worker safety and PPE - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/46-worker-safety-ppe-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the People desk is a strong crew, certification, payroll and coverage surface, but the safety programme has no home: there is no Safety desk or crew safety board, no PPE store (only a `buy_ppe` catalog action and a rejection message), no heat card, no bin-entry checklist, no incident or workers' comp record on the desk, and no season safety record.

## What the prompt asks for

- See the crew's safety in one place: certifications, coverage, incidents, PPE stock, fatigue, heat, filing deadlines and bin-entry hazards.
- Certify the work: know who may spray, haul, run equipment or enter a bin, and what each certificate unlocks.
- Stock PPE: respirators, gloves, goggles and hearing protection that measurably reduce injury risk, with stock and cost visible.
- Manage heat and strain: schedule, rotate and rest before exposure becomes injury.
- Gate bin entry: oxygen, crust, harness and observer checks, with a refusal that is never talked around.
- Keep employment current: file the paperwork, pay payroll, fund workers' comp.
- Reconcile the season: certification, PPE and compliance spend against injuries, lost labour, claims, cash and NAV.
- Screens: Safety desk with crew safety board, PPE store, heat card, bin-entry checklist and compliance calendar; map badges for hot fields and tired crews; journal and inbox results.
- Feedback: cost, unlocked work and reduced hazard before commitment; certificate, coverage and posting after; warnings for heat, fatigue, missing certificate, empty PPE, filing deadline and expired gear.
- Never hide why a worker may not do a task, or that injury is probabilistic.
- In-dialog receipt for each certification, PPE purchase and filing, with a "Do another"; a denied bin entry shows every gate and the retest path in the same dialog.
- Accessibility: heat as a number and a word, chips with icons plus text, a keyboard-navigable checklist that reads each gate aloud, short plain emergency copy, reduced motion, 360 px stacking and full accessible names.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew safety in one place | partial | partial | no | Worker cards with Injured/Ill badges, fatigue band, overtime, span, morale (`people-desk.tsx:310-368`); certification badges (`:450-461`); coverage gaps (`:1573-1581`) |
| Certifications and what they unlock | partial | partial | no | Certification ledger lists badges per worker (`people-desk.tsx:1169-1207`); exam attempts and retry day (`:374-387`); `train_worker` catalog action (`action-catalog.ts:680-686`) |
| PPE stock, coverage and cost | no | partial | no | `buy_ppe` is only a catalog action (`action-catalog.ts:1506-1511`); the only PPE copy is the `PPE_REQUIRED` rejection (`language.ts:237`); no store, stock or coverage |
| Heat and strain management | partial | partial | no | Fatigue out of 100 with a band, day ring and span (`people-desk.tsx:340-357`; `fatigueBand` at `crew-plan.ts:900`); no temperature, heat band, strain hours or rotation control |
| Bin-entry gating | no | no | no | No dashboard surface records oxygen, crust, harness or observer, or shows unmeasured as blocking |
| Employment current: payroll, filings, comp | yes | yes | partial | Employer obligations (`people-desk.tsx:898-993`), payroll board (`:995-1167`), payroll deadline and hold (`crew-plan.ts:740-804`); workers' comp is a glossary term (`glossary.ts:816`) |
| Incident record and comp claim | no | partial | no | Injury is a badge plus a coverage-gap detail (`people-desk.tsx:316-321`; `crew-plan.ts:601-610`); `respond_to_incident` exists in the catalog (`action-catalog.ts:1527-1534`) but incidents surface only on Security/Disaster desks |
| Season safety reconciliation | no | no | no | No certification/PPE/compliance spend versus injury, claims or NAV in `season-recap.ts` |
| Safety suggestions | no | no | no | `crew-rest` exists (`suggestions.ts:401`); no heat, PPE or certification suggestion |
| Empty state | no | no | no | No safety-first empty state anywhere |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- No Safety desk. Safety is scattered across People (fatigue, certifications, payroll), the `PPE_REQUIRED` copy (`language.ts:237`) and generic action forms (`buy_ppe`, `train_worker`, `quarantine_herd`).
- PPE is an action without a store: `buy_ppe` (`action-catalog.ts:1506-1511`) opens a schema form, and nothing shows stock, hazard coverage, unit cost or which crew members are short.
- No heat card. Fatigue is a 0-100 badge with a band (`people-desk.tsx:340-345`), but there is no live temperature, heat band, strain hours, rest recommendation or rotation control.
- No bin-entry checklist. The engine owns the bin-entry gate, but the dashboard never records oxygen, crust, harness or observer, and never displays an unmeasured gate as blocking.
- Certifications are chips, not gates. The ledger lists badges (`people-desk.tsx:1169-1207`) and the card lists attempts (`:374-387`), but no certificate names the work it unlocks, its fee or its prerequisite; unavailable courses are not listed with a reason.
- Incidents have no log. An injured worker is a badge (`people-desk.tsx:316-321`) and a line in the coverage gap (`crew-plan.ts:637`), with no cause, recovery or claim state; the `respond_to_incident` action has no safety home (`action-catalog.ts:1527-1534`).
- Workers' comp is not a card. The glossary defines it (`glossary.ts:816`), but no surface shows a pending claim estimate against the posted amount.
- No season safety record and no zero-incident milestone.

## Proposed UX

- **Safety desk on the farmstead map (or a Safety tab of People):** a header strip - crew covered, certificates missing, PPE short, heat band ("31 C, high"), filing due, open incidents - then the crew safety board, one row per worker.
- **Crew safety board row:** name, role, certificate chips with icon plus text, PPE coverage chip ("respirator: 2 of 3"), fatigue hours, heat band, injury/comp state and the next gating task. Selecting a row opens a worker page rather than expanding everything inline.
- **Certification card:** the certificate, the exam fee, the skill gate and the exact work it unlocks; unavailable courses stay listed with "skill too low" or "prerequisite missing" and a link to the course that closes the gap. The exam is a confirm with a kept pass/fail result.
- **PPE store:** item rows with hazard covered, stock, unit cost and crew members short; quantity is a bounded whole number defaulted to the shortfall, with total and cash after beside the button. The receipt says what posted and what coverage changed.
- **Heat card:** live temperature with a word, heat band, strain hours, rest recommendation and a rotation control; hours are bounded by the shift limit with the remaining hours shown.
- **Bin-entry checklist (modal):** lot picker; oxygen reading with % O2, crust, harness and observer each pass, fail or unmeasured; unmeasured blocks entry. A denied entry is recorded with every gate shown and the retest path in the same dialog.
- **Incident log:** who, what, when, cause, cost and recovery; a comp claim is marked pending with an estimate and the posted amount appears after settlement, reconciled in the receipt.
- **Compliance calendar:** filing rows with deadline, penalty and one action each.
- **Season record:** certification, PPE and compliance spend against injuries, lost labour, claims, cash and NAV.
- **Primary flow:** certify -> buy PPE -> manage heat -> gate bin entry -> file -> read the season record.
- **Empty state:** "No crew yet. Hiring your first hand opens the safety board; the first certification comes before the first spray."

## Data and server needs

- Project a safety slice per worker: certificates with the operations they unlock, PPE stocked versus assigned, heat exposure hours, fatigue band and the next gating task; the readiness crew projection already feeds the card (`crew-plan.ts:986`).
- Expose PPE inventory and hazard coverage as a desk view, and make `buy_ppe` preview unit cost, total, cash after and the shortfall default (`action-catalog.ts:1506-1511`).
- Publish live temperature, heat band, strain hours and shift limit with the rotation effect; if heat is not modelled for workers, show "not measured" rather than a guessed band.
- Record bin-entry gates (lot, oxygen %, crust, harness, observer) as pass/fail/unmeasured plus the denial record, and never default an unmeasured gate to pass.
- Surface incident records with cause, cost and recovery, and comp claims as pending estimate then posted amount.
- Carry filing deadlines and penalties from the labour desk and `payrollDeadline` (`crew-plan.ts:740-752`).
- Add a season aggregation of safety spend versus injury, lost labour and claims for the record.

## Accessibility

- Keyboard path: map -> Safety desk -> worker row -> dialog -> confirm; trap and restore focus as the People desk's buttons already do.
- Heat is a number and a word ("31 C, high"), never a colour; PPE and certificate chips carry an icon plus text.
- The bin checklist is keyboard-navigable and each gate is announced as pass, fail or unmeasured.
- Emergency copy is short, plain and never styled as a joke.
- Reduced motion removes the warning pulse; the text remains. Sound is opt-in.
- At 360 px the board, store and checklist stack without horizontal overflow, rows and steppers keep 44 px targets, and axe reports no serious/critical violations in each dialog.
- Every worker row's accessible name reads in full ("Jordan, spray certificate missing, 6 hours in heat"), matching the visible chip text.

## Player mental model and learnability

- **Prerequisites:** the student knows farm work can hurt people and that gear and training reduce risk.
- **Likely misconception:** that PPE is a badge, or that one pair covers everyone. Stock, fit and the hazard factor must be visible, and certification must gate specific work.
- **First success:** certifying a hand and seeing a spray task unlock.
- **Teaching order:** certify -> buy PPE -> manage heat -> gate bin entry -> file.
- **Safe practice:** practice mode and safety drills; no real injury occurs in practice.

## Usability risks

- **Fatigue is ignored until injury** - prevention: the fatigue chip with hours and a rest action; recovery: reassign from the crew row.
- **A worker is blamed for a system skip** - prevention: the skip reason names capacity or certification, not the person; recovery: the queue shows what was skipped and why.
- **PPE is bought but not worn** - prevention: coverage shows stocked versus assigned; recovery: assign it.
- **Bin entry is treated as a door** - prevention: the checklist requires every reading; recovery: ventilate and retest.
- **An injury is read as bad luck** - prevention: show the hazard factors and the protective actions taken; recovery: the incident log names the cause.
- **A certificate option is disabled with no reason** - prevention: unavailable courses stay listed with the reason written under them; recovery: the gap links to the course that closes it.
- **A bin gate reads as pass because it is blank** - prevention: unmeasured is its own blocking state; recovery: the checklist says what to measure and offers retest.
- **A pending comp claim is read as a settled cost** - prevention: the row marks it pending with an estimate; recovery: the receipt reconciles estimate and posting.

## Emotional experience and pacing

- **Before:** responsibility - these are people, not resources.
- **During:** watchful care, especially in heat and around bins.
- **After:** relief when the crew is safe; a sober pause when someone is hurt.
- **Peak and ending:** the peak is a zero-incident month with a fully covered crew; the ending is the season safety record. Remove the feeling of nagging - precautions should feel like competence, not scolding.

## Juice and feedback moments

- **Certification earned** (level 2): the certificate chip lands on the worker row and the gated task lights up; reduced motion: static chip; sound: one warm chime, opt-in.
- **PPE delivered** (level 1): the stock number rises and the coverage chip fills; reduced motion: final number; sound: none.
- **Bin entry cleared** (level 2): each gate ticks "pass" in order and the entry records; reduced motion: static checklist; sound: one steady tone, opt-in.
- **Incident recorded** (level 2): a calm card states who, what and the cost - never celebratory; reduced motion: static card; sound: none.
- **Zero-incident season** (level 3, milestone): the season record seal appears with coverage and avoided injuries; reduced motion: static seal; sound: one warm chime, opt-in.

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
- [ ] Workers, certificates, PPE items and lots are pickers with human labels; no raw id or tool name appears on the safety board, store or bin checklist.
- [ ] PPE quantity is bounded and defaulted to the shortfall, with unit cost, total and cash after shown before confirm.
- [ ] An unmeasured bin-entry gate is shown as unmeasured and blocks entry - it never defaults to pass.
- [ ] A gated task names the missing certificate, the fee and the course that closes the gap in words.
- [ ] At 360 px there is no horizontal overflow, axe reports no serious/critical violations, and a test names the refused bin entry with its failed gate.

## Core dependencies (out of scope)

- Injury rolls, hazard factors and heat effects are engine models; the UI shows their inputs and results.
- Certification exams, allowlists and task gates are engine rules.
- Bin-entry oxygen and safety physics, workers' comp and payroll settlement are engine/Night truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
