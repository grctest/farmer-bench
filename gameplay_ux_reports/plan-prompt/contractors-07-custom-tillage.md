# Custom tillage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-07-custom-tillage.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: a tillage hire runs the real till operation, the field card already shows residue, trafficability and the tillage system, and a `set_tillage_system` action exists; but the booking wizard knows none of that - it does not refuse a no-till or too-wet field before money is spent, shows no residue or seedbed expectation, and there is no till report or owned-vs-hired comparison.

## What the prompt asks for

- An unready field is legible: heavy residue, a planting countdown and "Seedbed: not ready".
- A field readiness panel shows residue cover, moisture, trafficability (Good / Marginal / Too wet / Frozen), the no-till chip and a planting-window bar.
- The Contractor Board carries a "Custom tillage" card with promise, price range, next week and capacity pill.
- A three-step wizard (Field -> Week -> Review) picks the field by name, state and plan chip (never an id), defaults to the first trafficable week with crew-days, and prefills acres.
- A no-till field stops the wizard at field selection with "This field is under a no-till plan" and offers "Change plan" or "Pick another field", keeping the form intact and spending nothing.
- Too-wet or frozen ground is refused inline with the next trafficable week and the field kept selected.
- The preview shows quote, total, crew-days, week, weather risk, expected residue/seedbed change and a wet-ground warning.
- The till report shows residue before/after, a compaction-risk note, a seedbed score and "Next: plant within X days".
- A comparison card compares hired crew, owned tractor plus operator, and renting.
- Raising the offer never adds crew-days; spring weeks are visibly expensive.
- Cancelling previews the 25% penalty and -3 standing, then leaves no charge or field effect.
- The expense posts once and reconciles with cash; the journal explains the planting benefit.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Unready-field card with residue, planting countdown, seedbed state | partial | partial | no | Residue is a risk chip with kg/ha (`crop-plan.ts:342-350`) and the field condition card shows soil water and trafficability (`field-stand-card.tsx:341-356`); there is no seedbed state, planting countdown or "Seedbed not ready" line. |
| Readiness panel with trafficability badge and no-till chip | partial | partial | no | Trafficability text exists in field conditions (`field-stand-card.tsx:341-356`) and the tillage system is a chip (`crop-plan.ts:161-164`); there is no Good/Marginal/Too wet/Frozen badge, no planting-window bar and no panel that groups them. |
| Tillage crew card with promise, price, capacity pill | partial | no | no | "Tillage" is one shared service row (`contractor-desk.tsx:45,53`); no promise, price range or per-service capacity pill, and the row's Book binding is textual rather than `hire_contractor service=till`. |
| Field picker by name and state; first trafficable week default | partial | partial | no | The wizard lists fields with crop and acres only (`contractor-booking-wizard.tsx:146-172`) and weeks by capacity and rate (`:219-247`); no trafficability is shown or used to default the week. |
| No-till refusal before cost, with a path forward | no | no | no | The engine refuses with `TILLAGE_SYSTEM_CONFLICT` and `enablingTool: set_tillage_system` (`hire-contractor.ts:302-313`), and the tool exists (`action-catalog.ts:354-358`), but the wizard never checks the plan and the refusal arrives after submit. |
| Too-wet/frozen refusal inline with next trafficable week | no | no | no | The engine refuses with `FIELD_NOT_TRAFFICABLE` and the outlet or `end_day` hint (`hire-contractor.ts:314-328`); the wizard shows no trafficability and the field is not kept selected. |
| Preview of residue/seedbed change and wet-ground warning | no | no | no | The estimate is acres, week, rate, capacity and crew cost (`contractor-plan.ts:54-68`); the wizard notes are generic (`contractor-booking-wizard.tsx:121-144`) and the form has no residue or seedbed field. |
| Till report with residue before/after and seedbed score | no | no | no | The till effect is real (`hire-contractor.ts:1069-1096`), but no report card renders the residue or seedbed delta; the journal shows the generic outcome. |
| Compaction-risk caution as an estimate | partial | partial | no | Compaction is a field chip (`crop-plan.ts:151-160`) and frozen-ground warnings exist in the machine dossier (`machine-dossier.ts:1320-1348`); no report ties a too-wet till to a compaction caution. |
| Owned vs hired vs rented comparison | no | no | no | No comparison card exists; the only contractor comparison is the desk's generic service list (`contractor-desk.tsx:300-351`). |
| Offer cannot add crew-days | partial | partial | no | The standing panel states the allocation rule (`contractor-desk.tsx:514-549`); the wizard has no offer field and the engine ignores over-market offers (`hire-contractor.ts:598-608`). |
| Cancellation with penalty/standing preview and receipt | no | no | no | `cancel_contractor_booking` exists in the engine (`machinery.ts:2006`) but not in the Astro catalog; no preview or receipt surface exists. |

