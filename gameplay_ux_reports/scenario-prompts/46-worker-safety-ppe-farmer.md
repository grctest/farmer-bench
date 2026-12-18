# Worker-safety and PPE farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/46-worker-safety-ppe-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The People desk is a real safety read: worker cards show readiness, fatigue band, blocked capabilities with alternatives, overtime, no-show probability, certifications and withheld pay (`src/_astro/src/components/game/people-desk.tsx:291-483`, `src/_astro/src/game/crew-plan.ts:954-1061`); `workerOptions` groups hands as Available/Tired/Off shift/Off today/Unavailable with a written reason and disables unavailable ones (`src/_astro/src/game/entity-options.ts:34-139`); a coverage-gap list names injured/ill/time-off/fatigued/low-morale gaps with a suggested response (`src/_astro/src/components/game/people-desk.tsx:486-705`); employer obligations show penalties and unfiled markers (`src/_astro/src/components/game/people-desk.tsx:897-992`). Certification and payroll are surfaced. Missing are the dedicated Safety desk, a PPE store with hazard coverage and shortfall quantity, heat rotation/rest controls, and a bin-entry checklist with an explicit "unmeasured" state. Injury rolls and gates are engine truth.

## What the prompt asks for

- See crew safety: certifications, coverage, incidents, PPE stock, fatigue, heat, filing deadlines and bin-entry hazards in one place.
- Certify the work: who may spray, haul, run equipment or enter a bin, and what each certificate unlocks.
- Stock PPE: respirators, gloves, goggles and hearing protection with measurable risk reduction, stock and cost.
- Manage heat and strain: schedule, rotate and rest before exposure becomes injury.
- Gate bin entry: oxygen, crust, harness and observer checks and a refusal that is never talked around.
- Keep employment current: file paperwork, pay payroll, fund workers' comp.
- Reconcile the season: certification/PPE/compliance spend against injuries, lost labour, claims, cash and NAV.
- Deal visible before commitment: fee/cost, work unlocked, hazard covered and cash before/after.
- In-dialog receipt with "Do another"; a gated task names the missing certificate, fee and course in words.
- Accessibility: keyboard path, non-color heat/PPE/chip states, 360 px, 44 px, axe-clean; names match visible chip text.

## Current UX support

