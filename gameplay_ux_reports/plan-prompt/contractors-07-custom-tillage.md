# Custom tillage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-07-custom-tillage.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: tillage is the best-served contractor service - it has a quote strip, a wizard entry, a real till effect and engine-side no-till and trafficability refusals - but the refusals arrive only after submit, there is no field readiness panel, no hired-versus-owned comparison and no till report showing what the pass changed.

## What the prompt asks for

- An unready field raises a "Seedbed not ready" field-card state with residue and moisture badges and a no-till/conventional plan chip.
- The Contractor Board carries a tillage crew card with a promise, price range, next week and capacity.
- A booking wizard stops at field selection for a no-till field with "This field is under a no-till plan" and offers "Change plan" or "Pick another field".
- The preview shows rate, total, crew-days, week, weather risk, expected residue/seedbed change, a wet-ground warning and the cancellation penalty.
- Working wet or frozen ground is warned about before money is spent, and the report later names compaction risk honestly.
- After completion, residue and seedbed values change, the expense posts, and the journal explains the planting benefit.
- The plan-queue card becomes "Plant next" and the player can plant within the window.
- A comparison card weighs hired crew, an owned tractor plus operator, and renting.
- Raising the offer never adds crew-days; spring quotes are visibly expensive.
- Failed attempts stay readable with a specific status and a retry path.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tillage crew on the board | partial | partial | partial | The service row exists (`contractor-desk.tsx:45`) but the shared hire action is claimed by the first matching row (`contractor-desk.tsx:246-259`); the wizard does include tillage (`contractor-booking-wizard.tsx:19`). |
| 8-week tillage quote strip | yes | partial | no | Tillage is one of the four projected quotes (`observation.ts:572-575`, `protocol.ts:914-919`) and the desk table shows rate, capacity and crew-days with the cheapest week highlighted (`contractor-desk.tsx:387-471`; `crew-plan.ts:79-115`). |
| Cheapest week / peak scarcity | partial | partial | no | Cheapest week is badged (`crew-plan.ts:97-104`); the spring peak (`PEAK_WEEK.till = 5`, `contractor-capacity.ts:80`) is not explained. |
| Wizard Field -> Week -> Review | yes | partial | no | Tillage is selectable with a three-step flow (`contractor-booking-wizard.tsx:19`, `89-104`); the review ticket is cost plus capacity only (`contractor-plan.ts:48-69`). |
| No-till refusal before spend | partial | partial | partial | The engine refuses `till` on a no-till field with `TILLAGE_SYSTEM_CONFLICT` and `enablingTool: set_tillage_system` (`hire-contractor.ts:298-309`), but the wizard never checks the plan at field selection. |
| Change field plan | partial | partial | partial | `set_tillage_system` is a field action (`field-work.ts:1692-1704`; `action-catalog.ts:190-197`) reachable from the field desk, not from the wizard. |
| Wet/frozen ground warning | partial | partial | partial | `FIELD_NOT_TRAFFICABLE` returns a reason and next tool (`hire-contractor.ts:310-324`); the field desk shows a trafficability hint (`field-desk.tsx:172-182`) but the wizard does not. |
| Field readiness panel | no | no | no | No residue gauge, trafficability badge or planting-window bar exists; `field-desk.tsx:80-96` groups only moisture, nutrients and pests. |
| Comparison card (crew vs owned vs rent) | no | no | no | No component compares the three; the contractor desk has only the quote table (`contractor-desk.tsx:387-471`). |
| Till report (residue before/after) | no | no | partial | The tool returns `effect: tilled` (`hire-contractor.ts:1060-1086`, `1178`) but no residue delta; the journal keeps only code and message (`GameScreen.tsx:484-496`). |
| Plan card becomes "Plant next" | partial | partial | partial | The plan tray lists generic entries (`plan-tray.tsx:35-118`); no status transitions or next-action chips exist. |
| Cancellation preview | partial | partial | no | Penalty is projected (`protocol.ts:908`) but unrendered; cancel is the raw tool (`machinery.ts:1992-2055`). |
| Offer cannot add crew-days | partial | partial | no | The engine ignores an over-market offer and charges the quote (`hire-contractor.ts:594-604`), but the form says nothing and shows no minimum offer. |

Legend: yes = a dedicated, reachable surface; partial = only through a generic form, raw tool result or text line; no = absent.

## Gaps

