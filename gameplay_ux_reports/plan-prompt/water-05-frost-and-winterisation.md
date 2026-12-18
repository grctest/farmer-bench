# Frost protection, winterisation and burst pipe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-05-frost-and-winterisation.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — leaning toward the hazard's *data*, not its *decision*.** The Water desk has a "Frost watch & winterisation" card with tonight's low, a `freeze risk` badge, a "Winterise by day N" stamp, per-system status and days-left, a winterisation checklist with a progress gauge, a burst repair estimate and a repair-window countdown (`src/_astro/src/components/game/water-desk.tsx:1160-1279`). `winterisation()` and `winterisationChecklist()` project the state honestly (`src/_astro/src/game/water-plan.ts:407-489,648-757`). But there is no frost-decision surface: no at-risk field list with crop/stage/hardiness, no protection dialog with per-field checkboxes and a nightly capacity meter, no morning frost report reconciling protected vs hit, no "Harvest early" action in the flow, and the burst banner shows a cost and countdown but no one-click repair from a named line with the blocked field. The player is warned about the cold; they are not given the choices the prompt asks for.

## What the prompt asks for

- Make frost a forecast-and-decision loop: tonight's low, crops at risk, expected stand loss and priced protection.
- Make winterisation a dated obligation: deadline day 280, status per line, cost, crew and consequence if missed.
- Make a burst pipe a visible emergency with a cost, a window and a repair path.
- Keep every hazard recoverable: each warning names what happened, what it blocks and what to do next.
- Teach that protection has a hard capacity per night, so the player must prioritise fields.
- Guided Farm Frost watch card, Water card countdown, burst banner, journal and inbox.
- Manual `More Tools → Water` tools and field-card `Protect from frost` / `Harvest early`.
- AI cockpit "Cold season" job view showing the forecast, protected/skipped fields and cents spent.
- Protection dialog as a bounded checkbox list capped by nightly arms, with a capacity meter; winterisation lines named by human labels, not ids.
- Deal line on confirm and in-dialog receipts for protection and winterisation.
- Accessibility: keyboard Frost → dialog → checkboxes → confirm, text risk bands, °C with "below freezing", units, reduced motion, tooltips, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = end to end; **partial** = a projection or form exists but the decision-critical piece is missing; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tonight's low + freeze risk band | partial | yes | no | Tonight °C, forecast °C, `freeze risk` badge (`water-desk.tsx:1162-1170`) |
| At-risk fields with crop, stage, hardiness | no | no | no | No tender-crop list in the card (`water-desk.tsx:1184-1213`) |
| Protection dialog with per-field checkboxes + cost | no | no | no | No protection wizard; generic water tools only |
| Nightly capacity meter ("N of M arms") | no | no | no | No capacity projection in `water-plan.ts` |
| Expected stand-loss reduction labelled "expected" | no | no | no | No risk-reduction figure surfaced |
| Morning frost report (protected/untouched/hit) | no | no | no | No report projection or journal receipt |
| Winterisation deadline + days left | partial | yes | no | "Winterise by day N" and due/days-left rows (`water-desk.tsx:1171-1181,1201-1209`) |
| Per-line winterisation checklist, human-named | partial | partial | no | Checklist rows render `row.id` in mono + titled item (`water-desk.tsx:1246-1262`); lines named by id, not "yard hydrant"/"pivot 1" |
| `Winterise all` with cost shown before confirm | no | partial | no | Generic `winterise_irrigation` action; no explicit confirm block |
| Burst banner with blocked field + repair cost + countdown | partial | partial | no | Burst repair estimate + repair-window days (`water-desk.tsx:1215-1219,1265-1276`); burst action button (`:525-527,608-620`) |
| Repair from the banner in one press | partial | partial | no | Burst action opens generic form (`water-desk.tsx:614-620`), not a named-line repair dialog |
| Frost/burst results in journal and inbox | no | partial | no | No dedicated receipt at the desk |
| Empty state "Nothing at risk tonight" | no | no | no | Card shows "No frost or winterisation rows reported" (`water-desk.tsx:1184-1187`) |

## Gaps

