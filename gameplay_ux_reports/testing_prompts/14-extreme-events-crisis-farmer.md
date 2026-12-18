# Extreme-events / compound-disaster crisis - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/14-extreme-events-crisis-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported - the filing and scoring half is real, the response-action half is thin.** The Disaster desk now publishes event cards with severity, days active/remaining, `compoundFactor`, affected systems and a notice-deadline countdown (`src/_astro/src/components/game/disaster-desk.tsx:67-156`), a document checklist with filed/missing marks and an acre-cap meter (`:117-137`), a recovery ledger with ceiling, posted and room-left against the shared cap (`:21-65`), aid pools with required documents and enabling tools (`:263-285`), and a response recap with containment rate, per-incident response score out of 100, deadline day, crew cost and remaining actions (`:158-224`). `WeatherStrip` names work-window causes like "closed - smoke" and "closed - lightning" (`weather-strip.tsx:25-36,87-164`), and the crop-year `WorkWindowStrip` draws the optimum band with days left/late in words (`work-window-strip.tsx:15-71`, `work-window.ts:121-134`). What is missing: no incident playbook with a cost/protection preview and a single missed-deadline charge, no frost/heat arm control, no crop-loss 72-hour clock on the claims wizard, no damage receipt saying "counted once", and no event-response grade on the season summary. The player can read the crisis and file the paperwork; the protective action and its score are not yet in the same place.

## What the prompt asks for

- Events stage, become active, reach a magnitude ceiling, and the notice arrives with time to act.
- Work windows gate spray/harvest/outdoor work with the blocking flag stated.
- Incidents have playbooks: open, respond, check status; one missed deadline charges one unmitigated loss.
- Aid has notice days, documents and an acre cap checked, with a visible receivable lag; crop-loss has a 72-hour window.
- Damage factors apply once and the loss amount is bounded.
- Response grade feeds conduct and score; ignoring events is measurably worse.
- A fixed seed with extremes can end solvent with good mitigation; unwinnable configurations are reported.
- Controls: field picker grouped by crop with acres, loss-acres stepper bounded to planted acres, cost/crew-hours/protection preview before confirm.
- Accessibility: keyboard banner/incident/claims, deadlines in hours and phase/day, icon+word+colour, 360 px one-column, axe-clean with wizard open.

## Current UX support

Legend: **yes** = a player-facing surface reads the engine value; **partial** = reachable but generic, advisory or after the fact; **no** = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Event card with magnitude band, fields, deadline | partial | partial | no | `disaster-desk.tsx:67-90` severity, days remaining, compound factor, affected systems; no magnitude band word |
| Work windows state the blocking flag | yes | partial | no | `weather-strip.tsx:25-36,148-164` "closed - smoke", "closed - lightning"; `work-window.ts:121-134` plain text |
| Event notice arrives while an action exists | no | no | no | No "notice received with remaining action" surface; deadline countdown only (`disaster-desk.tsx:99-108`) |
| Incident playbook with ordered steps and cost/protection | partial | no | no | `disaster-desk.tsx:180-215` actions taken/remaining per incident; no preview of cost, crew hours and protection |
| One unmitigated loss per missed deadline | no | no | no | Response recap says the score "never erases an unmitigated loss" (`:218-221`) but no charge receipt |
| Aid checklist: notice day, documents, acre cap, receivable | partial | partial | no | `disaster-desk.tsx:94-137,263-285`; no receivable date on the event card |
| Crop-loss report with 72-hour window | partial | partial | no | `insurance-claim-wizard.tsx:19-202` policy/incident/acres/note; no 72-hour countdown or refusal copy |
| Damage receipt "counted once" with factor | no | no | no | No damage-receipt component; `harvest-attribution.ts` is not wired to the disaster flow |
| Response grade on season summary | partial | no | no | `disaster-desk.tsx:158-224` response score /100; `season-recap.tsx:226-238` has no event grade |
| Mitigation comparison against an ignore baseline | no | no | no | No baseline comparison in the disaster or recap surfaces |
| Unwinnable configuration reported | partial | no | no | "Not published" rows (`disaster-desk.tsx:289-302`) but no explicit unwinnable finding |
| Field/acre pickers by name with bounds | partial | partial | no | `insurance-claim-wizard.tsx:169-184` acres input `min=0`; no bound to planted acres or grouped field picker |
| Empty state | yes | no | no | "No open disasters. The event board shows what is active." `disaster-desk.tsx:245-248` |

## Gaps

