# Frost protection, winterisation and burst pipe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-05-frost-and-winterisation.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk shows tonight's minimum, a freeze-risk badge, the day-280 deadline, a winterisation checklist and a burst banner with a repair action, but frost protection has no visible verb, no capacity meter and no morning report, and the winterisation rows are guessed from record keys rather than the engine's per-field status.

## What the prompt asks for

- Frost as a forecast-and-decision loop: tonight's low, crops at risk, expected stand loss and the priced protection.
- Winterisation as a dated obligation: deadline day 280, status per line, cost, crew and the consequence if missed.
- A burst pipe as a visible emergency with a cost, a window and a repair path.
- Recoverable hazards: every warning names what happened, what it blocks and what to do next.
- Protection is limited per night, so the player must prioritise fields.
- Guided: a `Frost watch` card in the Weather group, a winterisation countdown on the Water card, a burst banner on the Water card and affected field cards, journal and inbox.
- Manual: the Water tools, plus field card actions `Protect from frost` and `Harvest early`.
- AI cockpit: a `Cold season` job view with the forecast it saw, the fields protected or skipped, and the cents spent.
- Panels: protection dialog with capacity, morning report, per-line winterisation rows and `Winterise all`, burst banner with days left, history, empty state.
- Accessibility: keyboard path, risk words and icons, °C with a below-freezing label, units, reduced motion, and plain-language tooltips.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Frost watch card with tonight's low and fields at risk | partial | partial | no | `water-desk.tsx:890-908` shows tonight's min, a freeze-risk badge and the forecast; no per-field crop, stage or hardiness list |
| Protection dialog with cost each, total and capacity meter | no | no | no | The `frost` verb is buried in `manage_water_ops` (`water-operations.ts:34-44`, `106-160`); capacity data exists only in the result (`water-operations.ts:388-432`) |
| `Protect from frost` on a field card | no | no | no | The action catalog has no frost action (`action-catalog.ts:42-949`); a frost warning maps to `spray` instead (`suggestions.ts:91-93`) |
| Skip protection and record the accepted risk | no | no | no | No UI or record path |
| Harvest early as the alternative | partial | partial | no | `terminate` (`action-catalog.ts:144-152`) and `harvest` (`134-143`); no frost-specific maturity warning |
| Morning frost report | no | no | no | Night resolution exists (`advanceWaterOpsNight`, `water-operations.ts:439-480`) but its result is journal/notice text only |
| Winterisation panel: deadline, days left, progress, per-line rows, `Winterise all` | partial | partial | no | `water-desk.tsx:890-1011`; deadline and due count from `observe-views.ts:2330-2352`; checklist `water-plan.ts:620-676`; no per-line engine rows and no winterise-all button |
| Burst banner: line, field, blocked, cost, days left, `Repair now` | partial | partial | no | `water-desk.tsx:466-482`; repair-window text `997-1008`; `repair_burst_pipe` (`infrastructure.ts:626`); no field served and no days left unless a record publishes `repairWindow` (`water-plan.ts:649-662`) |
| Countdown warnings at 14/7/2 days | no | no | no | Only an overdue alert (`observe-alerts.ts:1191-1210`); `namedDeadlines` has no water entry (`506-538`) |
| History of frost events, winterisation and repairs | no | no | no | Records browser `water-desk.tsx:1216-1305` is the closest |
| Journal/inbox record of hazards | partial | partial | partial | Journal in localStorage (`language.ts:78-152`); inbox `SessionDetail.inbox` (`protocol.ts:1250-1254`) |
| AI cold-season view | no | no | partial | `manage_water` groups under water (`decision-trace.ts:59`); `winterise_irrigation`/`repair_burst_pipe` have no prefix and fall to `other` (`decision-trace.ts:20-83`) |
| Empty state | partial | - | - | `water-desk.tsx:916-919` "No frost or winterisation rows reported." |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- Frost protection has no visible verb: there is no catalog action, no card button and no dialog, while the engine offers `armFrostProtection` at 18,000¢ per night (`water-operations.ts:344-436`; `water-rights.ts:1320`).
- The nightly capacity (4 arms, `water-operations.ts:76`) is only returned after a successful arm (`401-432`); the player cannot see "2 of 4 used" before choosing.
- The frost suggestion in the client maps to `spray` (`suggestions.ts:91-93`), which is a different operation; nothing tells the student that arming frost protection is the real response.
- No per-field hardiness read: `FROST_CROP_HARDINESS_C`, `FROST_TENDER_CROPS` and the eligibility threshold (`water-rights.ts:1193-1243`, `1346-1362`) are never displayed by any frontend module.
- No morning report: the Night outcome (`FROST_PROTECTION_RESULT`, `water-operations.ts:439-480`) is a notice, not a per-field protected/untouched/hit card.
- Winterisation rows are heuristic record-key scans (`water-plan.ts:366-434`) instead of `get_winterisation_status`, which already publishes per field `winterised`, `overdue`, `daysUntil`, `burstActive`, `burstUntilDay` and the enabling tool (`infrastructure.ts:566-620`).
- The deadline warns only after it is missed (`observe-alerts.ts:1191-1210`); there is no 14/7/2-day countdown.
- The burst banner shows a record id and an estimate; `burstUntilDay` is published by `get_water_status` (`water.ts:260-262`) but not read by the banner.
- `winterise_irrigation` with no field id silently picks one (`water-operations.ts:58-82`); the confirm never names the chosen field.
- No history of last season's events.