- `contractor-booking-wizard.tsx:136-163`: field selection lists fields with crop and acres only - no tillage plan, residue, trafficability or frozen state - so the no-till stop happens after submit, not at selection.
- `contractor-booking-wizard.tsx:106-134`: the review omits residue/seedbed change, weather risk, wet-ground warning and penalty; the estimate is acres x rate (`contractor-plan.ts:48-69`).
- `contractor-desk.tsx:387-471`: the quote table lists every service in one long scroll; tillage has no drawer with its own price range, pool note or peak-week explanation.
- `field-desk.tsx:160-229`: `agronomyHints` reads moisture and trafficability but not residue cover, tillage system or planting window.
- `GameScreen.tsx:484-496`: after a till pass the journal cannot say what changed - residue, compaction risk or seedbed score.
- `plan-tray.tsx`: a till contract and its follow-up planting are two unrelated entries; nothing marks "Plant next".
- `suggestions.ts:97-341`: no suggestion pairs a dry field with an opening planting window or a filling spring crew week.
- `glossary.ts:21-24`: `Seedbed` is defined, but residue cover, no-till and compaction are not.

## Proposed UX

- **Field readiness panel.** On the field card: residue gauge (percent plus texture legend), moisture in mm, a trafficability badge with words (Good / Marginal / Too wet / Frozen), a no-till chip with a "Change plan" button, and a planting-window bar. All read-only until the player acts.
- **Tillage board card.** "Custom tillage - prepares a seedbed on your field", $25-$62.50/acre, next week, crew-day pill. The drawer adds base rate, spring peak note, pool size and the 8-week strip with a dry-window glyph.
- **Wizard.** Step 1 field list annotated with residue, plan and trafficability; a no-till field stops the step with "This field is under a no-till plan" and two buttons, "Change plan" (opens `set_tillage_system` prefilled) and "Pick another field". Step 2 weeks show rate, crew-days and weather. Step 3 review shows acres, crew-days, total, expected residue/seedbed change, a wet-ground warning and the penalty.
- **Comparison card.** Three columns - hired crew, owned tractor + operator, rent - with cost, timing and availability lines drawn from published numbers. It sits in the drawer, not in the wizard, so the decision surface stays calm.
- **Till report.** After completion: residue before -> after, compaction risk note if the ground was marginal, seedbed score, and "Next: plant within X days" with a Plant button.
- **Contract card.** "Tillage booked Week 21 - 3 crew-days - $X. Field unchanged until the pass. Next: plant." with status chips and a cancel action that previews the penalty.

## Data and server needs

- The field observation already carries residue, trafficability and tillage system fields consumed by `field-desk.tsx:160-229`; the UI needs a typed readiness slice rather than raw key matching.
- `hire_contractor` should return residue before/after and seedbed change from `applyFieldOperationCompletion` (`hire-contractor.ts:1060-1086`) so the report has settled values.
- Add `tillageSystem`, `noTill`, and `plantingWindow` to the field projection used by the wizard; the engine already refuses on them (`hire-contractor.ts:298-324`).
- The comparison card must use published depreciation, repair and rental numbers rather than UI-invented ones.
- Quote and expected change are estimates; the locked cost and the completed pass are settled.

## Accessibility

- Trafficability is words plus a meter; residue is a percentage with a texture legend, never colour alone.
- The week strip is a keyboard table with per-week text summaries.
- Confirmation announces total and penalty; the no-till refusal is announced immediately, not only coloured.
- Money is dollars per acre with cents; acres are integers; moisture is mm.
- Reduced motion removes any soil-turning animation; the before/after numbers remain.
- Status chips pair an icon with a word.

## Player mental model and learnability

- **Prerequisites:** the student has a field with heavy residue and knows planting needs a seedbed; `Seedbed` and `Trafficable` are in the glossary (`glossary.ts:21-24`, `72-78`).
- **Likely misconception:** "hiring tillage is always an improvement." Working wet or frozen ground compacts it, and a no-till field refuses the hire outright.
- **First success:** book one trafficable week, see the till report change residue and seedbed score, then plant inside the window.
- **Teaching order:** read field readiness, weigh till versus changing the plan, book a trafficable week, then plant.
- **Safe practice:** the readiness panel and comparison card are read-only, so a student can study trafficability and cost before booking.

## Usability risks

