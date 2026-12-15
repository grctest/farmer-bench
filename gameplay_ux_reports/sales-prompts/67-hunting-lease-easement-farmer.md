# Hunting leases and conservation easements - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/67-hunting-lease-easement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already publishes both bands with per-acre rates and duties, enrolls acres with a prorated payment, books it to the named accounts, tracks the day-90/day-120 duty, claws back on breach or early exit and projects a complete `landEnterprise` desk slice with clawback previews; but the dashboard reduces it to one count chip in the Land tab, one generic enroll form with a bare field picker, and an easement table row that only matches the conservation kind, with no offer comparison, no committed-acre view in the field or crop planner, no duty calendar and no termination flow.

## What the prompt asks for

- Two published offers - hunting lease and conservation easement - each with a per-acre rate, a term and its duties, comparable side by side.
- A "Land Enterprises" entry point on the farmstead, a Field detail "Enroll" action, and duty reminders in the inbox.
- The acre trade-off made visible: committed acres leave the crop planner and the map explains why.
- Duties managed: day-90 and day-120 obligations on a calendar and as assignable work orders.
- An honest early exit: the clawback amount shown before termination is confirmed.
- Clean money: payments in the right ledger accounts, with no double payment.
- Enroll dialog steps: pick an eligible field (acres, current use, a "best corn ground" flag, committed fields disabled with the reason), then a band and term defaulting to the higher offer.
- Offer comparison cards with annual payment, per-acre rate, term, duties and a "versus crops" estimate.
- Enterprise detail with status, band, start/end, acres, payment schedule, duty checklist and a terminate button.
- A ledger view by named account and a duty calendar with countdowns.
- Warnings before the mistake: best corn ground, duty due soon, termination clawback.
- In-dialog receipts for enroll and terminate, with "View enterprise" and "Done"; the field is not committed until confirm.
- Failure paths that keep the field committed until a confirmed termination and never pay twice.
- Accessibility: keyboard path, hatch-plus-label map overlay, written-out dates, summarized payment tables, 360 px stacking, 44 px targets and an axe-clean dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two bands with rate, term, duties | no | partial | no | Bands are published in the engine (`land-enterprises.ts:63-107`) and projected (`observation.ts:1928-1950`), but the Land tab prints only the count (`office-dialog.tsx:421-436`). |
| Land-enterprise card / entry point | no | partial | no | No card exists; the only entry is the generic `enroll_land_enterprise` action (`action-catalog.ts:1336-1342`) and the raw tool index. |
| Field picker with acres and current use | no | partial | no | `fieldId` is a select of field ids (`action-fields.ts:924-932`; `entity-options.ts:176`); there is no field detail enroll action and no acres or use shown in the option. |
| Committed acres leave the crop planner | no | no | no | The engine excludes them from cropping (`land-enterprises.ts:38-59`; `agronomy.ts:1243-1253`; `zone-fanout.ts:45-67`), but no UI reads `enrolledAcres` or `enterpriseUse` (`field-state.ts:242`). |
| Duty obligations in calendar / inbox | partial | partial | no | Duties are projected (`observation.ts:1875-1895`) and alerts merge into the journal (`observe-views.ts:5080`; `land-enterprises.ts:610-647`), with the honour tool as the alert chip (`journal-panel.tsx:488-560`); the duty is not a work order and is on no deadline strip. |
| Early-exit clawback preview | no | partial | no | The engine publishes previews (`land-enterprises.ts:675-724`) and the terminate tool echoes them (`registry/land-enterprises.ts:79-91`), but `terminate_land_enterprise` is not in the action catalog. |
| Payment in named ledger accounts | partial | partial | no | Enrollment posts to `gov_payments`/`other_income` and cash (`land-enterprises.ts:229-246`); the ledger desk exists (`office-dialog.tsx:310`) but has no per-enterprise view. |
| Renew / switch at term end | no | no | no | Expiry is silently swept (`land-enterprises.ts:301-338`); there is no renew action or end-of-term choice. |
| Empty state | partial | no | no | The Land desk easement table says "No easement records reported." (`land-desk.tsx:501-502`); no enterprise-specific empty state exists. |
| In-dialog receipt | partial | partial | no | The generic receipt prints up to four `*Cents` result keys (`action-dialog.tsx:883-981`); it has no schedule, duty dates or acres-removed lines. |
| AI cockpit enterprise job view | no | no | partial | The decision trace groups the `enroll_land_enterprise` call with its rejection (`decision-trace-panel.tsx:120-278`); no duty or income summary exists. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- The action is titled "Enroll an easement" although it also enrolls hunting leases (`action-catalog.ts:1336-1342`), and the three other enterprise verbs (`terminate_land_enterprise`, `honour_land_enterprise_duty`, `get_land_enterprise_status`) exist in the registry (`registry/land-enterprises.ts:19-140`) but not in the guided catalog.
- Enrolling commits immediately with no preview: the form shows kind, field and acres (`action-fields.ts:924-932`) while the payment is prorated by remaining days (`land-enterprises.ts:204-207`) and posted in full on the spot (`:229-246`) - the player cannot predict the number they will see on the receipt.
- `acres` has `min: 1` and no maximum or default (`action-fields.ts:930`), so typing more than the field holds fails only after submit with `VALIDATION_ERROR` (`land-enterprises.ts:186-188`).
- The field picker lists ids only (`entity-options.ts:141-157`), with no acres, current crop, existing commitment or "best corn ground" signal, and a committed field is not disabled with a reason.
- The committed-acre consequence is invisible everywhere: the field record's first fourteen scalar fields never reach `enrolledAcres` or `enterpriseUse` (`records.ts:217-233`), the crop desk shows no exclusion, and the Farmstead board has no overlay.
- Duties have no calendar entry (no land duty in `namedDeadlines`, `observe-alerts.ts:570-1095`), no work order, and a free-text `dutyCode` field (`registry/land-enterprises.ts:103-120`); a student who loses the alert cannot retype the exact code.
- The Land tab count is labelled "Easements" even when it counts hunting leases (`office-dialog.tsx:425-435`), and the Land desk easement table only matches a declared `conservation_easement` kind, so a hunting lease never appears there (`land-plan.ts:49, 205-232`).
- The clawback is published but nowhere shown: `clawbackPreviews` in the desk slice (`protocol.ts:1985`) is read by no component, and the terminate confirmation (exact amount) does not exist.
- The payment schedule in the prompt does not match the engine: the payment is a single posting at enrollment, not an annual schedule with a due day (`land-enterprises.ts:229-246`); `paymentDueDay` is metadata only.
- The hunting lease does not restrict cropping (`land-enterprises.ts:73-81`), so the prompt's "committed acres disappear" lesson is true only for the easement; the UI never distinguishes the two.
- No opportunity or suggestion mentions land enterprises (`suggestions.ts`, `hints.ts` have no entry), so the feature is only found by browsing tools.