## Proposed UX

- **Frost watch card (Weather group on the map):** tonight's low with "below freezing" wording, hours below freezing, then one row per field: crop, stage, `tender`/`hardy`, risk band, expected stand loss and a protect checkbox. Footer: "You can protect 2 of 4 arms tonight."
- **Protection dialog:** selected fields, 18,000¢ each, total, expected loss reduced, the capacity meter, and two exits - `Protect fewer fields` and `Accept the risk` (which records the skip in the journal).
- **Morning frost report:** per field `protected`, `untouched` or `hit`, the stand assessment and the cash total; it stays in the journal and can be reopened from the Frost card.
- **Winterisation panel:** `Day 280` with days left, a progress bar, per-line rows (`yard hydrant`, `pivot 1`, `river intake`) with status and cost, and `Winterise all` showing 6,000¢ and the crew.
- **Burst banner:** line, field served, `irrigation blocked`, `17 days left`, cost and `Repair now`.
- **Countdown chips** at 14, 7 and 2 days on the Water card and as a deadline in the journal.
- **Field card actions:** `Protect from frost` (greyed with a reason when the crop is not tender or no frost is forecast) and `Harvest early` with the maturity warning.
- **History strip:** last season's frost nights, winterisation date and burst repairs.
- Primary flow: cold forecast -> Frost watch -> dialog with capacity -> confirm -> morning report -> winterisation checklist -> burst repair if needed.

## Data and server needs

- Project the frost-arm state (`frostArms`, pending per night, capacity) from `waterOpsFor` (`water-operations.ts:151`) into a typed `water` desk block (`protocol.ts:931-962`); it is not in `TurnContext` today.
- Project `get_winterisation_status` data (`infrastructure.ts:566-620`) per field instead of letting the client re-scan records.
- Publish frost eligibility per field (`frostProtectionEligibility`, `water-rights.ts:1346-1362`) with the threshold so the button can state why it is disabled.
- Include `FROST_PROTECTION_COST_CENTS`, `MAX_FROST_ARMS_PER_NIGHT`, `WINTERISATION_COST_CENTS`, `BURST_PIPE_REPAIR_COST_CENTS` and `BURST_REPAIR_WINDOW_DAYS` in preview details (`protocol.ts:1240-1248`).
- Publish `burstUntilDay` and the affected field on the burst banner data (`water.ts:260-262` already computes it).
- Add frost and winterisation entries to `SessionDetail.inbox` (`protocol.ts:1253`) and to `namedDeadlines` (`observe-alerts.ts:506-538`).
- Keep the freeze forecast labelled advisory (`observe-views.ts:2330-2352` publishes `basis` and `settlementInput: false`).

## Accessibility

- Keyboard path from the Weather card -> frost dialog -> field checkboxes -> confirm, with a focus trap (`action-dialog.tsx:64`).
- Risk bands carry words and icons beside colour; temperatures use °C with a "below freezing" label.
- Costs carry units and `tabular-nums`.
- Reduced motion: no frost animation; the morning report is a plain list.
- Tooltips or glossary entries for "tender crop", "stand failure" and "winterise"; `glossary.ts` has none today.

## Player mental model and learnability

- **Prerequisites:** a cold night can kill a tender crop, and irrigation lines hold water that freezes.
- **Likely misconception:** paying for frost protection saves the whole stand. Protection only cuts the risk, only covers fields within tonight's arms, and the morning report must show protected versus hit.
- **First success:** protect one field on the tutorial frost night and read the morning report showing the stand saved and the cash spent.
- **Teaching order:** tonight's forecast and risk band, protecting within capacity, harvesting early as the alternative, then winterisation by day 280, then the burst repair window.
- **Safe practice:** a scripted first frost night with one field and a fixed low cost.

## Usability risks

