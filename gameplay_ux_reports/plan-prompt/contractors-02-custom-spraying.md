# Custom spraying - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-02-custom-spraying.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: a spray crew can be booked through the contractor wizard and `spray_field` exists as a separate action, but nothing links the two steps, and the label, weather and pollinator gates appear only after the player submits a dry run.

## What the prompt asks for

- Make the enabling-tool relationship unmistakable: hiring a spray crew secures capacity; it does not spray the field. The player books a window and then runs the application.
- Let the player discover the service, read the eight-week quotes (900¢/acre base, peak week 16, capped at 2,250¢/acre), scan nine weeks ahead and book a field in phase M/A/E.
- Keep the real application gates in front of the player: product label, PHI/REI, applicator certification, calibration, wind, humidity/leaf wetness and pollinator hazard.
- Show capacity, reputation (0.8-1.2×), locked cost and the 25% cancellation penalty honestly.
- Never let a paid booking become a dead end: after booking, the "Apply spray" task is always visible with its window.
- Guided Farm: a "Pest pressure in Field 2" card whose flow is Scout → Book crew window → Apply spray; a two-step checklist; a warning if the player sprays without a booked crew.
- Manual: contractor market, hire contractor, spray field, the spray planner with product, weather and label panels, My Bookings, Reputation.
- AI cockpit: the model's booking call, the enabling spray call, any label or weather refusal, and the final crop outcome.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not taught or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two-step relationship (book, then apply) | no | no | no | Spraying is one service in a generic wizard (`contractor-booking-wizard.tsx:16-21`) and `spray_field` is a separate action (`field-work.ts:369-465`); no card joins them |
| Eight-week spray quotes with peak week | partial | partial | no | The spray quote is in the contractor table (`contractor-desk.tsx:387-471`, `observe-views.ts:4978-4988`) but week 16 is not marked and the base rate/ceiling are not shown (`contractor-capacity.ts:60-86`) |
| Capacity scan before booking | partial | partial | no | The wizard week list shows remaining % and available crew-days (`contractor-booking-wizard.tsx:197-236`); no pool/booked split |
| Gate checklist before submission | partial | partial | no | Gates are enforced by `spray_field` (`field-work.ts:369-465`) and only appear as dry-run results after Review (`action-dialog.tsx:240-360`, `manager.ts:697-742`); no pre-submit checklist |
| Pollinator/hive proximity card | partial | no | no | The pest triage wizard notes bloom and hives (`pest-triage-wizard.tsx:188-207`); apiary drift geometry exists (`observe-views.ts:3712-3737`) but is not in the spray planner |
| Blocked application names gate and next action | partial | partial | no | `OutcomeBanner` explains the code and shows an enabling tool when present (`outcome-banner.tsx:193-237`); `language.ts:3-38` has no spray-specific wording |
| Booking consumed and cost posted once | partial | partial | no | Engine settles the booking (`coop-system.ts:840-861`); the UI has no receipt and does not show `enablingApplied` from the booking projection (`observation.ts:517-534`) |
| Double-booking prevented in the UI | no | no | no | The engine refuses `WINDOW_OVERLAP` (`hire-contractor.ts:430-461`) but the wizard never checks existing bookings |
| Cancellation penalty preview | partial | partial | no | The wizard previews 25% (`contractor-booking-wizard.tsx:119-122`); cancelling is a specialist form (`machinery.ts:1994-2040`) |
| Standing (+2/-3) and multiplier explained | partial | partial | no | Band/score in the wizard (`contractor-booking-wizard.tsx:124-131`); the factor is engine-only (`contractor-capacity.ts:499-517`) |
| AI gate results and crop outcome | no | no | partial | Log stream only (`AIScreen.tsx:170-208`) |

## Gaps

