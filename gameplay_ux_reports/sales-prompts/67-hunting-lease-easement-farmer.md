# Hunting leases and conservation easements - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/67-hunting-lease-easement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine already publishes two per-acre bands with different duties and payment days, enrolls acres that leave the crop planner, posts annual payments to named accounts and claws back 20% on early exit; but the dashboard shows easements only as a records table, offers no side-by-side band comparison against crop income, no map commitment overlay, no duty calendar and no termination preview, so the trade-off and the obligations stay invisible.

## What the prompt asks for

- Land-enterprise offers that are clear: two published bands (hunting lease and easement), the per-acre rate, the term and the duties.
- A visible acre trade-off: committed acres disappear from the crop planner and the farm map shows why.
- Manageable duties: day-90 and day-120 obligations in the calendar and as work orders.
- Honest early exit: the clawback is shown before the player confirms.
- Clean money: payments in the right ledger accounts, with no double payment.
- Guided Farm: a Land Enterprises card, a Field detail `Enroll` action and duty reminders in the inbox.
- Manual: Land > Land enterprises (enroll, terminate, status) with a field entity picker.
- AI cockpit: the enrolled field, duty completion and any missed-duty alert.
- An offer comparison, a field commitment overlay, an enterprise detail, a duty calendar and a ledger view.
- Warnings for `best corn ground`, an imminent duty and `terminating early claws back 20%`.
- Failure states for an already-committed field, a missed duty and a termination confirmation with the exact amount.
- Duties as crew work orders, a reminder automation that never performs the duty, and a model-vs-best comparison.
- Keyboard path, hatch-plus-label map overlay, written dates, payment tables with headers and sums, and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two band offers with rate, term, duties | no | partial | no | Bands `land-enterprises.ts:62-82,85-110`; tool description `registry/land-enterprises.ts:18-70`; no offer sheet |
| Enroll a field | partial | partial | no | Action `action-catalog.ts:901-905`; generic form `action-dialog.tsx:447-550`; field picker from records `entity-options.ts` |
| Committed acres leave the crop planner | partial | partial | no | Engine marks `field.enrolledAcres` `land-enterprises.ts:318-334`; no UI reads it |
| Map shows why a field is committed | no | no | no | No enrolled-acres field in the farm board or field card |
| Payment schedule visible | no | no | no | `paymentDueDay 30/60` `land-enterprises.ts:70,80`; no schedule view |
| Duty calendar with countdown | no | partial | no | Duty days 120/90 `land-enterprises.ts:70,80`; first due `168-170`; alerts exist engine-side `697-724`; no calendar |
| Complete a duty | partial | partial | no | Tool `honour_land_enterprise_duty` `registry/land-enterprises.ts:97`; generic action only |
| Termination clawback preview | no | partial | no | Engine preview `land-enterprises.ts:706-709` returned as tool data `registry/land-enterprises.ts:67-95`; no dialog |
| Per-acre rate from the player has no effect | yes | yes | yes | Band is engine truth `land-enterprises.ts:85-110`; enroll takes kind and acres only `registry/land-enterprises.ts:30-55` |
| Payments in named ledger accounts | partial | partial | no | Accounts `gov_payments` / `other_income` `land-enterprises.ts:66,77`; ledger table in the Money desk `finance-desk.tsx:773-784` |
| Crop-income comparison | no | no | no | No `versus crops` estimate anywhere |
| Missed-duty warning and recovery | partial | partial | no | Engine sweep `land-enterprises.ts:499-560`; inbox notice only |
| Empty state | partial | partial | no | `No easement records reported.` `land-desk.tsx:493-494`; no enterprises-specific empty state |
| Model's field, duties and earnings | no | no | no | `enroll_land_enterprise` maps to market `decision-trace.ts:80`; no task view |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The bands are not offers. The only readable surface is a generic form populated by the tool schema (`action-catalog.ts:901-905`); the rates ($65/ac easement, $25/ac hunting lease), the cropping restriction and the duty days are never presented as a choice (`land-enterprises.ts:62-82`).
- There is no trade-off view. A `versus crops` estimate does not exist, and the field's committed acres are only a state field (`land-enterprises.ts:318-334`), so the player cannot see what they give up.
- The map is silent. No farm-board tile or field card shows an enrolled field, even though the engine records `enrolledAcres` per field (`land-enterprises.ts:710-722`).
- Duties have no calendar. The day-90 and day-120 markers exist only as engine alerts (`land-enterprises.ts:697-724`) and inbox notices; no countdown, no work-order link and no `Complete now` action are visible.
- Termination is blind. `clawbackPreviews` is computed (`land-enterprises.ts:706-709`) and returned by the tool (`registry/land-enterprises.ts:67-95`), but there is no confirm dialog showing the exact amount before the player commits.
- The ledger is generic. Payments post to named accounts (`land-enterprises.ts:66,77`) but the Money desk shows a generic ledger table (`finance-desk.tsx:773-784`) with no per-enterprise running total.
- The easement table is a records dump. `land-desk.tsx:490-559` lists id, kind, acres, width, expiry and obligations; it does not show the annual payment, the next payment day, the duty status or the band.
- Lease renewal is the wrong flow. `LeaseRenewalWizard` renews lease records (`lease-renewal-wizard.tsx:122`), not land-enterprise enrollments, so end-of-term renew or switch has no home.
- No missed-duty recovery is presented; the engine sweep claws back and posts a notice (`land-enterprises.ts:499-560`) but the UI has no `Complete now` path.

