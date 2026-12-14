# Extreme-events / compound-disaster crisis farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/14-extreme-events-crisis-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already stages events, assesses work windows, runs incident playbooks and tracks aid paperwork, and the Guided HUD shows a weather line, but the dashboard has no event banner, no work-window strip, no Incident desk, no aid checklist, no crop-loss countdown and no response grade.

## What the prompt asks for

- **Events are perceivable:** an event stages, becomes active, reaches its magnitude ceiling, and the notice arrives with time to act.
- **Work windows gate the day:** smoke, lightning, wind and heat flags change whether spraying, harvest and outdoor work are allowed, with the reason stated.
- **Incidents have playbooks:** open, respond and status work; a missed deadline charges one unmitigated loss; escalation is correct.
- **Aid has paperwork and teeth:** notice days, documents and acre cap are checked, the receivable lag is shown, and a crop-loss report has its 72-hour window.
- **Damage counts once:** hail, frost, heat and shatter reduce yield or quality exactly once and the loss is bounded.
- **Response is scored:** the event-response grade feeds conduct and score, and ignoring events is measurably worse.
- **Survival is possible but not guaranteed:** a fixed seed can end solvent with mitigation, and an unwinnable configuration is reported rather than hidden.
- **Surfaces:** Weather strip, Alerts inbox, Incident desk, Claims wizard, and the season summary's event-response grade.
- **Before commitment:** a playbook step shows cost and expected protection; a claim shows missing documents.
- **Never hide:** an event that ended without a notice, a double-counted or capped loss, or an aid decision the engine has not made - the last stays "pending".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Event banner: name, magnitude band, fields exposed, time to act | partial | partial | no | `farm-summary.tsx:83-89` shows one weather line from `WeatherView` (`protocol.ts:1163-1166`); no event banner component exists |
| Work-window strip with flags and reasons | no | no | no | `assessWorkWindow` returns spray/harvest/outdoor status, reasons, code and enabling tool (`work-windows.ts:189-260`) and is projected (`observe-views.ts:1771`); no component renders it |
| Incident playbook: open, respond, status | partial | yes | partial | Tools exist (`registry/emergency-response.ts:23`, `:47`, `:100`); they appear only as specialist actions in More tools (`action-catalog.ts:1266-1284`) |
| Incident card with steps, deadline, cost, charge | no | no | no | `incidentAlerts` (`emergency-response.ts:734`) is engine-side; no `incidents` projection exists in `DeskViews` (`protocol.ts:931-962`) |
| Check incident status | partial | yes | partial | `get_incident_status` returns incidents, alerts and containment (`registry/emergency-response.ts:100-115`), rendered as generic result details |
| Aid checklist: notice day, documents, acre cap, receivable date | no | no | no | `disaster-aid.ts:43` (30 notice days), `:46` documents, `:53` (45-day lag), `:255` status; `claim_disaster_aid`, `file_disaster_aid_documents`, `get_disaster_aid_status` have no desk |
| Crop-loss report with the 72-hour window | no | partial | no | `report_crop_loss` exists (`registry/insurance.ts:419`); `insurance-claim-wizard.tsx:73-199` collects policy, cause, acres and note with no window or countdown |
| Damage receipt: factor, change, "counted once" | partial | partial | no | Harvest attribution in `crop-desk.tsx:572-702`; no single-application receipt for hail/frost/heat/shatter |
| Response grade with ignore baseline | no | no | no | `scoreEventResponse` feeds a response score (`registry/emergency-response.ts:60-85`); `season-recap.ts:295` lists score components and gates but no event-response grade or baseline |
| Alerts inbox for notices | partial | partial | no | `journal-panel.tsx:346-362` prints `summaryOf(alert)` only; alerts are `readonly unknown[]` (`protocol.ts:1197`) |
| Deadline countdown in hours and phase | no | no | no | `deadlineDays`/`daysUntil` render as "in Nd" at `journal-panel.tsx:381` and `office-dialog.tsx:644-646` |
| Unwinnable configuration reported | no | no | no | No finding surface exists |
| Empty state "No weather events active" | no | no | no | Nothing frames a quiet weather day |

Legend: yes = the requirement is met; partial = some evidence exists but the requirement is not fully met; no = no surface exists.

## Gaps