- No two-step task: after booking a spray window the player receives no persistent "Apply spray" task, and the booking list's `nextAction` (`observe-views.ts:4978-4988`) is not rendered by the contractor desk.
- The spray planner is a generic schema form. Product, rate and machine inputs are shown, but the gate state (label, PHI/REI, certification, calibration, wind, leaf wetness, pollinator) is computed inside `spray_field` and surfaced only as a refusal or dry-run result (`field-work.ts:369-465`).
- Applicator certification and the `spray_hand` specialty are requirements in the tool copy (`field-work.ts:373-374`) but the form shows no certification line; the worker certification ledger exists in `crew-plan.ts:628-644`.
- Hive proximity and bloom are not shown with the spray decision; the apiary drift readout (`observe-views.ts:3712-3737`) is only in the apiary desk, and the pest triage note is in another wizard (`pest-triage-wizard.tsx:188-207`).
- The booking projection drops `enablingApplied` from the visible record (`observation.ts:517-534` keeps it, but `contractor-desk.tsx:160-212` filters it out of the hints), so the player cannot see whether the spray consumed the booking.
- No double-booking check in the wizard; the overlap is refused only after submission.
- No application receipt listing the gates that passed, the booking consumed, the pest/disease change, the residue note, the ledger line and the standing effect.
- External-labour disallowed shows "Not available in this phase" rather than the labour rule, because `hire_contractor` has no `prerequisite` text (`action-catalog.ts:1225-1244`, `tools.ts:28-48`).

## Proposed UX

- **Two-step task card** on the Guided Farm and at the top of the Contractor desk: Step 1 "Book crew window" with a check when done; Step 2 "Apply spray" disabled until Step 1 completes, with the reason shown as text. The card stays pinned until the spray is applied or the booking is cancelled.
- **Booking dialog** for spraying: field with crop and pest pressure, acres, computed crew-days, quote, minimum offer, total, 25% penalty, and the sentence "This books a crew. You will still need to apply the spray."
- **Spray planner** after booking: product picker with a label summary, rate calculator, PHI/REI countdown, weather panel (wind, humidity, leaf wetness, rain forecast), pollinator card with hive proximity and bloom state, applicator certification line, calibration status, and a final review.
- **Gate checklist** before submit: each row is icon + label + reason + next action, in green/amber/red states, and the submit button explains why it is blocked. A "strict label mode" toggle is explained in place.
- **Blocked application panel**: the exact failing gate, why, and the next valid action (wait for wind, choose another product, log certification, book another week).
- **Application receipt**: gates passed, booking consumed, pest/disease change, residue note, ledger line, standing effect.
- Primary flow: pest pressure card → scout → book window → apply spray → receipt.

## Data and server needs

- A spray-gate projection (or a preview endpoint returning per-gate state) with `gate`, `state: 'pass' | 'warn' | 'block'`, `reason` and `nextAction`, instead of one opaque code.
- `ContractorBookingView.enablingApplied` rendered, plus `standStage`, `enablingTool` and `nextEnablingTool` (`protocol.ts:893-911`).
- Apiary hive proximity and bloom state from the apiary observation (`observe-views.ts:3712-3737`) in the spray planner.
- Applicator certification from the worker records (`crew-plan.ts:628-644`).
- Product label summary: max rate, PHI, REI, pollinator hazard, from the crop-protection label data already read by `spray_field` (`field-work.ts:422-438`).
- Typed refusal details: `gate`, `requiredRange`, `currentValue`, `earliestDate`, `enablingTool`.
- Redaction: label and weather values are public; no engine internals beyond the published gate reason.

## Accessibility

- The two-step card uses text states ("Done", "Next", "Blocked: no booking") rather than colour alone.
- Gate states are icon + label + reason, and the checklist is a real list with headings.
- Weather values carry units and acceptable ranges (m/s, %, mm).
- The planner is keyboard operable with focus management across panels; the review step announces the result in a polite live region.
- Charts have data tables; `prefers-reduced-motion` removes transitions (`juice.ts:8-22`).

## Player mental model and learnability

- **Prerequisites:** the student has scouted a pest or disease and knows a spray needs a product and a window.
- **Likely misconception:** "booking the spray crew sprays the field." The two-step card says it plainly: hiring secures capacity, then the player runs the application.
- **First success:** book a crew window, then complete "Apply spray" with all gates green and see the pest/disease state move.
- **Teaching order:** why a spray is needed → booking capacity → reading label and weather gates → submitting the application.
- **Safe practice:** the gate checklist shows green/amber/red before submission, so a student can fix a red gate without spending anything.

## Usability risks