Legend: **yes** = surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew safety board (certs, coverage, fatigue, heat) | partial | partial | no | Worker cards show certifications, fatigue band, blocked capabilities; no heat band (`src/_astro/src/components/game/people-desk.tsx:291-483`). |
| Certify worker + skill gate | partial | yes | no | `train_worker`/`manage_workforce` actions; crew card shows cert attempts/retry day (`src/_astro/src/game/action-catalog.ts:678-690`, `src/_astro/src/components/game/people-desk.tsx:375-388`). |
| PPE store (stock, cost, hazard, shortfall) | partial | partial | no | `buy_ppe` action exists; no store card with hazard coverage or shortfall (`src/_astro/src/game/action-catalog.ts:1528-1533`). |
| Heat card + rotation/rest | no | no | no | No heat exposure surface; fatigue band only (`src/_astro/src/game/crew-plan.ts:901-908`). |
| Bin-entry checklist with gates | no | no | no | No bin-entry surface; glossary covers quarantine but not O2/crust gates (`src/_astro/src/game/glossary.ts:214-236`). |
| Unavailable worker with visible reason | yes | yes | no | Worker options group and disable with reasons (`src/_astro/src/game/entity-options.ts:74-119`). |
| Coverage gaps with next action | yes | yes | no | `coverageGaps` with `GAP_RESPONSE` mapping on People desk (`src/_astro/src/components/game/people-desk.tsx:486-705`). |
| Incidents / workers' comp in record + cash | partial | partial | no | Payroll board shows withheld pay; employer obligations show penalties (`src/_astro/src/components/game/people-desk.tsx:994-1165`, `:897-992`). |
| Payroll + filing deadlines / penalties | yes | yes | no | Payroll board due-badge and employer penalties (`src/_astro/src/components/game/people-desk.tsx:994-1065`). |
| "Not published" honesty | yes | yes | no | Payroll caption: "a dash means the engine did not publish that value" (`src/_astro/src/components/game/people-desk.tsx:1066-1071`). |
| Receipt in the dialog | yes | yes | no | Shared step/preview/receipt stages (`src/_astro/src/components/game/action-dialog.tsx:115`, `:492-506`). |
| AI cockpit safety job view | no | no | partial | Decision trace lists calls/rejections only (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`). |

## Gaps

- **No Safety desk or PPE store.** `buy_ppe` is a generic action (`src/_astro/src/game/action-catalog.ts:1528-1533`); nothing shows respirator/glove/goggle stock, hazard coverage or crew shortfall.
- **No heat or strain surface.** `fatigueBand` exists (`src/_astro/src/game/crew-plan.ts:901-908`) but there is no heat card, rotation control or rest action.
- **No bin-entry checklist.** No oxygen/crust/harness/observer gates and no "unmeasured" state; a blank cannot block entry because there is no checklist.
- **Certificates lack named work unlocks in the UI.** The crew card lists certifications as bare strings and blocked capabilities as names, but not the exact task a certificate unlocks or the course that closes a gap (`src/_astro/src/components/game/people-desk.tsx:451-462`, `:407-414`).
- **Raw ids on a player surface.** Worker cards print a `font-mono` id (`src/_astro/src/components/game/people-desk.tsx:324`), and coverage gaps show `workerId` (`src/_astro/src/components/game/people-desk.tsx:696-698`).
- **Injury outcome is probabilistic but not labeled as such** on the card; no "reduces risk, not immunity" copy for PPE or vaccine.
- **No season reconciliation** of certification/PPE/compliance spend against injuries and claims.

## Proposed UX

Reuse the People desk, shared `ActionDialog`, `Receipt`, `MetricGauge`, plan queue, inbox and the crew panel — no new desk; present as a Safety tab/stack inside People.

- **Crew safety board** extends worker cards with certificate chips (with a "what it unlocks" tooltip/expander), PPE coverage, fatigue band with hours, a heat band word, and the next gating task; group unavailable hands with reasons already provided by `workerOptions` (`src/_astro/src/game/entity-options.ts:74-119`).
- **Certification card** reuses the `train_worker`/`manage_workforce` actions with fee, skill gain, exam pass odds labeled published/unknown, the exact work it unlocks and a result card that keeps pass/fail and retry day (`src/_astro/src/components/game/people-desk.tsx:375-388`).
- **PPE store** as a card: item rows with hazard covered, stock, unit cost and the crew short of it; Buy PPE opens a dialog with bounded quantity defaulted to shortfall, total and cash after, ending on the shared in-dialog receipt (`src/_astro/src/game/action-catalog.ts:1528-1533`).
- **Heat card**: temperature with a word ("31 °C, high"), strain hours, rest recommendation and Rotate/Rest controls feeding the plan queue; use the fatigue band vocabulary already defined (`src/_astro/src/game/crew-plan.ts:901-908`).
- **Bin-entry checklist**: lot picker, then oxygen (% O2), crust, harness and observer each shown as pass/fail/**unmeasured**; an unmeasured gate stays unmeasured and blocks entry, and the same dialog shows every gate state and the ventilate/retest path (`src/_astro/src/game/action-dialog.tsx:492-506`).
- **Incident log + compliance calendar** reuses payroll/employer obligations: who/what/when/cost/recovery, filing deadlines and penalties, and a "claim pending · estimate" state until posted (`src/_astro/src/components/game/people-desk.tsx:897-1065`).
- **Season reconciliation**: certification/PPE/compliance spend vs injuries, lost labour, claims, cash and NAV, with honest unavailable lines.
- **AI cockpit strip**: `certification/PPE/incident call · worker · gate reason · rejected code`.

**Mode standard.** Guided Farm treats safety as competence, not nagging: level 2 when a certificate lands or a bin entry clears (a steady, confirmatory beat), level 1 on the PPE, heat and checklist decision surfaces so the player reads every gate calmly, and a deliberately quiet, non-celebratory level 2 card for an incident. Manual is level 1 — a foreman can certify, buy gear and file paperwork with focus, bounded inputs and no sound. The AI cockpit is level 0–1: certification, PPE and incident calls appear with the worker, gate reason and rejected code, with no risk theater and no anthropomorphizing the injury roll. In all three modes a gated task names the missing certificate and the course that closes the gap in words, the bin-entry "unmeasured" state is itself a visible token, and injury outcomes are always framed as probabilistic risk reduction rather than guaranteed immunity.

## Data and server needs

- Project a labour/safety view (mounted at `src/_elysia/app/src/sessions/observation.ts:3781`) with worker readiness, certifications, PPE stock and coverage, fatigue/heat, incidents and filing deadlines.
- Publish the certificate→work mapping and the course that closes a skill/certificate gap, with exam odds labeled published or unknown.
- Publish PPE item: hazard covered, stock, unit cost and the crew members short of it.
- Publish bin-entry readings per lot with units (% O2) and a distinct "unmeasured" state; never default an unmeasured gate to pass.
- Publish incident records with cost, claim state (pending/settled) and posted amount; keep payroll/comp postings in the ledger.
- Keep injury rolls, hazard factors, heat effects, certification allowlists and bin-entry physics in the engine; the UI surfaces inputs and results.
- Redaction/privacy: worker ids are farm-internal; lead with names, ids only as disambiguators (`src/_astro/src/components/game/people-desk.tsx:324`).

## Accessibility

- Keyboard path: People desk → worker row → Safety tab → checklist → dialog → confirm; focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264-271`).
- Heat is a number+word ("31 °C, high"); PPE/certificate chips carry icon + text; bin gates read aloud as pass/fail/unmeasured (`src/_astro/src/components/game/people-desk.tsx:340-369`).
- Units everywhere: `% O2`, `h`, `°C`, `$`, `head`; tabular figures via the card's `tabular-nums` classes.
- Fatigue/no-show/heat have text equivalents; tables are sortable and keyboard-navigable.
- Reduced motion removes warning pulses; text remains.
- Emergency copy is short, plain, never styled as a joke; 8th-grade terms explained on first use.
- At 360 px the crew board, PPE store and bin checklist stack with no horizontal overflow; rows/steppers ≥44 px, accessible names match visible chip text ("Jordan, spray certificate missing, 6 hours in heat"), axe clean in each dialog.

