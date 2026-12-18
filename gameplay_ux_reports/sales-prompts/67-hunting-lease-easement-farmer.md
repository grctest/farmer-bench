# Hunting leases and conservation easements - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/67-hunting-lease-easement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine publishes both bands with per-acre rates, cropping restriction and duty days (`src/farmbench/engine/land-enterprises.ts:58-103`), enrols a field with a prorated payment (`:197-331`), claws back on early exit and on a missed duty with the unpaid remainder carried to `accounts_payable` (`:379-474`, `:548-654`), and the served desk slice now carries bands, duties, alerts, clawback previews and per-field enrolled/croppable acres (`src/_elysia/app/src/sessions/observation.ts:2057-2185`); but the dashboard still reduces it to one count chip in the Land tab (`src/_astro/src/components/game/office-dialog.tsx:433-448`), one generic enroll form with a bare field-id picker (`src/_astro/src/game/action-fields.ts:951-960`; `src/_astro/src/game/entity-options.ts:176`), a season-recap row (`src/_astro/src/game/season-recap.ts:1127-1156`) and no enterprise detail, duty action or termination flow.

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
| Two bands with rate, term, duties | no | partial | no | Bands are published in the engine (`src/farmbench/engine/land-enterprises.ts:58-103`) and projected into the desk slice (`src/_elysia/app/src/sessions/observation.ts:2130-2152`), but the only band text in play is `"2 published band(s)"` in the Land tab (`src/_astro/src/components/game/office-dialog.tsx:443-447`). |
| Land-enterprise card / entry point | no | partial | no | No card exists; the entry is the generic `Enroll an easement` catalog action (`src/_astro/src/game/action-catalog.ts:1339-1345`) and the More Tools index. |
| Field picker with acres and current use | no | partial | no | `fieldId` renders a select of field ids (`src/_astro/src/game/entity-options.ts:176`); the option labels carry no acres, crop or commitment, and no field detail panel has an Enroll action. |
| Committed acres leave the crop planner | no | no | no | The engine excludes `enrolledAcres` from cropping (`src/farmbench/engine/land-enterprises.ts:35-56`; `src/farmbench/engine/zone-fanout.ts:45-67`), but no frontend component reads `enrolledAcres` or `enterpriseUse` (`src/farmbench/engine/state/field-state.ts:120,237`); the served `enrolledAcresByField` (`src/_elysia/app/src/protocol.ts:2122`) is consumed by nothing. |
| Duty obligations in calendar / inbox | partial | partial | no | Duties appear as alerts (`src/farmbench/engine/land-enterprises.ts:672-693`; `src/farmbench/engine/observe-views.ts:5057`) with an `honour_land_enterprise_duty` chip on the alert (`src/_astro/src/components/game/journal-panel.tsx:762-784`); there is no land duty in `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:590`), no work order and no countdown strip. |
| Early-exit clawback preview | no | partial | no | The engine publishes previews (`src/farmbench/engine/land-enterprises.ts:722-737`, `:755-758`), but `clawbackPreviews` is read by no component; the terminate tool exists only in the raw registry (`src/farmbench/tools/registry/land-enterprises.ts:66-98`), not the guided action catalog. |
| Payment in named ledger accounts | partial | partial | no | Enrollment credits `gov_payments` (easement) or `other_income` (hunting) and debits cash (`src/farmbench/engine/land-enterprises.ts:258-275`); the ledger desk exists (`office-dialog.tsx` Finance tab) but has no per-enterprise view. |
| Renew / switch at term end | no | no | no | Expired enrollments are silently swept and their field flags freed (`src/farmbench/engine/land-enterprises.ts:333-371`); there is no renew action or end-of-term choice. |
| Empty state | partial | no | no | The Land desk says "No easement records reported." (`src/_astro/src/components/game/land-desk.tsx:503-504`); no enterprise-specific empty state exists. |
| In-dialog receipt | partial | partial | no | The dialog now has a receipt stage, but it is the shared tool receipt plus settlement lines (`src/_astro/src/components/game/action-dialog.tsx:1043-1090`); it has no duty dates, acres-removed or schedule lines. |
| Payment preview before commit | partial | partial | no | The action dialog is a Details -> Review wizard and operations accept dry run (`src/_astro/src/components/game/action-dialog.tsx:475-488`; `src/farmbench/tools/registry.ts:235-247`), so Review shows changed farm sections and settlement lines (`action-dialog.tsx:516-560`) - but not the band comparison, duty date or clawback. |
| AI cockpit enterprise job view | no | no | partial | The decision trace maps `enroll_land_enterprise` into the market group (`src/_astro/src/game/decision-trace.ts:89`); there is no duty or income summary. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- The action is titled "Enroll an easement" although it also enrolls hunting leases (`src/_astro/src/game/action-catalog.ts:1339-1345`), and the three other enterprise verbs - `terminate_land_enterprise`, `honour_land_enterprise_duty`, `get_land_enterprise_status` - exist in the registry (`src/farmbench/tools/registry/land-enterprises.ts:19-140`) but not in the guided catalog.
- The new Review step is generic: it dry-runs the tool and lists changed sections plus settlement-shaped detail keys (`src/_astro/src/components/game/action-dialog.tsx:516-560`; `src/_astro/src/game/settlement-preview.ts:44-60`), so the player sees that fields and the ledger change but not which acres leave cropping, which duty is created, or the clawback they now carry.
- `acres` has `min: 1` and no maximum or default (`src/_astro/src/game/action-fields.ts:959`), so typing more than the field holds fails only after submit with `VALIDATION_ERROR` (`src/farmbench/engine/land-enterprises.ts:210-212`).
- The field picker lists ids only (`src/_astro/src/game/entity-options.ts:176`), with no acres, current crop, existing commitment or "best corn ground" signal, and a committed field is not disabled with a reason.
- The committed-acre consequence is invisible everywhere: `enrolledAcres` is a `FieldState` field (`src/farmbench/engine/state/field-state.ts:120`) that no view reads, the crop desk shows no exclusion, the Farmstead board has no overlay, and the season recap only sums enrollment acres as text (`src/_astro/src/game/season-recap.ts:1127-1156`).
- Duties have no calendar entry - no land duty appears in `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:590-...`) - no work order, and the honour tool takes a free-text `dutyCode` (`src/farmbench/tools/registry/land-enterprises.ts:103-120`); a student who loses the alert cannot retype the exact code.
- A missed duty now costs money: the night sweep claws back 20% of the annual payment per breach, pays from cash and books the rest to `accounts_payable` (`src/farmbench/engine/land-enterprises.ts:548-654`). Nothing in the UI says what a miss costs before the due day; the breach notice is also mapped to `enroll_land_enterprise` as its enabling tool (`src/farmbench/engine/observe-alerts.ts:4481`) even though the duty alert itself points at `honour_land_enterprise_duty` (`src/farmbench/engine/land-enterprises.ts:688-690`).
- The Land tab count is labelled "Easements" even when it counts hunting leases (`src/_astro/src/components/game/office-dialog.tsx:433-448`), and the Land desk easement table only matches easement/conservation/right-of-way record kinds (`src/_astro/src/game/land-plan.ts:51`, `:207-233`), so a hunting lease never appears there.
- The clawback is published but nowhere shown: `clawbackPreviews` in the desk slice (`src/_elysia/app/src/protocol.ts:2100-2127`) is read by no component, and the terminate confirmation (exact amount) does not exist.
- The payment is a single posting at enrollment, prorated by remaining days (`src/farmbench/engine/land-enterprises.ts:233-236`, `:258-275`); `paymentDueDay` is stored metadata only. There is no annual schedule with a due day as the prompt imagines.
- The hunting lease does not restrict cropping (`src/farmbench/engine/land-enterprises.ts:69-77`) and sets no field commitment at all (`:276-292`), so the prompt's "committed acres disappear" lesson is true only for the easement; the UI never distinguishes the two.
- The land-enterprise opportunity now exists in the opportunity list (`src/farmbench/engine/profit-opportunities.ts:214-219`) but its relevance is 25 only once an enrollment exists and 0 otherwise (`:795-800`); the pre-enrollment helper `landEnterpriseOpportunityRelevance` (`src/farmbench/engine/land-enterprises.ts:802-814`) is defined and unused, so a new player is never nudged.
- No end-of-term choice: expiry is swept silently (`src/farmbench/engine/land-enterprises.ts:333-371`).