## Gaps

- The no-till path is inverted: the player pays for a booking attempt before learning the field's plan forbids tillage (`hire-contractor.ts:302-313`), and the "Change plan" shortcut is missing even though `set_tillage_system` is in the catalog (`action-catalog.ts:354-358`).
- Trafficability is published on the field card but never consulted by the booking wizard, so the wet-ground mistake is unprevented (`field-stand-card.tsx:341-356` vs `contractor-booking-wizard.tsx:146-247`).
- The service row does not open the tillage service, and no week strip is filtered to trafficable weeks with crew-days.
- No preview names the expected residue drop or seedbed gain, and no report shows what actually changed after the operation.
- The compaction caution exists only as a raw chip, not as a consequence of working wet ground.
- Bookings are locked at `status: 'locked'` (`observe-views.ts:5475`) and there is no way to cancel or retry a failed window from the UI.

## Proposed UX

- **Field card seedbed line:** "Seedbed: not ready · residue 6,200 kg/ha · too wet" with one verb, "Prep seedbed"; it opens the readiness panel.
- **Readiness panel:** residue gauge with a texture legend, moisture, a trafficability badge in words plus a meter, a no-till/conventional chip, a planting-window bar and the next trafficable week. It is read-only; actions sit in the footer.
- **Tillage board card:** tractor glyph, "Custom tillage", "Prepares a seedbed on your field", "$25-$62.50/acre by demand" (base $25, 2.5x ceiling), next week and a capacity pill.
- **Tillage drawer:** base rate, peak week 5 (spring crunch), the 8-week strip with rate, booked share, crew-days and weather, the 9-week trafficable scan, "What this does / does not do" (works the seedbed; does not change a no-till plan, does not fix a wet field), and the standing meter.
- **Wizard:** Field (name, acres, residue, plan chip; a no-till field stops here with the refusal alert and "Change plan" / "Pick another field"; a too-wet field shows the next trafficable week and stays selected), Week (trafficable weeks first, crew-days left), Review (acres x rate = total, crew-days, cash after, 25% penalty, expected residue change as an estimate, wet-ground warning).
- **Confirm receipt:** field, week, acres, crew-days, rate, total, penalty, plus a "Change plan" shortcut when the plan is conventional-to-no-till adjacent; it stays until dismissed.
- **Till report as a second receipt:** residue before -> after, compaction caution (labelled an estimate with no invented number), seedbed score and "Next: plant within X days" with a Plant deep link.
- **Comparison card:** hired crew vs owned tractor + operator vs rent, with cost and timing lines, using published numbers only.
- **Contract card:** field, week, acres, crew-days, locked cost, status and a retry/cancel action.

## Data and server needs

- Surface the engine refusal codes and their `enablingTool` hints (`hire-contractor.ts:302-328`) as structured fields the wizard can read before submit, not only as error strings.
- Project the tillage system (`set_tillage_system`), residue kg/ha, trafficability plus reason, and soil moisture into the field picker rows (`field-stand-card.tsx:341-356`; `crop-plan.ts:161-164,342-350`).
- Add a till-result projection: residue before/after, seedbed score, compaction risk estimate and next plant date from the work-order completion (`hire-contractor.ts:1069-1096`).
- Surface `crewDays`, `lockedCostCents`, `ratePerAcre`, `status` and `cancellationPenaltyCents` from `ContractorBookingView` (`protocol.ts:1520-1545`) and stop hard-coding the status (`observe-views.ts:5475`).
- Expose `cancel_contractor_booking` (`machinery.ts:2006`) with a penalty preview.
- Keep owned-machine, rent and depreciation figures to published desk values rather than inventing a comparison.

## Accessibility