## Proposed UX

- **Land Enterprises card** on the Farmstead board beside fields and buildings: `2 enterprises · $3,150 this year · 1 duty due day 90`, with `Enroll` and `Open` buttons. One card, no new desk tab.
- **Offer comparison** inside the enroll dialog as two rows, not a separate screen: `Hunting lease - $25/acre - duty day 90 - keeps the field croppable` and `Conservation easement - $65/acre - duty day 120 - removes the field from cropping`; the higher payment is preselected and the trade-off line is the differentiator.
- **Field step** with a real picker: each row `Field 4 - 40 ac - corn last year - hunting lease committed?`, the best-corn-ground row carrying a "best corn ground" chip and the forgone-crop line `corn margin last year $520/ac (estimate)`, and committed fields disabled with `already in hunting lease until year end`.
- **Acres step**: a stepper bounded by the field (default the whole field) with `acres 40 of 40`, and a live `payment $1,000.00 = 40 ac x $25.00/ac x 219/365 days` line that names the proration instead of hiding it.
- **Review step**: band, field, acres removed from cropping (`0` for a hunting lease, `40` for an easement), duty date, clawback if ended early `$200.00`, and `cash $4,120 -> $5,120`; the field is untouched until `Confirm`.
- **Receipt** in the dialog: `Hunting lease on Field 4 - $1,000.00 paid today - duty due day 90 - 0 acres removed`, with `View enterprise` and `Done`.
- **Enterprise detail** as a drawer from the card or the receipt: band, field, acres, enrolled day, payment, duty checklist (one row with state `due day 120`, `honoured day 118` or `breached - clawback posted`), the clawback preview and a `Terminate` button.
- **Duty action** as one row with a `Honour duty` button that opens a short confirm (`Mark the day-90 safety walk done? This clears the clawback.`), not a free-text code field; the duty also appears on the plan tray as a task with its due day.
- **Terminate dialog**: `End early and repay $200.00? Cash pays $200.00; the field returns to cropping.` with the exact clawback and a cancel; the confirmation is required.
- **Field commitment overlay**: a hatch plus label on committed fields in the Farmstead board and a greyed field row in the crop planner with `committed to conservation easement - 40 ac`.
- **Refusal cards** that keep the chosen field: already committed -> `View enterprise`; duty missed -> `Complete now`; acres too high -> the field's acres shown beside the input.
- **Manual and AI cockpit**: the raw form keeps its exact arguments but its header carries the band terms and the clawback line, and the cockpit strip reads `land - hunting lease - Field 4 - $1,000 - duty day 90 - honoured`.