## Proposed UX

- **Land Enterprises card** on the Farmstead board beside fields and buildings: `2 enterprises · $3,150 this year · 1 duty due day 90`, with `Enroll` and `Open` buttons. One card, no new desk tab.
- **Offer comparison** inside the enroll dialog as two rows, not a separate screen: `Hunting lease - $25/acre - duty day 90 - keeps the field croppable` and `Conservation easement - $65/acre - duty day 120 - removes the field from cropping`; the higher payment is preselected and the trade-off line is the differentiator.
- **Field step** with a real picker: each row `Field 4 - 40 ac - corn last year - hunting lease committed?`, the best-corn-ground row carrying a "best corn ground" chip and the forgone-crop line `corn margin last year $520/ac (estimate)`, and committed fields disabled with `already in hunting lease until year end`.
- **Acres step**: a stepper bounded by the field (default the whole field) with `acres 40 of 40`, and a live `payment $1,000.00 = 40 ac x $25.00/ac x 219/365 days` line that names the proration instead of hiding it.
- **Review step** ahead of the generic dry-run ticket: band, field, acres removed from cropping (`0` for a hunting lease, `40` for an easement), duty date, clawback if ended early `$200.00`, and `cash $4,120 -> $5,120`; the field is untouched until `Confirm`.
- **Receipt** in the dialog: `Hunting lease on Field 4 - $1,000.00 paid today - duty due day 90 - 0 acres removed`, with `View enterprise` and `Done`.
- **Enterprise detail** as a drawer from the card or the receipt: band, field, acres, enrolled day, payment, duty checklist (one row with state `due day 120`, `honoured day 118` or `breached - $200.00 clawed back`), the clawback preview and a `Terminate` button.
- **Duty action** as one row with a `Honour duty` button that opens a short confirm (`Mark the day-90 safety walk done? This clears the 20% clawback.`), not a free-text code field; the duty also appears on the plan tray as a task with its due day.
- **Terminate dialog**: `End early and repay $200.00? Cash pays $200.00; the field returns to cropping.` with the exact clawback, the accounts-payable remainder when cash is short, and a cancel.
- **Field commitment overlay**: a hatch plus label on committed fields in the Farmstead board and a greyed field row in the crop planner with `committed to conservation easement - 40 ac`.
- **Refusal cards** that keep the chosen field: already committed -> `View enterprise`; duty missed -> `Complete now`; acres too high -> the field's acres shown beside the input.
- **Manual and AI cockpit**: the raw form keeps its exact arguments but its header carries the band terms and the clawback line, and the cockpit strip reads `land - hunting lease - Field 4 - $1,000 - duty day 90 - honoured`.