- Trafficability uses words plus a meter; residue uses a percentage and a texture legend, not colour alone.
- The week strip is keyboard-navigable and summarised in text; at 360 px it stacks with no horizontal overflow and 44 px targets.
- Confirmation announces the total and penalty in a live region; the no-till refusal is an alert whose text matches the visible message.
- Money is dollars per acre; acres are integers with units.
- Reduced motion removes the soil-turning animation; the before/after numbers remain.
- Status and progress never rely on green/red alone; every control's accessible name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has a field with heavy residue and knows planting needs a seedbed.
- **Likely misconception:** "hiring tillage is always an improvement." Working wet or frozen ground compacts it, and a no-till field refuses the hire outright.
- **First success:** book one trafficable week, see the till report change residue and seedbed score, then plant within the window.
- **Teaching order:** read field readiness, weigh tilling versus changing the plan, book a trafficable week, then plant.
- **Safe practice:** the readiness panel and comparison card are read-only, so a student can study trafficability and cost before booking.

## Usability risks

- **Paying for tillage on a no-till field** - prevention: the wizard stops at field selection with the plan and two ways forward; recovery: the booking form stays intact with no charge.
- **Working ground that is too wet** - prevention: the trafficability badge shows Too wet or Frozen before booking; recovery: the refusal shows the next trafficable week and keeps the field selected.
- **Treating the expense as a guaranteed yield gain** - prevention: the till report shows residue before/after and a compaction caution; recovery: the journal explains the planting benefit honestly.
- **Expecting a paid booking to have already changed the field** - prevention: the contract sits in the plan queue until the work order completes; recovery: the completion card reports the real change.
- **A greyed "Book this week" with no reason** - prevention: the week row states why ("0 crew-days left" or "too wet to work"); recovery: the scan jumps to the next trafficable week.
- **A compaction caution dressed as a settled yield loss** - prevention: the caution is labelled an estimate with no invented number; recovery: the journal reports the actual residue and seedbed change.

## Emotional experience and pacing

- **Before:** deadline pressure - planting day is coming and the seedbed is not ready.
- **During:** judgment while comparing the crew, an owned tractor and the field plan.
- **After:** readiness when residue drops and "Plant next" appears; caution if the field was worked too wet.
- **Peak and ending:** the till report showing a plantable seedbed is the peak; the first planting after it is the ending. Remove the feeling of blind spending.

## Juice and feedback moments

- **Trafficability badge** (level 1): Good / Marginal / Too wet / Frozen with words and a meter; reduced motion: same; sound: none.
- **No-till refusal** (level 1): the wizard announces the refusal at field selection with both ways forward; reduced motion: same; sound: none.
- **Till complete** (level 3): the field texture changes from stubble to bed and the residue gauge falls; reduced motion: before/after numbers; sound: soil crunch, opt-in.
- **Contract card queued** (level 2): the plan-queue card flips to "Plant next" after completion; reduced motion: instant flip; sound: none.

## Open questions

- Do students understand the compaction caution, or does it need a visible yield-risk number?
- Should the no-till refusal offer a one-click plan change inside the wizard?
- Is the comparison card consulted before booking, or should it be part of the Review step?

## Acceptance criteria

- [ ] A student can go from an unready field to a tilled, plantable field without reading a tool name.
- [ ] A no-till field refuses the hire before any cost is posted, with a path to change the plan.
- [ ] The quote strip, crew-days and total are visible before confirming.
- [ ] The till operation changes residue/seedbed state and the change is reported in the journal.
- [ ] Wet or frozen ground is blocked with a clear next step.
- [ ] Cancelling previews penalty and standing, then leaves no charge or field effect.
- [ ] The expense appears once and reconciles with cash.
- [ ] The Review step shows the deal before Confirm and booking ends in an in-dialog receipt; the till report is a second receipt.
- [ ] The field is chosen by a name-and-state picker, acres are bounded and prefilled, and the week defaults to the first trafficable week with crew-days.
- [ ] Every unavailable week or field says why in visible text, and the next valid option is one action away.
- [ ] At 360 px there is no horizontal overflow, targets meet 44 px, and the wizard is keyboard-complete with Escape and focus return.
- [ ] Axe is clean for serious/critical and a test names the refusal-before-charge and the residue before/after report.

## Core dependencies (out of scope)

- Residue decomposition, compaction, erosion and the real effect of tillage on yield are engine-owned; this prompt asks only that the player sees an honest seedbed report.
- Conservation-plan rules beyond "no-till refuses" would need core policy design.
- Owned-machine depreciation and repair are separate systems; the comparison card must use their published numbers rather than invent them.
