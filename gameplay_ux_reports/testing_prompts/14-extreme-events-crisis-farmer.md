# Extreme-events / compound-disaster crisis farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/14-extreme-events-crisis-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Weather strip publishes today's hazards and work windows with cause words, the Disaster desk gives an honest recovery ledger, acre-cap meter, document checklist and notice deadline, and the Security desk incident card carries deadlines, loss per day, escalation and playbook buttons; but an active event is only an alert row with a name and severity, the aid and crop-loss paths exist only as manual tools, wind and heat are not attributed on the work-window chips, and the damage receipt and response grade are explicitly unpublished.

## What the prompt asks for

- An event that stages, activates, reaches a magnitude ceiling, and gives notice early enough to act.
- Work windows that gate spraying, harvest and outdoor work by smoke, lightning, wind and heat, with the blocking flag stated.
- Incident playbooks: open, respond, check status, one unmitigated loss per missed deadline, correct escalation.
- Aid with paperwork and teeth: notice days, documents, acre cap, receivable lag, and a 72-hour crop-loss report.
- Damage counted once: hail, frost, heat and shatter factors reduce yield or quality exactly once and are bounded.
- Response that is scored: the event-response grade feeds conduct and score, and ignoring events is measurably worse.
- Survival possible but not guaranteed, and an unwinnable configuration reported rather than hidden.
- Previews: a playbook step's cost, crew hours and expected protection; a claim's expected indemnity beside the acre cap.
- Controls: a field picker grouped by crop with acres, and loss acres bounded to the field's planted acres.
- An in-dialog receipt for each incident step and claim: what was done, the deadline met or missed, and the next action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Event notice with magnitude band and fields | partial | no | no | Active events become alerts with name + severity `observe-views.ts:4928-4934`, read in `journal-panel.tsx:487-541`; bands exist in the engine `events-breadth.ts:56-73` but are not shown |
| Time to act in hours and phase | partial | no | no | `expiresAtTick` is on the alert but not rendered; deadline rows show days only `journal-panel.tsx:584-596` |
| Work windows per operation with the flag | partial | partial | no | `weather-strip.tsx:21-35,143-158`; engine gate `engine/index.ts:625-632` |
| Next open work window | no | no | no | `weather-strip.tsx:155-158` states no future-day verdict is published |
| Incident card with deadline and escalation | yes | partial | partial | `security-desk.tsx:119-279` |
| Playbook step preview (cost, hours, protection) | partial | no | no | Cost on the button `security-desk.tsx:271-274`; no protection preview |
| Incident open and status | no | partial | no | `open_incident` / `get_incident_status` exist as tools (`registry/emergency-response.ts:23,117`) but are absent from `action-catalog.ts` |
| Aid checklist: notice day, documents, cap | partial | no | partial | `disaster-desk.tsx:90-137,262-284` |
| Aid receivable date and expected indemnity | no | no | no | Not in `DisasterEventView` `protocol.ts:2257-2279`; unpublished list `disaster-recovery-view.ts:296-306` |
| File disaster aid | no | partial | no | `claim_disaster_aid` (`registry/disaster-aid.ts:87`) is manual-only |
| Crop-loss report with 72h window | no | partial | no | `report_crop_loss` (`registry/insurance.ts:419`) is manual-only; no countdown surface |
| Damage receipt, counted once | no | no | no | Explicitly not projected `disaster-recovery-view.ts:285-292` |
| Response score per incident | yes | partial | no | `disaster-desk.tsx:157-223` |
| Response grade and baseline comparison | no | no | no | Grade not published `disaster-recovery-view.ts:296-300`; season recap has no event section `season-recap.tsx:105-159` |
| Recovery ledger with one shared ceiling | yes | partial | partial | `disaster-desk.tsx:20-64,226-284` |
| Compound events named | partial | no | no | `compoundFactor` chip `disaster-desk.tsx:85`; engine `weather-compound-disasters.ts:215-248` |
| Empty state | yes | n/a | n/a | `disaster-desk.tsx:244-247`; no equivalent for active weather events |

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

## Gaps