- **Spending on protection without seeing the capacity meter** - prevention: the dialog shows "N of M arms" with cost each; recovery: change the selection before confirm and nothing is charged until confirmed.
- **Treating the risk band as a guarantee** - prevention: bands are labelled with expected loss, not certainty; recovery: the morning report compares protected and hit fields against what was promised.
- **Missing the winterisation deadline** - prevention: countdowns at 14/7/2 days; recovery: winterise late with the raised burst risk shown, not hidden.
- **Ignoring a burst banner** - prevention: the banner names the line, the blocked field and days left; recovery: repair from the banner and see flow restored.
- **Winterising the wrong field** - prevention: the confirm names the field the engine will pick (`water-operations.ts:58-82`); recovery: cancel and pass the field explicitly.

## Emotional experience and pacing

- **Before:** alert tension when a cold front appears.
- **During:** a constrained, deliberate choice - spending cash to protect the most valuable fields with limited arms.
- **After:** relief or honest disappointment on the morning report, and closure when winterisation is done.
- **Peak and ending:** the protection confirm is the peak; the morning report and the winterisation receipt are the endings. Remove any feeling that a burst repair is a random punishment by showing the missed deadline beforehand.

## Juice and feedback moments

- **Protection confirm** (level 2): the selected field chips turn protected and the capacity meter drains; reduced motion: instant chips; sound: low pump hum, opt-in.
- **Morning frost report** (level 2): each field ticks protected, untouched or hit and the stand number settles; reduced motion: final list; sound: none.
- **Winterisation receipt** (level 1): the deadline badge flips from due to done and the progress bar completes; reduced motion: same; sound: none.
- **Burst repair** (level 2): the banner collapses and the blocked field chip clears; reduced motion: instant; sound: none.

## Open questions

- Does the nightly capacity limit read as a fair constraint or an arbitrary cap on the first frost night?
- Is a burst pipe understood as a consequence of missed winterisation, or does it read as random?
- Which is more legible for a student: the risk band or the expected loss in bushels?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The forecast, the fields at risk and the cost are shown before confirming protection.
- [ ] Protection capacity per night is visible and enforced.
- [ ] The morning report says which fields were protected and which were hit.
- [ ] Winterisation has a visible deadline, a checklist and a receipt.
- [ ] A burst pipe blocks irrigation, shows its repair window and can be repaired from the banner.
- [ ] A skipped action is recorded with the accepted risk.
- [ ] A rejected action changes nothing.

## Core dependencies (out of scope)

- Frost probability, crop hardiness and stand-loss risk are engine calibration (`water-rights.ts:1193-1390`).
- Protection cost and risk reduction are engine values (`water-rights.ts:1320-1390`); the UI displays them.
- The winterisation deadline day and burst seeding rules are engine rules (`water-rights.ts:951-1100`).
- Repair cost and window length are engine constants (`water-rights.ts:962-968`).
- Insurance and NAV effects of frost losses are engine scoring.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - Frost protection has no visible verb: there is no catalog action, no card button and no dialog, while the engine offers `armFrostProtection` at 18,000¢ per night (`water-operations.ts:344-436`; `water-rights.ts:1320`). - still open
  - The nightly capacity (4 arms, `water-operations.ts:76`) is only returned after a successful arm (`401-432`); the player cannot see "2 of 4 used" before choosing. - still open
  - The frost suggestion in the client maps to `spray` (`suggestions.ts:91-93`), which is a different operation; nothing tells the student that arming frost protection is the real response. - still open
  - No per-field hardiness read: `FROST_CROP_HARDINESS_C`, `FROST_TENDER_CROPS` and the eligibility threshold (`water-rights.ts:1193-1243`, `1346-1362`) are never displayed by any frontend module. - still open
  - No morning report: the Night outcome (`FROST_PROTECTION_RESULT`, `water-operations.ts:439-480`) is a notice, not a per-field protected/untouched/hit card. - still open
  - Winterisation rows are heuristic record-key scans (`water-plan.ts:366-434`) instead of `get_winterisation_status`, which already publishes per field `winterised`, `overdue`, `daysUntil`, `burstActive`, `burstUntilDay` and the enabling tool (`infrastructure.ts:566-620`). - still open
  - The deadline warns only after it is missed (`observe-alerts.ts:1191-1210`); there is no 14/7/2-day countdown. - still open
  - The burst banner shows a record id and an estimate; `burstUntilDay` is published by `get_water_status` (`water.ts:260-262`) but not read by the banner. - still open
  - `winterise_irrigation` with no field id silently picks one (`water-operations.ts:58-82`); the confirm never names the chosen field. - still open
  - No history of last season's events. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
