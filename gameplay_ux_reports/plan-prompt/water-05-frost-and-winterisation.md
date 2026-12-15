# Frost protection, winterisation and burst pipe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-05-frost-and-winterisation.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water & Energy desk shows tonight's low, a freeze-risk badge, the day-280 winterisation deadline, an overdue count, per-field rows, a checklist with a progress gauge, the repair-window line and a burst banner with a repair action, and frost protection is a real priced tool with a four-arm nightly cap and a Night result notice; but there is no at-risk field list, no protection dialog or capacity meter, no morning frost report, no pre-deadline countdown, no line-level winterisation and no frost history.

## What the prompt asks for

- Make frost a forecast-and-decision loop: tonight's low, crops at risk, expected stand loss and the priced protection.
- Make winterisation a dated obligation: day 280, per-line status, cost, crew and the consequence of missing it.
- Make a burst pipe a visible emergency with cost, window and a repair path.
- Keep hazards recoverable: every warning names what happened, what it blocks and what to do next.
- Teach that protection has a nightly limit, so fields must be prioritised.
- Provide a frost watch card, a protection dialog, a morning report, a winterisation panel, a burst banner, history and an empty state.
- Bound the protection selection by tonight's arms capacity and show `selected of available`.
- Pick lines by human name, never a line id.
- Preview cost, fields covered, expected loss reduced and capacity left; receipt after.
- Warn on frost forecast, tender crop in a risky stage, winterisation due in 14/7/2 days, burst active and repair window closing.
- Never hide the nightly protection limit or that missed winterisation raises burst risk.
- Recover from no cash, capacity used, overdue winterisation, active burst and a closed repair window, recording skipped actions.

## Current UX support

Legend: yes = the surface does the player-facing job today; partial = something adjacent exists but the job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Frost forecast and risk tonight | partial | partial | no | Tonight's minimum, `freeze risk` badge and forecast minimum (`water-desk.tsx:1159-1174`) from the infrastructure winterisation slice (`observe-views.ts:2951-2972`); no fields-at-risk list |
| Priced protection with a nightly cap | partial | partial | no | `manage_water_ops` action `frost` arms a night (`registry/water-operations.ts:89-...`, `:106-...`); cost 18,000¢ (`water-rights.ts:1320`), cap 4 (`water-operations.ts:76`), eligibility gates tender crop plus forecast (`water-rights.ts:1346-1362`) |
| Capacity meter before spending | no | no | no | The cap is only enforced inside the invocation (`water-operations.ts:388-399`) and echoed in the receipt data (`:427-434`); no surface shows `selected of available` |
| Protection outcome report | partial | partial | no | Night posts a `FROST_PROTECTION_RESULT` notice with the survival factor (`water-operations.ts:467-482`), visible in the notices tab (`journal-panel.tsx:149-160`); no per-field morning report |
| Harvest-early alternative | partial | partial | no | Generic `harvest_field` with its normal maturity gates; no frost-specific `Harvest early` action with a maturity warning on the frost card |
| Winterisation deadline and status | partial | partial | no | Deadline day, overdue count, per-field rows and checklist (`water-desk.tsx:1156-1277`, `observe-views.ts:2951-2972`); deadline is day 280 (`water-rights.ts:951`) |
| Pre-deadline countdown | no | no | no | The alert fires only after the deadline (`observe-alerts.ts:1276-1294`); no 14/7/2-day bands on the card |
| Line-level winterisation | no | partial | no | `winterise_irrigation` is per field (`field-work.ts:489-500`, `registry-work-orders.ts:2277-2340`); the engine tracks a field stamp, not lines (`water-rights.ts:1169-1191`) |
| `Winterise all` with cost | no | no | no | No bulk action; the fee is 6,000¢ per field (`water-rights.ts:962`) and appears only in the tool result |
| Burst visible with window and repair | partial | partial | no | Banner names the record and offers the action (`water-desk.tsx:606-622`); days left only if a field record publishes it (`:1263-1274`, `water-plan.ts:698-754`); 21-day window and 65,000¢ bill are engine constants (`water-rights.ts:965-968`) |
| History | no | no | no | No frost, winterisation or burst history card |
| Empty state | partial | partial | no | "No frost or winterisation rows reported" (`water-desk.tsx:1182-1185`), not "Nothing at risk tonight" |
| Recorded skipped action | no | no | no | Skipping protection or accepting risk is not written anywhere on the desk |

## Gaps