- **The forecast never becomes a decision.** The card shows a temperature and a badge (`water-desk.tsx:1162-1170`) but no field list, no hardiness, no "protect or accept risk" control. The player cannot act on the warning in Guided Farm.
- **No capacity constraint is modelled in the UI.** The prompt's "you can protect N of M fields tonight" has no counterpart in `water-plan.ts`; there is no `protectedFields` or `armsUsed` projection, so the central teaching point (prioritise) cannot be shown.
- **Winterisation lines are ids.** The checklist renders `row.id` in mono (`water-desk.tsx:1252`) where the prompt requires "yard hydrant", "pivot 1", "field line 3". The checklist projection (`water-plan.ts:648-757`) reads `item` but the display privileges the id.
- **Burst is a cost line, not an emergency with a repair path from the affected field.** The card shows a repair estimate and window (`water-desk.tsx:1215-1219,1265-1276`) but not the line served, the blocked field, or a "Repair now" dialog that names them. `winterisation()` stores a `burstId` (`water-plan.ts:424-468`) but the card does not pair it with a human field name.
- **No morning report.** `winterisationChecklist` tracks done/not-done (`water-plan.ts:700-757`), not protected/hit with stand assessment, so the prompt's reconciliation of "expected loss" against outcome is impossible.
- **No in-dialog receipt.** Winterisation and protection end in generic action forms, not the shared receipt stage (`game-flows.tsx:216,295`).
- **Raw tool names appear as next steps.** The water service card can print `next step ${row.enablingTool}` (`water-desk.tsx:1618-1620`); the frost card should never do this.
- **No "Harvest early" alternative.** The action catalog has harvest verbs but none is offered from the frost card as the documented alternative to protection.

## Proposed UX

- **Frost watch card** (Guided Farm): tonight's low with a "below freezing" label, hours below freezing, and a list of at-risk fields with crop, stage and `tender`/`hardy` chip. Each row carries a protection checkbox with its cost and an expected stand-loss band labelled `expected`. Keep the existing free-risk badge (`water-desk.tsx:1165-1167`) but give it a cause line.
- **Protection dialog** built on `ChoreWizard` (`game-flows.tsx:216-295`): bounded checkbox list of at-risk fields, cost each, total, expected loss reduction, and a capacity meter showing "you can protect N of M fields tonight" with disabled rows labelled "no arms left tonight" / "no crew on the night shift". Confirm button states the deal: "Protect 2 fields — 36,000¢ — 0 of 2 arms left." End on a receipt stage with fields protected, cost each, capacity left and `Do another`/`Done`.
- **Morning frost report** in the journal/inbox: per field `protected`, `untouched` or `hit`, stand assessment and cash total, with a "why" expander that compares what was promised with what happened — temporal juice (`juice-theory.md` §7). A hit field is never reported as protected.
- **Winterisation panel:** deadline day 280 with a countdown that warns at 14/7/2 days, a progress bar of lines done, per-line rows named by human labels, and one explicit `Winterise all` confirm showing the posted cost against the burst-repair quote it avoids. End on a receipt with date, lines and cost.
- **Burst banner:** line, field served, "irrigation blocked", repair cost and "17 days left", with `Repair now` opening a named-line repair dialog that restores flow and leaves a receipt. Reuse `SaleGateBanner`'s pattern of block + remedy button (`sale-gate-banner.tsx:70-132`) for the block language.
- **Empty state:** "Nothing at risk tonight. The next cold front is in the forecast." Replace the current generic "No frost or winterisation rows reported" (`water-desk.tsx:1184-1187`).
- **Per mode:** Guided Farm gets the scripted first frost night (one field, fixed low cost); Manual keeps the water tools and a full winterisation checklist; the AI cockpit shows the forecast it saw, fields protected or skipped, cents spent and a plain reason, with tool labels from `humanizeTool` (`decision-trace-panel.tsx:48-50`), no celebration.

## Data and server needs

- Publish `atRiskFields[]` on the weather/water slice with `crop`, `stage`, `hardiness`, `expectedStandLossPct` and `protectionCostCents`, plus `armsCapacity` and `armsUsed` so the dialog can cap and explain selection.
- Publish a per-line winterisation list with human labels (`yard hydrant`, `pivot 1`, `field line 3`), cost, status and deadline; keep ids only in hover text/titles.
- Publish `burstLineLabel`, `blockedFieldLabel`, `repairCostCents` and `repairWindowDaysLeft` together; pair `burstId` (`water-plan.ts:468`) with a human field name server-side.
- Publish a morning report with per-field outcome and stand assessment; never let the client infer "protected" from a cost line.
- Return receipts from protection, winterisation and repair (fields/lines, cost, day, resulting state) into the inbox/journal. Privacy: none — this is farm operations; keep AI model reasoning out of the player report.

## Accessibility

- Keyboard path: Weather card → frost dialog → each field checkbox → capacity meter text → Confirm; Escape closes the dialog and returns focus to the Frost watch card (`action-dialog.tsx:166,264`).
- Risk bands use words and icons as well as colour; temperatures are `°C` with a "below freezing" label; all costs carry units and tabular figures (`format.ts`).
- Reduced motion: no frost animation; the morning report appears as a list (`global.css:216-218,263-264`). Tooltips explain "tender crop", "stand failure" and "winterise" (reuse `glossary.ts`).
- At 360 px the protection dialog and winterisation panel stack into one column with no horizontal overflow; checkboxes and `Repair now` keep 44 px targets; axe-clean with the frost dialog and burst banner open; a disabled checkbox states its reason in text.