- **No playbook preview or charge.** `ResponseRecap` lists actions taken and remaining per incident with crew cost and loss per day (`disaster-desk.tsx:180-215`), but there is no ordered checklist where each step shows cost, crew hours and expected protection before confirm, and no receipt stating that one missed deadline charged one unmitigated loss.
- **No 72-hour crop-loss clock.** `InsuranceClaimWizard` picks a policy, cause, acres and a note (`insurance-claim-wizard.tsx:116-198`); the preview says "the engine prices any indemnity" (`:101`) but shows no window countdown or late-refusal reason.
- **No aid receivable date.** The event card shows the notice deadline and document checkmarks (`disaster-desk.tsx:99-137`) and the aid pool shows required documents (`:277`), but the receivable lag/date is absent.
- **No damage receipt.** Damage factors, "counted once" and the bounded loss amount have no surface in the disaster flow; the response recap explicitly refuses to erase an unmitigated loss (`:218-221`), which is honest but not an explanation of what happened.
- **No response grade on the season summary.** The response score lives on the Disaster desk (`disaster-desk.tsx:196-203`) while `season-recap.tsx:226-238` lists generic score components; there is no grade or ignore-baseline comparison.
- **No frost/heat arm control.** `WeatherStrip` shows "heat dome armed/not armed", hot streak and smoke/lightning verdicts (`weather-strip.tsx:123-164`) as readouts; no arm button exists in the crisis flow.
- **Acres are unbounded in the claim form.** `insurance-claim-wizard.tsx:174-183` uses `min={0}` with no maximum tied to planted acres, so the prompt's "bounded to the field's planted acres" is not met.
- **Raw ids lead.** Disaster incidents and document names are monospace ids (`disaster-desk.tsx:187,121,133`) and the insurance policy picker prints `entry.id` in monospace (`insurance-claim-wizard.tsx:138`), contrary to plain-language naming.
- **A disabled claim step would need a visible reason.** The wizard omits `onConfirm` when no action matches (`insurance-claim-wizard.tsx:88`), but no reason text appears; `action-dialog.tsx:368-371` shows how to render one.

## Proposed UX

Reuse the Weather strip, Disaster desk and Claims/Insurance wizard; add a playbook checklist and a damage receipt, no new desk.

- **Event banner** on the Weather strip: event name, magnitude as a labelled band ("severe - band 3 of 5"), exposed fields by crop and acres, and time to act in hours plus phase/day. The existing work-window cause words (`weather-strip.tsx:25-36`) are the model.
- **Work-window strip** already drawn by `WorkWindowStrip` (`work-window-strip.tsx:15-71`); add per-operation rows spray/harvest/outdoor with `Allowed / Caution / Blocked` and the causing flag in text.
- **Incident card:** an ordered playbook checklist - each step with cost, crew hours, expected protection and a deadline in hours and phase; a missed step stays listed with "Charged: one unmitigated loss of $X" and the enabling action. Keep the existing actions-taken/remaining list (`disaster-desk.tsx:210-213`) as the status line.
- **Crop-loss wizard:** add a 72-hour countdown to the review stage (`insurance-claim-wizard.tsx:93-113`), bound acres to the field's planted acres with a stepper (`:174-183`), and show a refusal with the exact reason and appeal path when the window has closed.
- **Aid checklist:** keep notice deadline, documents and acre cap (`disaster-desk.tsx:94-137`); add the receivable date and a `pending - not yet decided` status until the engine rules.
- **Damage receipt:** name the factor, field and event, show the yield/quality change and a single "counted once" note, with a second capped factor listed as such.
- **Response grade:** on the season recap, show the score with components and an ignore-everything baseline for the same seed (`season-recap.tsx:226-238` already holds components).
- **Unwinnable finding:** pin a "losses exceed any mitigation - reported as a finding" row in the Integrity findings store (`integrity-desk.tsx:1153-1224`).

Primary flow: banner → work-window check → playbook step with preview → confirm → damage receipt → file loss and aid inside their windows → response grade.

## Data and server needs

- Event magnitude band, exposed fields with acres and notice time; `disaster-desk.tsx:86` has days active/remaining and compound factor but no band.
- A playbook step result with cost, crew hours, expected protection and a one-charge missed-deadline marker.
- Crop-loss window state (72-hour clock) and a refusal reason with the appeal path; `insurance-claim-wizard.tsx` currently has no window data.
- Aid receivable date and a pending/decided status; the desk has notice day and documents (`disaster-desk.tsx:99-137`).
- A damage receipt with factor, field and a "counted once" application note.
- An event-response grade and ignore-baseline comparison for the same seed on the recap.
- Field names grouped by crop with planted acres for the loss picker; document names in words instead of ids (`disaster-desk.tsx:121,133`).
- Redaction: no raw field id or tool name on the banner, incident card or wizard; keep the desk's "Not published - reason" pattern (`disaster-desk.tsx:289-302`).

## Accessibility

- Keyboard path through the banner, incident checklist and claims wizard; focus returns to the incident after a refusal (`action-dialog.tsx:262-285` is the existing focus/Escape pattern).
- Status is icon + text + colour: active, caution, blocked, expired; deadlines in hours and a phase/day, with a countdown that does not rely on colour.
- Reduced motion: the storm banner appears without shake or flash; damage numbers settle once. `juice.ts:11-16` keeps Guided at 2 with milestone 3, Manual 1, AI 0-1 - a crisis card is a level-2 warning, never a celebration.
- Magnitudes are labelled ranges, not just a number or a tint.
- At 360 px the incident, aid and claim checklists stack in one column; step/file/dismiss controls are 44 px; axe-clean with the incident card and wizard open.
- The event banner's accessible name matches its visible magnitude band and deadline; `work-window-strip.tsx:46-48` already uses `role="img"` plus an aria-label with the full text.