- The frost card is a status block, not a decision: no per-field crop, stage or hardiness, no checkboxes, no expected loss reduction, no capacity meter (`water-desk.tsx:1156-1277`). Hardiness exists in `FROST_CROP_HARDINESS_C` (`water-rights.ts:1193-1212`) but is not projected.
- Arming happens through a raw specialist form (`manage_water_ops` with `action: frost`, `fieldId`, optional `targetDay` / `forecastMinC`) with no list of eligible fields and no price on the button (`registry/water-operations.ts:89-...`).
- The morning outcome is a notice line `Frost protection on F-3: survival 0.70` (`water-operations.ts:480`), not a report comparing protected, untouched and hit fields; `frostGuardSurvivalFactor` is persisted but not projected (`water-operations.ts:38-52`, `observe-views.ts` has no field for it).
- No frost watch in the Weather group; the only entry is the Water & Energy desk, and the freeze badge is a single farm-wide chip (`water-desk.tsx:1163-1165`).
- Winterisation has no countdown bands; the first warning is the post-deadline alert (`observe-alerts.ts:1286-1294`), and the checklist is a heuristic over field record keys rather than named lines (`water-plan.ts:662-754`).
- `Winterise all` does not exist; the 6,000¢ fee and the crew cost are hidden until after the call (`registry-work-orders.ts:2340-2370`).
- The burst banner depends on a record carrying burst text (`water-plan.ts:418-486`); `burstUntilDay` is a field stamp not projected to the desk, and the blocked field is not named.
- No `Harvest early` entry point on the frost card, and no history of last season's frost events, winterisation date or repairs.
- The repair-window countdown is displayed only when a record happens to carry it; the engine's `burstUntilDay` is the authority (`water-rights.ts:1065-1073`).
- The protection cost and expected survival are not shown before confirmation; `frostProtectionOutcome` returns 0.7 or 0.85 survival depending on the forecast (`water-rights.ts:1365-1378`).

## Proposed UX

- **Frost watch card** in the Weather group when a cold night is forecast: `Tonight 1 °C · 5 h below freezing · 2 tender fields at risk`, a short list `Field 2 · corn · flowering · tender · risk high`, and a `Protect…` button. Fields are sorted by risk and then value.
- **Protection dialog**: one checkbox per at-risk field with crop, stage, hardiness word and cost; a capacity meter `2 of 4 arms selected`; a summary `Protect 2 fields · 36,000¢ · expected stand loss cut about 35%`; the confirm button repeats the deal `Protect 2 fields - 36,000¢ - 2 of 4 arms left after`. Fields beyond capacity keep a labelled checkbox with their reason (`no arms left tonight`).
- **Morning frost report** as a journal entry and a card: per field `protected` / `untouched` / `hit`, the stand assessment, the survival factor, and the cash total; it stays until dismissed and reconciles the expected reduction against what happened.
- **Winterisation panel**: a deadline strip `Day 280 · 34 days left` amber at 14, orange at 7, red at 2; per-field rows with status and cost; `Winterise all (4 fields · 24,000¢)` as one explicit confirm; a receipt with date and cost and the deadline badge flipping to `done`.
- **Burst banner**: `Burst on Field 3's line · irrigation blocked · 65,000¢ repair · 17 days left` with `Repair now`, and a closed-window variant `Out until spring` listing the affected fields and `Irrigate elsewhere`.
- **History** block: last season's frost nights, protected fields, winterisation date and burst repairs, one line each.
- Primary flow: cold front appears → Frost watch → `Protect…` → select within capacity → confirm with the deal → morning report → winterisation checklist → burst banner if missed.

## Data and server needs

- Project `atRiskFields` with crop, stage, hardiness, risk band and expected survival from the frost forecast and `FROST_CROP_HARDINESS_C` (`water-rights.ts:1193-1212`).
- Publish pending frost arms and capacity per night from `waterOpsFor(state).frostArms` (`water-operations.ts:150-158`, `:380-400`), plus the 18,000¢ price.
- Project the resolved guard (`frostGuardOrdinal`, `frostGuardSurvivalFactor`) and the notice outcome so the morning report can reconcile per field (`water-operations.ts:495-510`).
- Add `burstUntilDay`, `repairWindowDaysLeft` and the blocked field to the infrastructure desk projection (`observe-views.ts:2951-2972`).
- Emit winterisation countdown deadlines at day 280 − 14 / − 7 / − 2 into named deadlines (`observe-alerts.ts:576-790`).
- Expose a `winterise_all` batch or let the plan tray queue one call per field with a combined total.

## Accessibility

- Keyboard path: Weather or Water & Energy card → frost dialog → field checkboxes → capacity text → Confirm; Escape returns focus to the Frost watch card (`action-dialog.tsx:137`, `:215-228`).
- Risk bands use words and icons as well as colour; temperatures carry `°C` and a `below freezing` label.
- Costs carry units and tabular figures; checkboxes and `Repair now` keep 44 px targets at 360 px.
- Reduced motion: no frost animation; the morning report is a list (`juice.ts:14-21`).
- Tooltips explain `tender crop`, `stand failure` and `winterise`.
- The capacity meter is text (`2 of 4 arms selected`), not a colour-only bar.