## Player mental model and learnability

- **Prerequisites:** farm work can hurt people; gear and training reduce risk.
- **Likely misconception:** PPE is a badge, or one pair covers everyone; stock, fit and hazard must be visible, and certification gates specific work.
- **First success:** certifying a hand and watching a spray task unlock.
- **Teaching order:** certify → buy PPE → manage heat → gate bin entry → file.
- **Safe practice:** practice mode and safety drills; no real injury occurs in practice.

## Usability risks

- **Fatigue ignored until injury** — prevention: fatigue chip with hours and rest action; recovery: reassign from crew row.
- **Worker blamed for a system skip** — prevention: skip reason names capacity/certification, not the person (`src/_astro/src/components/game/people-desk.tsx:486-492`); recovery: queue shows what was skipped.
- **PPE bought but not worn** — prevention: coverage shows stocked vs assigned; recovery: assign it.
- **Trust risk — pending comp claim read as settled** — prevention: mark pending with estimate; recovery: receipt reconciles posted amount.
- **Disabled-option risk** — an unavailable training course stays listed with "skill too low" / "prerequisite missing"; recovery: link to the closing course.
- **Bin gate reads pass because blank** — prevention: "unmeasured" is its own blocking state; recovery: checklist says what to measure and offers retest.

## Emotional experience and pacing

- **Before:** responsibility — these are people, not resources.
- **During:** watchful care, especially in heat and around bins.
- **After:** relief when the crew is safe; a sober pause when someone is hurt.
- **Peak and ending:** a zero-incident month with a fully covered crew is the peak; the season safety record is the ending. Remove nagging — precautions should feel like competence.

## Juice and feedback moments

- **Certification earned** (level 2): chip lands and gated task lights; reduced motion: static chip; sound: warm chime, opt-in.
- **PPE delivered** (level 1): stock rises and coverage chip fills; reduced motion: final number; sound: none.
- **Bin entry cleared** (level 2): gates tick "pass" in order; reduced motion: static checklist; sound: steady tone, opt-in.
- **Incident recorded** (level 2): calm card states who/what/cost, never celebratory; reduced motion: static; sound: none.

## Open questions

- How much injury realism is right for a student audience?
- Should the player see injury odds or only contributing factors?
- How do we teach bin-entry danger without gore or fear-mongering?
- Should an "unmeasured" bin gate be discoverable before the first attempted entry?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive/irreversible actions have preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] Result is visible in journal/inbox and inspectable.
- [ ] Each certificate names work unlocked and is enforced at the task.
- [ ] PPE stock/hazard coverage are visible and change injury risk.
- [ ] Heat shows a rotation/rest action before injury.
- [ ] Bin entry requires every gate; an unmeasured gate blocks and is labeled.
- [ ] Incidents/claims appear in record and cash; payroll/filings show deadlines.
- [ ] Workers/certificates/PPE/lots are pickers with human labels; no raw id on the safety surface.
- [ ] PPE quantity bounded/defaulted to shortfall with cost and cash after before confirm.
- [ ] A gated task names the missing certificate, fee and course in words.
- [ ] A test names the refused bin entry with its failed gate.
- [ ] At 360 px no overflow, axe clean, focus trap/restore on the dialog.

## Core dependencies (out of scope)

- Injury rolls, hazard factors, heat effects and task allowlists are engine models; the UI shows inputs and results.
- Certification exams and bin-entry oxygen/crust safety physics are engine rules.
- Workers' comp and payroll settlement are engine/Night truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