- Work windows are computed (`assessWorkWindow`, `work-windows.ts:189`) and projected (`observe-views.ts:1771`) but no Guided or Manual component renders the spray/harvest/outdoor statuses; `manage_work_windows` (`registry/work-windows.ts:22`) is only a More-tools form.
- Incident state has no desk: `office-dialog.tsx:53-189` has no Incidents tab, and `DeskViews` (`protocol.ts:931`) has no incident block, so playbook steps, deadlines and charges can only be read from raw tool output.
- `src/_astro/src/components/game/journal-panel.tsx:346` renders alerts as one string; severity, deadline, enabling tool and loss per day are dropped even though the alert objects carry them.
- `src/_astro/src/components/game/insurance-claim-wizard.tsx:98` says the engine prices any indemnity, but the wizard has no 72-hour countdown, no required-document list, no acre cap and no receivable date, so aid feels like a form, not paperwork with teeth.
- No damage receipt names the event, field and factor with a "counted once" note; harvest attribution (`crop-desk.tsx:572`) covers yield causes but not a hail/frost/heat/shatter single-application statement.
- No response grade or ignore-everything baseline is projected or shown; `season-recap.ts` has score components and gates only.
- The Weather strip is a single HUD line; `WeatherView.days` (seven days of temperature, rain, wind, humidity, solar) is never shown as a forecast table.
- No finding surface exists for an unwinnable extreme configuration.

## Proposed UX

- **Event banner (Weather strip):** event name, magnitude as a labelled band ("moderate 40-60% of ceiling"), fields exposed, and time to act in hours plus phase, with an "Act now" link to the first playbook step.
- **Work-window strip:** three rows (spray, harvest, outdoor), each open / marginal / closed with the causing flag in words ("lightning within 10 miles", "smoke index 52"), plus the enabling tool when closed.
- **Incident desk (Office tab):** one card per incident with the playbook as an ordered checklist; each step shows its cost and expected protection; the deadline shows hours and phase; a missed deadline shows the one charge it posted; escalation is a labelled state.
- **Aid checklist (Claims wizard):** for each aid kind, the notice day, each required document with a check or missing mark, the acre cap with current acreage, and the projected receivable date.
- **Crop-loss report:** field, evidence, the loss estimate labelled an estimate, and a countdown to the 72-hour window with accepted or refused plus the reason.
- **Damage receipt:** which factor applied, the yield or quality change, the cap if applied, and the line "counted once".
- **Response grade:** grade, its components, and the same-seed ignore-everything baseline as a comparison row.
- **Primary flow:** notice → check windows → open incident → run a step before the deadline → see damage avoided or taken → file the loss report and aid claim inside their windows → read the grade.
- **Empty state:** "No weather events active. Work windows are normal."

## Data and server needs

- Project incidents into a typed `DeskViews.incidents` block (`protocol.ts:931`): incident id, kind, status, steps with cost and protection, deadline tick, remaining actions, loss per day and response score.
- Project `workWindow` assessments (spray, harvest, outdoor: status, reasons, code, enabling tool) into the context instead of leaving them inside tool output.
- Extend the alert projection used by `journal-panel.tsx:346` to carry `enablingTool`, `deadlineDay`, `remainingActions` and `lossPerDayCents`.
- Add an `aid` block from `disaster-aid.ts`: kind, notice day, required documents with status, acre cap, acreage filed, receivable day and filing status.
- Add a crop-loss window (`openedAt`, `closesAt`, `hoursLeft`, `accepted`) to the claim preview.
- Extend `PreviewResult.details` (`protocol.ts:1240`) with `damageFactor`, `fieldId`, `appliedOnce`, `capped` and `chargeCents`.
- Project a `responseGrade` with components and the ignore baseline into `SessionDetail` (`protocol.ts:1250`) or the season recap.
- Keep seeds redacted; magnitude bands and outcomes may be shown, raw draws and seeds may not.

## Accessibility

- Keyboard path through the banner, the work-window rows, the incident checklist and the claims wizard; focus returns to the incident card after a step.
- Status is icon + text + colour: open, marginal, closed, active, expired; never colour alone.
- Deadlines show hours and a phase/day, and the countdown has a text form ("18 h left, Evening day 40").
- Reduced motion: the storm banner appears without a shake or flash; damage numbers settle once.
- Magnitudes are labelled ranges, not a bare number; the work-window strip is a list with text statuses.

## Player mental model and learnability

- **Prerequisites:** weather affects crops and work, forecasts are uncertain, and insurers ask for documents.
- **Likely misconception:** a warning means damage is already decided. The correction: the notice shows the deadline and the action that still reduces the loss.
- **First success:** act on one event before its deadline and see a smaller loss than the baseline.
- **Teaching order:** work windows → event notice → incident playbook → crop-loss report → disaster aid → response grade.
- **Safe practice:** Practice mode with extremes on a small field; each response is previewed, and a season can be replayed with the same seed.