## Player mental model and learnability

- **Prerequisites:** the student understands a cold night can kill a tender crop and that irrigation lines hold water that freezes.
- **Likely misconception:** paying for protection saves the whole stand. Protection only cuts risk, only covers fields within tonight's arms capacity, and the morning report must show protected versus hit.
- **First success:** protect one scripted field on the tutorial frost night and read the morning report showing the stand saved and cash spent.
- **Teaching order:** forecast and risk band → protecting within capacity → harvest early as alternative → winterisation by day 280 → the burst repair window.
- **Safe practice:** the first frost night uses one field and a fixed low cost, so an early mistake costs little; the capacity meter teaches prioritisation before real stakes.

## Usability risks

- **Spending on protection without seeing capacity** - prevention: capacity meter with cost each; recovery: change selection before confirm, nothing charged until confirmed.
- **Treating the risk band as a guarantee** - prevention: bands labelled with expected loss, not certainty; recovery: morning report compares protected and hit against what was promised.
- **Missing the winterisation deadline** - prevention: countdown warnings at 14/7/2 days; recovery: winterise late with the raised burst risk shown, not hidden.
- **Ignoring a burst banner** - prevention: banner names the line, blocked field and days left; recovery: repair from the banner and see flow restored.
- **A field checkbox disabled with no visible reason** - prevention: a field outside capacity or without arms keeps its labelled checkbox and says why ("no arms left tonight", "no crew on the night shift"); recovery: `Protect a higher-value field instead` hint.
- **Expected loss dressed as a promise** - prevention: label "expected" and reconcile field by field in the report; recovery: name any field where the promise was not met.
- **Repair button disabled by lack of crew** - prevention: state the reason and hours on the button face, with `Schedule a crew` beside it; recovery: the fix opens the crew panel with focus returned.

## Emotional experience and pacing

- **Before:** alert tension when a cold front appears in the forecast.
- **During:** a constrained, deliberate choice — spending cash to protect the most valuable fields with limited arms.
- **After:** relief or honest disappointment on the morning report, and closure when winterisation is done.
- **Peak and ending:** the protection confirm is the peak; the morning report and winterisation receipt are the endings. Remove any feeling that a burst repair is a random punishment.

## Juice and feedback moments

- **Protection confirm** (level 2): arms sweep over selected fields, capacity meter drains; reduced motion: instant field chips with protected state; sound: low pump hum, opt-in.
- **Morning frost report** (level 2): each field ticks protected/untouched/hit with the stand number settling; reduced motion: final list with values; sound: none.
- **Winterisation receipt** (level 1): deadline badge flips due → done, progress completes; reduced motion: same; sound: none.
- **Burst repair** (level 2): banner collapses and blocked field chip clears; reduced motion: instant state change; sound: none. Keep tone sober — no celebration of a hazard clearing.

## Open questions

- Does the nightly capacity limit read as a fair constraint or an arbitrary cap on the first frost night?
- Is a burst pipe understood as a consequence of missed winterisation, or does it read as random?
- Which is more legible to a student: the risk band or expected loss in bushels?
- Should the tutorial show a hit field at all, or only successes, to teach that protection has limits?

## Acceptance criteria

- [ ] A student can protect a field from frost during the tutorial without reading JSON or a tool name.
- [ ] The forecast, fields at risk and cost are shown before confirming.
- [ ] Protection capacity per night is visible and enforced.
- [ ] The morning report says which fields were protected and which were hit.
- [ ] Winterisation has a visible deadline, human-named checklist and a receipt.
- [ ] A burst pipe blocks irrigation, shows its repair window and can be repaired from the banner.
- [ ] Every hazard result appears in the journal and can be inspected.
- [ ] A skipped action is recorded with the accepted risk; a rejected action changes nothing.
- [ ] No raw tool name, JSON, line id or rejection code appears on a player surface.
- [ ] The protection dialog is bounded by capacity and ends on a receipt with cost each and capacity left.
- [ ] Expected loss reduction is labelled "expected" and reconciled field by field; a hit field is never reported as protected.
- [ ] A disabled field checkbox states its reason in text; a test names the capacity-full case.
- [ ] At 360 px the dialogs have no horizontal overflow, 44 px targets and axe-clean.

## Core dependencies (out of scope)

- Frost probability, crop hardiness and stand-loss risk are engine calibration (`src/farmbench/engine/...`); the UI displays the published risk and expected loss.
- Protection cost, risk reduction, winterisation deadline day, burst seeding, repair cost and repair window length are engine rules/constants; the UI quotes them.
- Insurance and NAV effects of frost losses are engine scoring.
- An at-risk-field projection with capacity and a morning outcome report must be published by the server before the UI can promise the protection dialog and reconciliation described here; this report does not design that engine change.