## Data and server needs

- The typed desk slice already carries the first version - bands, enrollments, duties, alerts, clawback previews and enrolled/croppable acres per field (`src/_elysia/app/src/protocol.ts:2060-2127`) - and only needs a component to read it.
- Add the field commitment (enrolled acres, enterprise use, enterprise id) to the field projection so the field card and crop planner can read it directly (`src/farmbench/engine/state/field-state.ts:120,237`).
- Add `terminate_land_enterprise`, `honour_land_enterprise_duty` and `get_land_enterprise_status` to `src/_astro/src/game/action-catalog.ts` with curated fields (`enrollmentId`, `dutyCode`) so the guided surfaces have actions to open.
- Publish the duty due day as a named deadline with `enablingTool: honour_land_enterprise_duty`, so the journal deadlines tab and finance calendar carry it beside insurance and lease dates (`src/farmbench/engine/observe-alerts.ts:590`).
- Feed the existing pre-enrollment relevance helper into the opportunity ranking so the feature can surface before the first enrollment (`src/farmbench/engine/land-enterprises.ts:802-814`; `src/farmbench/engine/profit-opportunities.ts:795-800`).
- Keep the per-acre bands, clawback share, duty timing and ledger accounts engine-owned; the UI displays them (`src/farmbench/engine/land-enterprises.ts:58-109`).

## Accessibility

- Keyboard path: Land Enterprises card -> offer row -> field step -> acres -> review -> receipt -> enterprise detail.
- The map overlay uses a hatch pattern plus the text `committed`, never tint alone; the field row says `committed to hunting lease` in words.
- Dates are written as `Year 1, day 120 (Easement Stewardship)` and paired with the countdown `in 18 days`.
- Payment tables have headers, a row-sum line and a text summary (`40 ac x $25.00/ac x 219/365 = $1,000.00`).
- At 360 px the two band rows stack, the enterprise detail becomes a bottom sheet with a sticky `Terminate`, and the field rows, acre stepper and confirm keep 44 px targets.
- Reduced motion disables the field-tint transition and the payment count-up; the final values stay.

## Player mental model and learnability

- **Prerequisites:** the student knows a field grows crops, that an idle field still has an opportunity cost, and that a contract can carry an obligation.
- **Likely misconception:** an enrolled field can still be cropped. That is true of a hunting lease but not of a conservation easement (`src/farmbench/engine/land-enterprises.ts:69-77`), so the band row must state the difference before enrollment.
- **First success:** enroll one low-value field in a hunting lease, see the payment post, then honour the day-90 duty and watch the checklist clear.
- **Teaching order:** read the two bands, notice the acres trade-off, enroll, read the duty, honour it, then meet the clawback preview.
- **Safe practice:** the first offer is pitched on a field that is not planted, and the tutorial does not terminate an enterprise until the clawback concept has been shown.

## Usability risks

- **Enrolling the best corn ground** - prevention: the field row carries the best-corn-ground chip and the forgone crop estimate beside the payment; recovery: review keeps the field unchanged until confirm.
- **Missing the day-90/day-120 duty** - prevention: the duty is a deadline and a plan-tray task before it is due, with the 20% clawback posted on a miss stated up front; recovery: the breach alert names the posted clawback and the payable remainder.
- **Terminating without seeing the clawback** - prevention: the terminate dialog shows the exact amount and the cash effect; recovery: cancel leaves the enterprise and field untouched.
- **Expecting the payment twice** - prevention: the receipt says `paid today` and the detail shows one posting under one account; recovery: the ledger row reconciles to the published annual amount.
- **Typing more acres than the field holds** - prevention: the stepper caps at the field's acres; recovery: the error names the field size.
- **Trust risk: reading the Land tab "Easements" count as easements** - prevention: the count is named `enterprises` with a breakdown; recovery: the detail lists each kind.
- **Disabled field with no reason** - prevention: a committed field row says which enterprise and until when.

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
- [ ] The duty appears in the inbox and on a calendar before it is due, and a miss states its cost before it happens.
- [ ] Early termination shows the exact clawback before confirmation, including the accounts-payable remainder when cash is short.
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