## Proposed UX

- **Land Enterprises card** on the farmstead map: active enrollments with field, band, annual payment and a duty chip (`Day-90 duty in 3 days`), plus one `Enroll a field` button. No band list on the card; it opens the offer sheet.
- **Offer comparison sheet** for a selected field: two side-by-side cards (`Hunting lease $25/ac` and `Conservation easement $65/ac`) each with annual payment for this field's acres, term, payment day, duties and a `versus crops` line (`This field earned $1,860 last year - the lease pays $2,000 with 2 duty days`). The `best corn ground` warning appears above the confirm when relevant.
- **Field commitment overlay**: enrolled fields get a hatch pattern plus `Leased` label on the map; the field card shows `12 of 40 ac committed - 28 ac croppable`, and the crop planner greys the committed part with the same hatch and a tooltip.
- **Enterprise detail** panel: status, band, start and end days, acres, a payment schedule table with dates and amounts, a duty checklist with due dates and `Complete duty` actions, and `Terminate` with the exact clawback.
- **Duty calendar**: day-90 and day-120 markers with the required action, a countdown, and a link to the duty work order; a missed duty turns the row amber with `Complete now`.
- **Termination confirm**: `Terminating now claws back $480.00 (20% of this year's payment). You keep the field's remaining payments? No - they stop.` with the exact amount and a cancel.
- **Ledger view** in the Money desk: the two named accounts with each payment, date and a running total per enterprise.
- **Primary flow**: card > field > offer comparison > enroll > schedule > duty > terminate or renew.
- **Empty state**: `No land enterprises yet. Fields that are hard to crop can earn steady income instead.` with `See eligible fields`.

## Data and server needs

- Project `landEnterpriseStatusView` (`land-enterprises.ts:697-724`) into a typed desk view: enrollments, bands, clawback previews and enrolled acres by field. Today only tool results carry it.
- Add `enrolledAcres` and croppable acres to the field projection so the map, field card and crop planner can show the commitment (`land-enterprises.ts:710-722`).
- Expose the next duty date, duty code and acknowledgement state per enrollment for the calendar (`land-enterprises.ts:168-170,433-495`).
- Return a pre-submit quote with annual payment, acres removed, duty days and a crop-income estimate; keep the engine as the settlement authority (`land-enterprises.ts:85-110`).
- Expose the clawback preview in the termination preview action, not only after the fact (`land-enterprises.ts:706-709`).
- Link payments to their ledger account rows so the per-enterprise running total is inspectable (`land-enterprises.ts:66,77`).
- Map `enroll_land_enterprise` to a real domain in the decision trace (`decision-trace.ts:80`) and add glossary entries for easement band, duty and clawback (`glossary.ts:367-372`).

## Accessibility

- Keyboard path: card > field > offer card > enroll dialog > confirm; the duty row and termination dialog are reachable in the same order, with Escape cancelling.
- The map overlay uses a hatch pattern plus a `Leased` label in addition to tint; committed acres are also stated in the field card.
- Dates are written out with day numbers and season names, and the clawback is announced as a sentence, not only a red number.
- Payment tables have headers, row sums and a text summary; all money uses tabular figures.
- Reduced motion disables the field-tint transition; the state is instant and still labeled.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can grow crops and that not cropping it is a real opportunity cost.
- **Likely misconception:** an enrolled field can still be cropped. Committed acres leave the crop planner, so the field detail shows the commitment before the player enrolls.
- **First success:** enroll one low-value field in a hunting lease, see the first payment posted and complete the day-90 duty.
- **Teaching order:** compare the two bands against crop income, enroll, read the schedule, complete a duty, then meet the clawback preview.
- **Safe practice:** the first lease is offered on a field the player is not using, so the trade-off is visible without a loss.