## Usability risks

- **The forecast is read as certainty** - prevention: the magnitude is a labelled band and the notice says what is still uncertain; recovery: the event history shows the actual outcome.
- **A loss is blamed on the wrong cause** - prevention: the damage receipt names the event and the field; recovery: the history lists each event and its factor.
- **A warning arrives after the point of no return** - prevention: a warning only counts when an action still exists, and the deadline is on the card; recovery: the enabling action stays on the card.
- **Trust risk: a claim is assumed paid** - prevention: the aid checklist shows every requirement and the receivable lag; recovery: the status stays "pending" until the engine decides.

## Emotional experience and pacing

- **Before:** calm attention to a forecast.
- **During:** tension as the window narrows, with the deadline always visible.
- **After:** relief or a fair weight depending on the outcome - both honest.
- **Peak and ending:** the peak is the confirmed field result right after a weather pivot; the ending is the response grade that explains itself. Remove helplessness: every warning offers an action.

## Juice and feedback moments

- **Forecast band shifts** (level 1): the band slides once with tabular numbers; reduced motion: static band and final numbers; sound: none.
- **Playbook step lands** (level 2): the checklist ticks and the protection number settles; reduced motion: static check; sound: one firm click, opt-in.
- **Field outcome posts** (level 2): the field card settles on the new stand or quality value; reduced motion: 150 ms highlight; sound: a soft rain or wind bed, opt-in.
- **Severe warning** (level 2): a calm amber card with the cause and the enabling action; reduced motion: static card; sound: one low note, opt-in.
- **Response grade** (level 3): the summary settles with the grade and the baseline comparison, sober on a bad grade; reduced motion: static; sound: quiet completion, opt-in.

## Open questions

- Which forecast horizon is short enough to act on but long enough to plan?
- Should compound disasters be staggered or simultaneous for teachability?
- Is the aid paperwork a lesson in bureaucracy, or friction that should be automated?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every event notice arrives while at least one action is still possible.
- [ ] Work windows state which flag blocks which operation.
- [ ] An incident charges one unmitigated loss per missed deadline, not more.
- [ ] A crop-loss report inside 72 hours is accepted; outside it is refused with the reason.
- [ ] The aid checklist shows notice day, documents, acre cap and receivable date.
- [ ] A damage factor is applied once and the receipt says so.
- [ ] The response grade feeds the score and is shown against an ignore baseline.
- [ ] An unwinnable configuration is reported as a finding, not hidden.

## Core dependencies (out of scope)

- Event rolling, staging, magnitude ceilings and stock-out impact are engine event authority; the UI displays them.
- Work-window assessment is engine weather authority; the UI shows the flags.
- Incident playbooks, deadlines and charges are emergency-response authority; the UI shows the steps and outcomes.
- Disaster-aid eligibility, acre caps and timing are engine authority; the UI never approves a claim it cannot verify.
- Damage math and the event-response score are engine authority; the UI shows the factors and the grade.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Work windows are computed (`assessWorkWindow`, `work-windows.ts:189`) and projected (`observe-views.ts:1771`) but no Guided or Manual component renders the spray/harvest/outdoor statuses; `manage_work_windows` (`registry/work-windows.ts:22`) is only a More-tools form.
  - Incident state has no desk: `office-dialog.tsx:53-189` has no Incidents tab, and `DeskViews` (`protocol.ts:931`) has no incident block, so playbook steps, deadlines and charges can only be read from raw tool output.
  - `src/_astro/src/components/game/journal-panel.tsx:346` renders alerts as one string; severity, deadline, enabling tool and loss per day are dropped even though the alert objects carry them.
  - `src/_astro/src/components/game/insurance-claim-wizard.tsx:98` says the engine prices any indemnity, but the wizard has no 72-hour countdown, no required-document list, no acre cap and no receivable date, so aid feels like a form, not paperwork with teeth.
  - No damage receipt names the event, field and factor with a "counted once" note; harvest attribution (`crop-desk.tsx:572`) covers yield causes but not a hail/frost/heat/shatter single-application statement.
  - No response grade or ignore-everything baseline is projected or shown; `season-recap.ts` has score components and gates only.
  - The Weather strip is a single HUD line; `WeatherView.days` (seven days of temperature, rain, wind, humidity, solar) is never shown as a forecast table.
  - No finding surface exists for an unwinnable extreme configuration.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