## Player mental model and learnability

- **Prerequisites:** a cold night can kill a tender crop, and irrigation lines hold water that freezes.
- **Likely misconception:** paying for frost protection saves the whole stand. Protection only cuts risk, only covers fields within tonight's arms capacity, and the morning report must show protected versus hit.
- **First success:** protect one scripted field on the tutorial frost night and read the morning report showing the stand saved and the cash spent.
- **Teaching order:** tonight's forecast and risk band → protecting within capacity → harvesting early → winterisation by day 280 → the burst repair window.
- **Safe practice:** the scripted first frost night uses one field and a fixed low cost.

## Usability risks

- **Spending on protection without seeing capacity** - prevention: the dialog shows `N of M arms` with cost each; recovery: selection can change before confirm and nothing is charged until confirmed.
- **Treating the risk band as a guarantee** - prevention: bands are labelled with expected loss, not certainty; recovery: the morning report compares protected and hit fields against what was promised.
- **Missing the winterisation deadline** - prevention: countdown bands at 14, 7 and 2 days; recovery: winterise late with the raised burst risk shown, not hidden.
- **Ignoring a burst banner** - prevention: the banner names the field, the block and the days left; recovery: repair from the banner and see flow restored.
- **A checkbox disabled with no visible reason** - prevention: a field outside capacity keeps its label and states why; recovery: the capacity meter and `Protect a higher-value field instead`.
- **The expected loss reduction dressed as a promise** - prevention: the figure is labelled `expected` and the report reconciles it field by field, naming any field where it was not met.

## Emotional experience and pacing

- **Before:** alert tension when a cold front appears.
- **During:** a constrained, deliberate choice - spending cash to protect the most valuable fields with limited arms.
- **After:** relief or honest disappointment at the morning report, and closure when winterisation is done.
- **Peak and ending:** the protection confirm is the peak; the morning report and the winterisation receipt are the endings. Remove any feeling that a burst repair is a random punishment by linking it to the missed deadline.

## Juice and feedback moments

- **Protection confirm** (level 2): the arms sweep over the selected fields and the capacity meter drains; reduced motion: instant protected chips; sound: low pump hum, opt-in.
- **Morning frost report** (level 2): each field ticks protected, untouched or hit with the stand number settling; reduced motion: final list with values; sound: none.
- **Winterisation receipt** (level 1): the deadline badge flips from due to done and the progress bar completes; reduced motion: same; sound: none.
- **Burst repair** (level 2): the banner collapses and the blocked field chip clears; reduced motion: instant; sound: none.

## Open questions

- Does the nightly capacity limit read as a fair constraint or an arbitrary cap in the first frost night?
- Is a burst understood as a consequence of missed winterisation, or does it read as random?
- Which is more legible for a student: the risk band or the expected loss in bushels?

## Acceptance criteria

- [ ] A student can protect a field from frost during the tutorial without reading JSON or a tool name.
- [ ] The forecast, the fields at risk and the cost are shown before confirming.
- [ ] Protection capacity per night is visible and enforced.
- [ ] The morning report says which fields were protected and which were hit.
- [ ] Winterisation has a visible deadline, a checklist and a receipt.
- [ ] A burst pipe blocks irrigation, shows its repair window and can be repaired from the banner.
- [ ] Every hazard result appears in the journal and can be inspected.
- [ ] A skipped action is recorded with the accepted risk.
- [ ] A rejected action changes nothing.
- [ ] No raw tool name, JSON or line id appears on a player surface; winterisation lines are human-named and ids live only in hover titles.
- [ ] The protection dialog is bounded by tonight's capacity and ends on a receipt with the cost each and the capacity left.
- [ ] The expected loss reduction is labelled as expected and the morning report reconciles it field by field; a test names that a hit field is never reported as protected.
- [ ] A disabled field checkbox states its reason in text; a test names the capacity-full case.
- [ ] At 360 px the dialogs have no horizontal overflow, 44 px targets and axe is clean with the frost dialog and burst banner open.

## Core dependencies (out of scope)

- Frost probability, crop hardiness and stand-loss risk are engine calibration (`water-rights.ts:1193-1212`).
- The protection cost and its risk reduction are engine values (`water-rights.ts:1320`, `:1365-1378`); the UI displays them.
- The winterisation deadline day and burst seeding are engine rules (`water-rights.ts:951`, `:1021-1040`, `agronomy-field-weather.ts:253-302`).
- Repair cost and repair window length are engine constants (`water-rights.ts:965-968`).
- Line-level winterisation would need engine state: the current stamp is per field (`water-rights.ts:1169-1191`).
- Insurance and NAV effects of frost losses are engine scoring.