## Data and server needs

- The typed desk slice already carries everything for a first version - bands, enrollments, duties, alerts, clawback previews and enrolled/croppable acres per field (`protocol.ts:1966-1987`) - and only needs a component to read it.
- Add the field commitment (enrolled acres, enterprise use, enterprise id) to the field projection so the field card and crop planner can read it without inferring from the enrollment list (`field-state.ts:242`).
- Add `terminate_land_enterprise`, `honour_land_enterprise_duty` and `get_land_enterprise_status` to `action-catalog.ts` with curated fields (`enrollmentId`, `dutyCode`) so the guided surfaces have actions to open.
- Publish the duty due day as a named deadline with `enablingTool: honour_land_enterprise_duty`, so the journal deadlines tab and finance calendar carry it beside insurance and lease dates (`observe-alerts.ts:570-1095`).
- Keep the per-acre bands, clawback share, duty timing and ledger accounts engine-owned; the UI displays them (`land-enterprises.ts:63-113`).

## Accessibility

- Keyboard path: Land Enterprises card -> offer row -> field step -> acres -> review -> receipt -> enterprise detail.
- The map overlay uses a hatch pattern plus the text `committed`, never tint alone; the field row says `committed to hunting lease` in words.
- Dates are written as `Year 1, day 120 (Easement Stewardship)` and paired with the countdown `in 18 days`.
- Payment tables have headers, a row-sum line and a text summary (`40 ac x $25.00/ac x 219/365 = $1,000.00`).
- At 360 px the two band rows stack, the enterprise detail becomes a bottom sheet with a sticky `Terminate`, and the field rows, acre stepper and confirm keep 44 px targets.
- Reduced motion disables the field-tint transition and the payment count-up; the final values stay.

## Player mental model and learnability

- **Prerequisites:** the student knows a field grows crops, that an idle field still has an opportunity cost, and that a contract can carry an obligation.
- **Likely misconception:** an enrolled field can still be cropped. That is true of a hunting lease but not of a conservation easement (`land-enterprises.ts:73-81`), so the band row must state the difference before enrollment.
- **First success:** enroll one low-value field in a hunting lease, see the payment post, then honour the day-90 duty and watch the checklist clear.
- **Teaching order:** read the two bands, notice the acres trade-off, enroll, read the duty, honour it, then meet the clawback preview.
- **Safe practice:** the first offer is pitched on a field that is not planted, and the tutorial does not terminate an enterprise until the clawback concept has been shown.