- **No event banner.** An active event is one alert row with its name and severity (`journal-panel.tsx:519-522`); the magnitude band, exposed fields and time to act that the engine already computes (`events-breadth.ts:56-73,83-108`) never reach the player.
- **Work-window causes are half-mapped.** `WINDOW_CAUSE` names trafficability, smoke and lightning only (`weather-strip.tsx:22-27`); a wind or heat block falls through to `status - code`, which is exactly the raw code the prompt forbids.
- **No next window.** The strip says today only (`weather-strip.tsx:155-158`), so a blocked spray gives no "next open" time even when the player needs it to plan.
- **Work windows and aid are not guided.** `manage_work_windows`, `open_incident`, `get_incident_status`, `claim_disaster_aid` and `report_crop_loss` are all outside `action-catalog.ts`; a student can only reach them through the full tool form.
- **No playbook preview.** The incident buttons open the generic action dialog with a cost in the label (`security-desk.tsx:254-275`); there is no before-confirm block with cost, crew hours and expected protection beside the loss it avoids.
- **No incident timeline.** `actionsTaken` and `remainingActions` are one comma-joined line (`disaster-desk.tsx:210-211`), not an ordered checklist with deadlines.
- **No aid filing or loss-report wizard.** The Disaster card is read-only: it shows documents and the acre cap (`disaster-desk.tsx:116-136`) but has no file action, no receivable date, and no 72-hour countdown.
- **No damage receipt.** The desk says a factor applies once but projects no per-factor record (`disaster-recovery-view.ts:285-292`), so a student cannot see which event hit which field.
- **No response grade or baseline.** The recap is advisory with a containment rate and per-incident score (`disaster-desk.tsx:157-178`), and the season summary never mentions events.
- **Raw identifiers lead.** Incident ids, action ids and document names are monospace (`disaster-desk.tsx:120,132,186,210-211`); a field or system is never named in farm words.

## Proposed UX

- **Weather strip, event mode:** when an event is active, a calm banner replaces the chips: `Derecho - strong (0.8-1.4)`, `Exposed: north 40 corn, machine shed`, `Act before Evening, day 40 (9 h)`, with a primary `Respond` and a secondary `Read notice`. Estimate styling for the band, settled styling for the clock.
- **Work-window strip:** one row per operation (`Spray`, `Harvest`, `Outdoor`) with `open`, `caution` or `blocked`, a cause chip (`lightning within 10 miles`), and `next window Midday, day 41`; unknown engine codes are listed under a `Not yet explained` disclosure, not shouted raw.
- **Incident card, one home:** move the full incident experience to the Disaster desk; each incident is a card with a playbook checklist (step, status, cost, crew hours, expected protection, deadline), a `Preview step` block before confirm, and the escalation state in words. Security keeps its incidents but links here for the playbook.
- **Claims wizard, two paths:** `Crop loss` (field grouped by crop with acres, acres stepper bounded to planted acres, evidence, 72-hour countdown) and `Disaster aid` (notice day, documents with filed/missing marks, filed acres bounded to the acre cap, expected indemnity as an estimate, receivable date). The receipt says `pending - not yet decided` until the engine decides.
- **Damage receipt:** after a hit, one line per applied factor (`Hail - north 40 - yield -12% - counted once`) or `Damage receipt not published` with the field that failed.
- **Response grade:** if the engine publishes only a score, show `Response 67/100 - grade not published` beside the containment rate; if a baseline exists, show `vs ignore-everything 41/100`. Never invent a letter.
- **Season summary:** an `Events` section with each event, responded or ignored, the score, and the cash effect if published.

Primary flow: notice the banner -> read the band and exposed fields -> open the incident -> preview a step -> confirm -> read the receipt with the deadline -> file the loss or aid claim inside its window -> read the response score at season end.

## Data and server needs

- Magnitude band, affected systems and stage on the active-event alert, read from `summarizeEventBreadth` (`events-breadth.ts:167-190`) instead of the bare name.
- Time to act in ticks, hours and phase on the same alert.
- Per-operation work-window code and the next open window from the engine's `assessWorkWindow` (`observe-views.ts:2241-2302`).
- Receivable date and an indemnity estimate on the aid projection (`disaster-recovery-view.ts`), or an explicit "not persisted" reason as today.
- Per-factor damage rows for the receipt, or the existing honest unpublished entry.
- The response grade and baseline from the scoring authority; the current projection only carries the advisory score (`disaster-recovery-view.ts:268-283`).
- Incident action options with cost, crew hours and expected protection so the preview can be built without re-deriving.

## Accessibility

- Keyboard: banner -> incident checklist -> claims wizard; each step button and the acre stepper are focusable in order, Escape closes with the form kept.
- Status is icon + text + colour: active, caution, blocked, expired each carry a word (`disaster-desk.tsx:30-34` is the model).
- Deadlines appear in hours and a phase/day, with the countdown text, never colour alone.
- Magnitudes are labelled ranges with a word (`moderate`, `strong`) and the numbers.
- Reduced motion: the storm banner appears without flash or shake; the damage line settles once (`weather-strip.tsx` has no animation today, so keep it that way).
- 360 px: the incident checklist, aid checklist and wizard stack in one column; step, file and dismiss are at least 44 px.
- Axe: the banner's accessible name matches its visible band and deadline; the incident card is a labelled region.