- **Stopping after booking** - prevention: the "Apply spray" task persists with field and window after the booking; recovery: the card links straight to the planner and the booking stays until used.
- **Submitting with a PHI/REI violation** - prevention: the gate panel shows the product interval and the earliest date; recovery: the planner names the failing gate and keeps the booking for another product or date.
- **Spraying a blooming field near hives** - prevention: the pollinator card shows hive proximity before submit; recovery: the warning offers a low-drift window or another product.
- **Double-booking the same field** - prevention: the wizard shows the existing booking instead of a second form; recovery: the player is sent to the existing window.
- **Trust risk: reading the booking receipt as a spray receipt** - prevention: the receipt is titled "Crew booked - no spray applied yet" and the application receipt is a separate event; recovery: the booking chip shows `applied` only after the work order completes.

## Emotional experience and pacing

- **Before:** responsibility - a pest is spreading and a spray is a real decision.
- **During:** careful checklist work in the planner, where each gate is a reason, not a colour.
- **After:** competence when the application receipt shows the gates that passed and the treatment result.
- **Peak and ending:** the moment all gates turn green before submission is the peak; the application receipt is the ending. Remove any feeling that a booking alone solved the problem.

## Juice and feedback moments

- **Two-step progress** (level 1): step 1 checks off and step 2 enables with its reason; reduced motion: same text states; sound: none.
- **Gate checklist** (level 1): each gate flips with an icon, label and reason; reduced motion: same; sound: none.
- **Application receipt** (Guided Farm 2 / Manual 1 / AI cockpit 0): the receipt lists passed gates, the booking is consumed and the cost posts once; reduced motion: final receipt with a highlight; sound: soft spray hiss, opt-in.
- **Pollinator hazard** (level 1): the hive marker pulses once in amber with the hazard text before submit; reduced motion: static amber card; sound: none.

## Open questions

- Do students book a crew and then wander off, or is the persistent task enough?
- Is the gate checklist (up to eight gates) too heavy before the first spray, and should it collapse to the three blocking gates?
- Should a missed window refund part of the booking, and does the copy make the current rule clear?

## Acceptance criteria

- [ ] A student understands that hiring a crew does not spray the field.
- [ ] The "Apply spray" task is always visible and linked after a booking.
- [ ] The label, PHI/REI, weather and pollinator gates are explained before submission.
- [ ] The cost is posted once and the settlement shows the application, not just the booking.
- [ ] The quote, total and cancellation penalty are previewed.
- [ ] Every block names the exact gate and a next action.
- [ ] Standing changes are shown and the capacity multiplier is explained.

## Core dependencies (out of scope)

- Crew pools, quote curves, reputation and settlement are core-owned (`contractor-capacity.ts`, `coop-system.ts`); the UI reads the published market.
- Label, residue, weather and pollinator rules are engine-owned (`crop-operations.ts`, `work-order-label-checks.ts`); the UI presents their decisions and never bypasses them.
- Effective applicator certification rules are engine-owned; the UI can show the requirement and the worker's record but cannot waive it.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - No two-step task: after booking a spray window the player receives no persistent "Apply spray" task, and the booking list's `nextAction` (`observe-views.ts:4978-4988`) is not rendered by the contractor desk. - still open
  - The spray planner is a generic schema form. Product, rate and machine inputs are shown, but the gate state (label, PHI/REI, certification, calibration, wind, leaf wetness, pollinator) is computed inside `spray_field` and surfaced only as a refusal or dry-run result (`field-work.ts:369-465`). - still open
  - Applicator certification and the `spray_hand` specialty are requirements in the tool copy (`field-work.ts:373-374`) but the form shows no certification line; the worker certification ledger exists in `crew-plan.ts:628-644`. - still open
  - Hive proximity and bloom are not shown with the spray decision; the apiary drift readout (`observe-views.ts:3712-3737`) is only in the apiary desk, and the pest triage note is in another wizard (`pest-triage-wizard.tsx:188-207`). - still open
  - The booking projection drops `enablingApplied` from the visible record (`observation.ts:517-534` keeps it, but `contractor-desk.tsx:160-212` filters it out of the hints), so the player cannot see whether the spray consumed the booking. - still open
  - No double-booking check in the wizard; the overlap is refused only after submission. - still open
  - No application receipt listing the gates that passed, the booking consumed, the pest/disease change, the residue note, the ledger line and the standing effect. - still open
  - External-labour disallowed shows "Not available in this phase" rather than the labour rule, because `hire_contractor` has no `prerequisite` text (`action-catalog.ts:1225-1244`, `tools.ts:28-48`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