## Player mental model and learnability

- **Prerequisites:** weather affects crops and work, forecasts are uncertain, and insurers ask for documents.
- **Likely misconception:** a warning means damage is already decided. Correction: the notice shows the deadline and the action that still reduces the loss.
- **First success:** act on one event before its deadline and see a smaller loss than the baseline.
- **Teaching order:** work windows → event notice → incident playbook → crop-loss report → disaster aid → response grade.
- **Safe practice:** Practice mode with extremes on a small field; each response is previewed and the season can be replayed with the same seed.

## Usability risks

- **The forecast is read as certainty** - prevention: magnitude is a labelled band and the notice says what is uncertain; recovery: the event history shows the actual outcome.
- **A loss is blamed on the wrong cause** - prevention: the damage receipt names event and field; recovery: history lists each event and factor.
- **A warning arrives after the point of no return** - prevention: a warning counts only when an action still exists and the deadline is on the card; recovery: the enabling action stays on the card.
- **A claim is assumed paid** - prevention: the aid checklist shows requirements and receivable lag; recovery: status stays `pending` until the engine decides.
- **A disabled playbook step hides its reason** - prevention: name the blocking limit (crew hours, cash, window) and when it frees, as `action-dialog.tsx:368-371` does for actions; recovery: the step stays listed with the enabling action.
- **An aid row pending a decision is read as paid or denied** - prevention: "pending - not yet decided" with the receivable date; recovery: the status updates in place and the journal keeps the decision.
- **Acres default beyond the field** - prevention: bound the stepper to planted acres (`insurance-claim-wizard.tsx:174-183` has no max today); recovery: the refusal names the bound.

## Emotional experience and pacing

- **Before:** calm attention to a forecast, with a work-window strip that tells the truth.
- **During:** tension as the window narrows, with the deadline always visible and a real action available.
- **After:** relief or a fair weight depending on the outcome - both honest, both explained by a receipt.
- **Peak and ending:** the peak is the confirmed field result right after a weather pivot; the ending is a response grade that explains itself against a baseline. Remove helplessness: every warning offers an action.

## Juice and feedback moments

- **Forecast band shifts** (level 1): the band slides once with tabular numbers; reduced motion: static band; sound: none.
- **Playbook step lands** (level 2): the incident checklist ticks and the protection number settles; reduced motion: static check; sound: one firm click, opt-in.
- **Field outcome posts** (level 2): the field card settles on the new stand/quality value; reduced motion: 150 ms highlight; sound: soft rain/wind bed, opt-in.
- **Severe warning** (level 2): a calm amber card with cause and enabling action; reduced motion: static card; sound: one low note, opt-in.
- **Response grade** (level 3, earned): the summary settles with grade and baseline comparison, sober on a bad grade; reduced motion: static; sound: quiet, opt-in.

## Open questions

- Which forecast horizon is short enough to act on but long enough to plan?
- Should compound disasters be staggered or simultaneous for teachability?
- Is the aid paperwork a lesson in bureaucracy, or friction that should be automated behind a single "file claim" action?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:492-588`).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every event notice arrives while at least one action is still possible.
- [ ] Work windows state which flag blocks which operation (`weather-strip.tsx:148-164`).
- [ ] A missed deadline charges one unmitigated loss, not more.
- [ ] A crop-loss report inside 72 hours is accepted and outside it is refused with the reason.
- [ ] The aid checklist shows notice day, documents, acre cap and receivable date.
- [ ] A damage factor is applied once and the receipt says so.
- [ ] The response grade feeds the score and is shown against an ignore baseline.
- [ ] An unwinnable configuration is reported as a finding, not hidden.
- [ ] The banner, incident card and wizard show no raw tool name, JSON or field id; magnitudes are labelled ranges.
- [ ] A step and a claim show cost, cap and expected outcome before confirmation with units and bounds.
- [ ] At 360 px the incident checklist and claims wizard have no horizontal overflow and axe is clean with them open.

## Core dependencies (out of scope)

- Event rolling, staging, magnitude ceilings and stock-out impact are engine event authority; the UI displays them (`disaster-desk.tsx:67-156`).
- Work-window assessment is engine weather authority (`weather-strip.tsx:25-36`); the UI shows the flags.
- Incident playbooks, deadlines and charges are emergency-response authority; the UI must show only what the server publishes.
- Disaster-aid eligibility, acre caps and timing are engine authority; the UI never approves a claim it cannot verify.
- Damage math and the event-response score are engine authority (`disaster-desk.tsx:158-224` already avoids minting cash from the response score).
- The playbook preview, 72-hour clock, receivable date and damage receipt are server projections that do not exist today; without them these are designs, not UI-only changes.