## Usability risks

- **Enrolling the best corn ground** - prevention: the field row carries the best-corn-ground chip and the forgone crop estimate beside the payment; recovery: review keeps the field unchanged until confirm.
- **Missing the day-90/day-120 duty** - prevention: the duty is a deadline and a plan-tray task before it is due; recovery: the breach alert offers `Honour now` only while it can still be honoured, and otherwise names the posted clawback.
- **Terminating without seeing the clawback** - prevention: the terminate dialog shows the exact amount and the cash effect; recovery: cancel leaves the enterprise and field untouched.
- **Expecting the payment twice** - prevention: the receipt says `paid today` and the detail shows one posting under one account; recovery: the ledger row reconciles to the published annual amount.
- **Typing more acres than the field holds** - prevention: the stepper caps at the field's acres; recovery: the error names the field size.
- **Trust risk: reading the desk "Easements" count as easements** - prevention: the count is named `enterprises` with a breakdown; recovery: the detail lists each kind.

## Emotional experience and pacing

- **Before:** curiosity - idle corners of the farm could pay.
- **During:** a careful read of the trade-off, then diligence on a dated duty.
- **After:** steady security from a posted payment; a sting if a duty or clawback hits.
- **Peak and ending:** the first payment posting is the peak; the end-of-term renew-or-return choice is the ending. Remove the feeling that the field was quietly taken away.

## Juice and feedback moments

- **Enroll confirmed** (level 2): the field row gains a hatch `committed` chip and the payment line settles into the receipt; reduced motion: instant chip and final amount; sound: none.
- **Duty countdown** (level 1): the duty row moves from `due in 18 days` to `due today` with one quiet emphasis; reduced motion: same; sound: none.
- **Duty honoured** (level 2): the checklist row flips to `honoured day 118` and the clawback preview goes to `$0.00`; reduced motion: instant flip; sound: none.
- **Termination preview** (level 1): the clawback amount appears in the confirm dialog as the one bold number; reduced motion: same; sound: none.

## Open questions

- Should the first enterprise be a hunting lease by design, so the acres lesson lands before the loss?
- Does a duty read as a fair condition of the payment, or as a chore that punishes the choice?
- Is the prorated first-year payment understandable, or should the offer quote a full-year figure with the proration shown separately?

## Acceptance criteria

- [ ] A student can compare both bands, enroll a field and honour a duty without reading JSON or a tool name.
- [ ] The two bands show their per-acre rate, duty date and cropping restriction before enrollment.
- [ ] Committed acres are visible on the field and in the crop planner, with the reason.
- [ ] The payment shown in review equals the posted amount, including proration.
- [ ] The duty appears in the inbox and on a calendar before it is due.
- [ ] Early termination shows the exact clawback before confirmation.
- [ ] The payment appears once under a named ledger account and a second posting is impossible.
- [ ] A missed duty is visible with its clawback and a recovery path where one exists.
- [ ] No raw tool name, JSON or enrollment id appears on the card or dialogs; fields are named and the enterprise is described by band and field.
- [ ] Every number is bounded and unit-labelled: acres cap at the field, the rate is $/acre and the payment carries $.
- [ ] Current state sits beside the choice: existing commitment, croppable acres and the clawback are visible while enrolling.
- [ ] Enroll and terminate each end in an in-dialog receipt with the next step offered.
- [ ] A 360 px render of the enterprise detail and enroll dialog has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The per-acre bands and the clawback share are engine calibration; the UI displays them.
- Duty requirements and their day-90/day-120 timing are engine rules.
- Ledger account names and posting behaviour are engine truth.
- Whether duties become assignable work orders with crew is a work-order/labour integration, not a dashboard change.
- How committed acres block crop development is an engine rule; the UI only reflects it.