## Player mental model and learnability

- **Prerequisites:** weather affects crops and work, forecasts are uncertain, and insurers ask for documents.
- **Likely misconception:** a warning means the damage is already decided. The correction: the notice shows the deadline and the action that still reduces the loss.
- **First success:** act on one event before its deadline and see a smaller loss than the baseline.
- **Teaching order:** work windows -> event notice -> incident playbook -> crop-loss report -> disaster aid -> response score.
- **Safe practice:** Practice mode with extremes on a small field; each response is previewed and a season can be replayed with the same seed.

## Usability risks

- **The forecast is read as certainty** - prevention: the magnitude is a labelled band and the notice says what is still uncertain; recovery: the event history shows the actual outcome.
- **A loss is blamed on the wrong cause** - prevention: the damage receipt names the event and the field, or says it is not published; recovery: the history lists each event and its factor.
- **A warning arrives after the point of no return** - prevention: only show a warning when an action still exists, with the deadline on the card; recovery: the enabling action stays on the card.
- **A claim is assumed paid** - prevention: the aid checklist shows each requirement and the receivable date; recovery: the status stays `pending` until the engine decides.
- **A disabled playbook step hides its reason** - prevention: the step says which limit blocks it (crew hours, cash, the window) and when it frees; recovery: it stays listed with the enabling action.
- **A pending aid row reads as paid or denied** - prevention: `pending - not yet decided` with the receivable date; recovery: the status updates in place and the journal keeps the decision.

## Emotional experience and pacing

- **Before:** calm attention to a forecast.
- **During:** tension as the window narrows, with the deadline always visible.
- **After:** relief or a fair weight depending on the outcome - both honest.
- **Peak and ending:** the peak is the confirmed field result right after a weather pivot; the ending is the response score that explains itself. Remove helplessness: every warning offers an action.

## Juice and feedback moments

- **Forecast band shifts** (level 1): the band slides once with tabular numbers; reduced motion: static band and final numbers; sound: none.
- **Playbook step lands** (level 2): the checklist ticks and the protection number settles; reduced motion: static check; sound: one firm click, opt-in.
- **Field outcome posts** (level 2): the field card settles on the new stand or quality value; reduced motion: a 150 ms highlight; sound: a soft rain or wind bed, opt-in.
- **Severe warning** (level 2): a calm amber card with the cause and the enabling action; reduced motion: static card; sound: one low note, opt-in.
- **Response score** (level 3): the summary settles with the score and the baseline comparison, sober on a bad result; reduced motion: static; sound: quiet, opt-in.

## Open questions

- Which forecast horizon is short enough to act on but long enough to plan around?
- Should compound disasters be staggered or simultaneous for teachability?
- Is the aid paperwork a lesson in bureaucracy, or friction that should be automated?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every event notice arrives while at least one action is still possible, with a magnitude band and a deadline.
- [ ] Work windows state which flag blocks which operation, and offer the next open window.
- [ ] An incident charges one unmitigated loss per missed deadline, not more, and the card says so.
- [ ] A crop-loss report inside 72 hours is accepted, and outside it is refused with the reason.
- [ ] The aid checklist shows notice day, documents, acre cap and receivable date.
- [ ] A damage factor is applied once and the receipt says so, or says it is not published.
- [ ] The response score is shown, and a grade only when the engine publishes one, against a baseline when one exists.
- [ ] An unwinnable configuration is reported as a finding, not hidden.
- [ ] The event banner, incident card and wizard show no raw tool name, JSON or field id; magnitudes are labelled ranges and deadlines are in hours and a phase.
- [ ] A playbook step and a claim show their cost, cap and expected outcome before confirmation, and every number carries a unit and a bound.
- [ ] Each response ends in an in-dialog receipt that says what was avoided or charged and offers the next action.
- [ ] At 360 px the incident checklist and claims wizard have no horizontal overflow, and axe reports no serious or critical violations with them open.

## Core dependencies (out of scope)

- Event rolling, staging, magnitude ceilings and stock-out impact are engine event authority (`events.ts`, `events-breadth.ts`); the UI displays them.
- Work-window assessment is engine weather authority (`work-windows.ts`); the UI shows the flags.
- Incident playbooks, deadlines and charges are emergency-response authority (`emergency-response.ts`); the UI shows the steps and outcomes.
- Disaster-aid eligibility, acre caps and timing are engine authority (`disaster-aid.ts`); the UI never approves a claim it cannot verify.
- Damage math and the event-response score are engine authority; the UI shows the factors and the score.