## Usability risks

- **Enrolling the best corn ground** - prevention: the offer sheet warns with the forgone crop income; recovery: the field stays unchanged until the player confirms.
- **Missing the day-90 or day-120 duty** - prevention: the duty calendar and inbox reminder precede the date; recovery: the missed-duty warning offers `Complete now`.
- **Terminating without seeing the clawback** - prevention: the terminate action opens a preview with the exact amount; recovery: the confirmation can be cancelled.
- **Expecting a payment twice** - prevention: the ledger shows each payment once under named accounts; recovery: the enterprise detail reconciles the schedule.

## Emotional experience and pacing

- **Before:** curiosity about turning idle acres into income.
- **During:** diligent duty management and a careful read of the crop trade-off.
- **After:** steady security from annual payments; a sting if a duty or clawback hits.
- **Peak and ending:** the first annual payment is the peak; the end-of-term renew-or-terminate choice is the ending. Remove the feeling that the field was quietly taken away.

## Juice and feedback moments

- **Enrollment confirm** (level 2): the field hatches on the map and the crop planner greys it out; reduced motion: instant hatch and grey; sound: none.
- **Duty calendar** (level 1): day-90 and day-120 markers count down with the required action; reduced motion: same; sound: none.
- **Payment posted** (level 2): the ledger row appears and the running total rises, ending on the settled amount; reduced motion: final total; sound: none.
- **Termination preview** (level 1): the clawback amount is shown in the confirm dialog; reduced motion: same; sound: none.

## Open questions

- Should easements ever be reversible, or is permanence the point?
- Do duties feel like a fair trade for the payment, or like a chore that punishes the choice?
- Is the per-acre band clear enough without a crop-comparison calculator?
- Does a hatch overlay on the map read as committed or as damaged?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can compare, enroll and complete a duty without reading JSON or a tool name.
- [ ] Committed acres are visibly removed from the crop planner and the map explains why.
- [ ] Payment amounts and duty dates are visible before enrolling.
- [ ] Duties appear in the calendar and inbox before they are due.
- [ ] Early termination shows the exact clawback before confirmation.
- [ ] Payments appear in the ledger under the named accounts and are not duplicated.
- [ ] A missed duty is visible and has a recovery action.
- [ ] A forged per-acre rate from the player has no effect.

## Core dependencies (out of scope)

- The published per-acre bands and the clawback rate are engine calibration; the UI displays them.
- Duty requirements and their day-90/day-120 timing are engine rules.
- Ledger account names and posting behavior are engine truth.
- How committed acres block crop development is an engine rule; the UI reflects it.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The bands are not offers. The only readable surface is a generic form populated by the tool schema (`action-catalog.ts:901-905`); the rates ($65/ac easement, $25/ac hunting lease), the cropping restriction and the duty days are never presented as a choice (`land-enterprises.ts:62-82`).
  - There is no trade-off view. A `versus crops` estimate does not exist, and the field's committed acres are only a state field (`land-enterprises.ts:318-334`), so the player cannot see what they give up.
  - The map is silent. No farm-board tile or field card shows an enrolled field, even though the engine records `enrolledAcres` per field (`land-enterprises.ts:710-722`).
  - Duties have no calendar. The day-90 and day-120 markers exist only as engine alerts (`land-enterprises.ts:697-724`) and inbox notices; no countdown, no work-order link and no `Complete now` action are visible.
  - Termination is blind. `clawbackPreviews` is computed (`land-enterprises.ts:706-709`) and returned by the tool (`registry/land-enterprises.ts:67-95`), but there is no confirm dialog showing the exact amount before the player commits.
  - The ledger is generic. Payments post to named accounts (`land-enterprises.ts:66,77`) but the Money desk shows a generic ledger table (`finance-desk.tsx:773-784`) with no per-enterprise running total.
  - The easement table is a records dump. `land-desk.tsx:490-559` lists id, kind, acres, width, expiry and obligations; it does not show the annual payment, the next payment day, the duty status or the band.
  - Lease renewal is the wrong flow. `LeaseRenewalWizard` renews lease records (`lease-renewal-wizard.tsx:122`), not land-enterprise enrollments, so end-of-term renew or switch has no home.
  - No missed-duty recovery is presented; the engine sweep claws back and posts a notice (`land-enterprises.ts:499-560`) but the UI has no `Complete now` path.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