- **Paying for tillage on a no-till field** - prevention: the wizard stops at field selection with the plan name and both ways forward; recovery: the form stays intact with no charge.
- **Working ground that is too wet** - prevention: the trafficability badge shows Too wet or Frozen before booking; recovery: the refusal shows the next trafficable week and keeps the field selected.
- **Treating the expense as a guaranteed yield gain** - prevention: the till report shows residue before/after and a compaction caution; recovery: the journal explains the planting benefit honestly.
- **Expecting a paid booking to have already changed the field** - prevention: the contract card says the field is unchanged until the pass; recovery: the completion report shows the real change.
- **Trust risk: reading the estimate as the settled cost** - prevention: the ticket labels rate and total as estimates; recovery: the locked cost appears on the contract card after booking.

## Emotional experience and pacing

- **Before:** deadline pressure - planting day is coming and the seedbed is not ready.
- **During:** judgment while comparing the crew, an owned tractor and the field plan, with residue and trafficability in view.
- **After:** readiness when residue drops and "Plant next" appears; caution if the field was worked too wet.
- **Peak and ending:** the till report showing a plantable seedbed is the peak; the first planting after it is the ending. Remove the feeling of blind spending.

## Juice and feedback moments

- **Trafficability badge** (Guided Farm 1 / Manual 1 / AI 0): Good / Marginal / Too wet / Frozen with words and a meter; reduced motion: same; sound: none.
- **No-till refusal** (Guided Farm 1 / Manual 1 / AI 0): the wizard announces the refusal with both ways forward; reduced motion: same; sound: none.
- **Till complete** (Guided Farm 3 at the first successful seedbed / Manual 1 / AI 0): the field texture changes from stubble to bed and the residue gauge falls; reduced motion: before/after numbers; sound: soil crunch, opt-in.
- **Contract card queued** (Guided Farm 2 / Manual 1 / AI 0): the card flips to "Plant next" after completion; reduced motion: instant flip; sound: none.

## Open questions

- Do students understand the compaction caution, or does it need a visible yield-risk number?
- Should the no-till refusal offer one-click plan change inside the wizard?
- Is the comparison card consulted before booking, or should it be part of the review step?

## Acceptance criteria

- [ ] A student can go from an unready field to a tilled, plantable field without reading a tool name.
- [ ] A no-till field refuses the hire before any cost is posted, with a path to change the plan.
- [ ] The quote strip, crew-days and total are visible before confirming.
- [ ] The till operation changes residue/seedbed state and the change is reported in the journal.
- [ ] Wet or frozen ground is blocked with a clear next step.
- [ ] Cancelling previews penalty and standing, then leaves no charge or field effect.
- [ ] The expense appears once and reconciles with cash.
- [ ] The review names the expected residue/seedbed change and the wet-ground risk before the player commits.

## Core dependencies (out of scope)

- Residue decomposition, compaction, erosion and the real effect of tillage on yield are engine-owned; this prompt asks only that the player sees an honest seedbed report.
- Conservation-plan rules beyond "no-till refuses" would need core policy design.
- Owned-machine depreciation and repair are separate systems; the comparison card must use their published numbers rather than invent them.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - consult reply card
- **Still open** (this report's own Gaps):
  - `contractor-booking-wizard.tsx:136-163`: field selection lists fields with crop and acres only - no tillage plan, residue, trafficability or frozen state - so the no-till stop happens after submit, not at selection. - still open
  - `contractor-booking-wizard.tsx:106-134`: the review omits residue/seedbed change, weather risk, wet-ground warning and penalty; the estimate is acres x rate (`contractor-plan.ts:48-69`). - still open
  - `contractor-desk.tsx:387-471`: the quote table lists every service in one long scroll; tillage has no drawer with its own price range, pool note or peak-week explanation. - still open
  - `field-desk.tsx:160-229`: `agronomyHints` reads moisture and trafficability but not residue cover, tillage system or planting window. - still open
  - `GameScreen.tsx:484-496`: after a till pass the journal cannot say what changed - residue, compaction risk or seedbed score. - still open
  - `plan-tray.tsx`: a till contract and its follow-up planting are two unrelated entries; nothing marks "Plant next". - still open
  - `suggestions.ts:97-341`: no suggestion pairs a dry field with an opening planting window or a filling spring crew week. - still open
  - `glossary.ts:21-24`: `Seedbed` is defined, but residue cover, no-till and compaction are not. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
