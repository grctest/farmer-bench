# Conservation-lease farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/78-conservation-lease-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - enrollment, cropping restrictions, duties, clawback and a NAV bucket are fully implemented with a status view, but the Land desk shows easements only as generic records plus one Enroll action; there is no duty calendar, clawback preview, payment history or opportunity-cost comparison.

## What the prompt asks for

- Read the offer before enrolling: valid enterprise kinds, payment bands, restrictions, duty dates and clawback terms.
- Enroll deliberately: choose a field and acres, and see exactly which acres leave production.
- Honour every duty on time and understand what a missed duty costs.
- Exit cleanly: terminate or let the term expire, with the clawback previewed if it applies.
- Weigh the opportunity cost: the annual payment against the crop contribution the acres would have made.
- Count the payment once in cash and NAV, with a season recap.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the offer: kinds, bands, restrictions, duty dates, clawback | partial | partial | partial | `publishedLandEnterpriseBands` publishes kind, $/acre, restriction, duty day, payment day and clawback share (`src/farmbench/engine/land-enterprises.ts:88-110`); `get_land_enterprise_status` returns them (`src/farmbench/tools/registry/land-enterprises.ts:123-139`); the Land desk shows easement records generically (`src/_astro/src/components/game/land-desk.tsx:490-561`) with no bands or terms |
| Enroll deliberately and see which acres leave production | partial | partial | partial | The Guided action "Enroll an easement" exists (`src/_astro/src/game/action-catalog.ts:901-907`); `enrollLandEnterprise` validates acres and field (`src/farmbench/engine/land-enterprises.ts:174-216`) and sets `enrolledAcres` for restricting kinds (`:250-260`); the form never states the acres that stop cropping |
| Honour every duty on time | no | partial | partial | `honourLandEnterpriseDuty` refuses overdue/duplicate duties (`src/farmbench/engine/land-enterprises.ts:436-498`); the tool is `honour_land_enterprise_duty` (`src/farmbench/tools/registry/land-enterprises.ts:94-121`); no Guided entry and no calendar |
| Understand a miss | partial | partial | partial | Night breach posts a clawback and a notice (`src/farmbench/engine/land-enterprises.ts:500-607`); alerts describe due/breached duties (`:610-667`); a breached alert is routed to `enroll_land_enterprise` as the enabling tool (`src/farmbench/engine/observe-alerts.ts:3875`), not to honouring a duty |
| Exit cleanly with a clawback preview | no | partial | partial | `terminateLandEnterprise` claws back 20% and books any unpaid share (`src/farmbench/engine/land-enterprises.ts:341-430`); the terminate tool returns `clawbackPreviews` (`src/farmbench/tools/registry/land-enterprises.ts:73-90`); no preview before opening the form |
| Weigh the opportunity cost against cropping | no | no | no | No comparison view exists; `landEnterpriseOpportunityRelevance` (`src/farmbench/engine/land-enterprises.ts:752-764`) is not consumed by any UI |
| Count the payment once in cash and NAV | partial | partial | no | Enrollment posts the prorated annual payment to cash at signing (`src/farmbench/engine/land-enterprises.ts:205-217,220-245`); the same enrollment's `annualPaymentCents` is also a NAV receivable (`:727-752`) consumed by scoring (`src/farmbench/engine/scoring.ts:856,979`); no UI states the basis |
| Parcel card always visible with use, payment, duties | partial | partial | no | Parcel table with tenure, rent and expiry (`src/_astro/src/components/game/land-desk.tsx:366-442`); easement table (`:490-561`); no annual payment, duty state or clawback risk |
| Duty calendar with due date, state and consequence | no | partial | partial | Alerts only (`src/farmbench/engine/land-enterprises.ts:610-667`); duties are not in `deadlines` (`src/farmbench/engine/observe-views.ts:4462-4500`); no calendar component |
| Clawback preview before termination or miss | no | partial | partial | `landEnterpriseStatusView.clawbackPreviews` (`src/farmbench/engine/land-enterprises.ts:696-726`) is computed but not projected (`src/farmbench/engine/observe.ts:550,634`); the tool shows it only after terminate |
| Payment history with ledger line and "counted once" | no | no | no | No history component; ledger entries are skipped by the record walker (`src/_elysia/app/src/sessions/records.ts:17-30`) |
| Warnings: duty due, missed, expiry, partial restriction, termination clawback | partial | partial | partial | Duty alerts (`src/farmbench/engine/land-enterprises.ts:610-667`); no countdown, no expiry warning, no partial-acre warning |
| Hunting lease does not stop cropping | partial | partial | no | `hunting_lease.restrictsCropping` is false (`src/farmbench/engine/land-enterprises.ts:73-80`); enrollment only marks acres for restricting kinds (`:250-260`); no UI explains the difference |
| Keyboard path, icon+word states, units, text duty list, compare table, reduced motion | partial | no | no | Land tables have captions and row headers (`src/_astro/src/components/game/land-desk.tsx:373-400,497-523`); the glossary explains "easement" (`src/_astro/src/game/glossary.ts:366-370`) but not clawback or duty |
| Empty state for no enterprises | no | no | no | The Land desk says "No easement records reported" (`land-desk.tsx:493-494`), not the guided next step |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- `landEnterpriseStatusView` is computed into `v6.landEnterprise` (`src/farmbench/engine/observe.ts:550,634`) but there is no `DeskViews` key for it (`src/_elysia/app/src/protocol.ts:931-963`) and no component reads `v6`.
- The Land desk's easement table is built from generic record fields only - kind, acres, width, expiry and obligations (`src/_astro/src/game/land-plan.ts:27-35,200-228`); it cannot show annual payment, duty acknowledgement, clawback or croppable acres.
- The Guided catalog exposes only enrollment (`src/_astro/src/game/action-catalog.ts:901-907`); honour, terminate and status are specialist tools in the all-tools dialog.
- Duty alerts are the only duty surface, and the breach alert names the wrong recovery tool (`src/farmbench/engine/observe-alerts.ts:3875`).
- No payment history exists, and the ledger is deliberately excluded from records (`src/_elysia/app/src/sessions/records.ts:17-30`), so the posted payment cannot be inspected in the dashboard.
- The NAV treatment is ambiguous: the payment is cashed at signing and also carried as a receivable, so a "counted once" claim would not be honest today.
- No acre-level comparison against the crop contribution the enrolled acres would have earned.

## Proposed UX

- **Land desk, "Enterprises" section (one section, not a new desk):** a compact table of active enrollments - field, kind, acres, `croppable after`, annual payment, duty (`due day 120 - not acknowledged`), clawback if terminated today - plus one primary verb per row (`Honour duty`, `Terminate`, `Read terms`). A `Compare with cropping` toggle adds a payment-versus-crop column.
- **Parcel card:** field, acres, use (`crop`, `easement`, `hunting lease`), enrolled acres, annual payment, duties due and the one enabling verb. A partial enrollment says `120 of 160 acres enrolled - 40 acres still croppable`.
- **Enrollment dialog:** kind picker showing `$65/acre-year` or `$25/acre-year`, a plain restriction line - `No cropping on enrolled acres` for an easement, `Cropping continues; a safety duty applies` for a hunting lease - an acres slider with `X of Y acres leave production`, the first duty date, the 20% early-exit clawback, and the prorated payment `N days remaining -> $payment, paid now`. Confirm is disabled until the restriction is acknowledged.
- **Duty calendar:** one row per duty with due date as day plus calendar date, state (`waiting`, `acknowledged`, `breached`), consequence (`20% clawback, $2,400`), and a one-click `Honour` before the due day.
- **Clawback preview:** shown in the terminate dialog and on a missed-duty alert: amount, reason, cash available, and what remains payable.
- **Payment history:** date, amount, ledger line, and the NAV line with its basis; when attribution cannot be reconciled the row reads `NAV treatment not published`.
- **Empty state:** `No land enterprises yet. The Land desk shows which fields are eligible and what each kind pays.`
- **Primary flow:** read the band and restriction -> enroll with acres -> see the field marked and the duty appear -> honour the duty -> read the payment and NAV lines -> compare with cropping -> terminate or let it expire with the clawback previewed.

## Data and server needs

- Add a bounded `DeskViews.landEnterprises` slice in `src/_elysia/app/src/protocol.ts:931-963`, built in `src/_elysia/app/src/sessions/observation.ts:610-653` from `landEnterpriseStatusView` (enrollments, alerts, bands, validKinds, clawbackPreviews, enrolledAcresByField) plus the NAV bucket.
- Publish the per-field `croppableAcres` and `enrolledAcres` beside the parcel row so the restriction is visible without opening a record.
- Reconcile the NAV attribution of the payment, or publish an explicit `navBasis`/`attribution` field; until then the UI must show an honest unavailable state.
- Add payment history rows from the ledger (or an explicit `postedPayments` array) so the history can be inspected.
- Route a breached duty alert to `honour_land_enterprise_duty` (or a status read) in `src/farmbench/engine/observe-alerts.ts:3875`.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69-91`); enrollment and field ids are player-visible.

## Accessibility

- Full keyboard path: map -> Land desk -> Enterprises row -> dialog -> confirm; focus trapped and restored.
- Enrollment, duty and clawback states carry an icon and a word, never colour alone.
- Units always: acres, $/acre, $ and days; tabular figures for money.
- The duty calendar has a text list view; the comparison has a table toggle.
- Reduced motion removes the payment count-up and keeps the settled amount; sound is opt-in.
- Plain copy: "easement", "clawback" and "hunting lease" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows land can be owned or rented, and that a contract has terms.
- **Likely misconception:** that an enrollment is free money and that enrolled acres can still be cropped. The dialog states the restriction before confirm, and the duty calendar shows the obligations.
- **First success:** the first payment posted with a clean duty record.
- **Teaching order:** read the offer, enroll, honour a duty, see the payment, compare with cropping, terminate or expire.
- **Safe practice:** a practice farm with one field; the enrollment is previewed; a termination shows the clawback before confirm.

## Usability risks

- **Partial-acre restriction surprises the player** - prevention: the dialog names exactly which acres leave production and the parcel card marks them; recovery: the compare view shows the alternative.
- **A duty is missed silently** - prevention: the calendar, an inbox reminder and a countdown; recovery: the clawback preview and the next valid action.
- **The payment is double-counted in NAV** - prevention: the history states the cash line and the NAV basis separately and never claims "counted once" without reconciliation; recovery: if the engine cannot attribute it, show an honest unavailable state.
- **A hunting lease is assumed to stop cropping** - prevention: each kind carries its own restriction summary; recovery: the parcel card shows the actual use.
- **A kind is mistyped in the free-text form** - prevention: the kind picker lists the two valid kinds with their bands; recovery: the rejection's `validKinds` is shown in plain words, not raw details.

## Emotional experience and pacing

- **Before:** possibility - the land can earn without a plough.
- **During:** careful reading - terms, dates, acres.
- **After:** relief when the payment posts; unease when a duty or clawback appears.
- **Peak and ending:** the peak is a clean annual payment; the ending is the season recap with land income and the acres that stayed wild. Remove the feeling of fine print: the terms should be readable on one screen.

## Juice and feedback moments

- **Enrollment posts** (level 2): the parcel card marks its use and the payment line settles; reduced motion: static card; sound: a warm paper stamp, opt-in.
- **Duty acknowledged** (level 1): the calendar row ticks with its date; reduced motion: static tick; sound: none.
- **Clawback posts** (level 2): the ledger line lands with its reason; reduced motion: static line; sound: one low note, opt-in.
- **Clean term expiry** (level 3): the enrollment closes and the field returns to the crop pool; reduced motion: final state; sound: a quiet, satisfied chord, opt-in.

## Open questions

- Should the payment band be fixed or negotiated?
- How much contract text is enough to teach the restriction without a wall of legal prose?
- Is a hunting lease a distinct fantasy, or a variant of the same desk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The enrollment dialog states the payment, the restricted acres, the duties and the clawback before confirm.
- [ ] A conservation easement stops cropping on the enrolled acres and a hunting lease does not.
- [ ] Every duty has a due date, an acknowledgement state and a consequence.
- [ ] Termination previews the clawback and the cash available.
- [ ] The payment appears once in cash and NAV, and the history says so - or says the NAV treatment is unavailable.
- [ ] The opportunity-cost comparison labels its crop estimate.
- [ ] Any value the engine does not publish - a future payment, a NAV attribution - shows an honest unavailable state.

## Core dependencies (out of scope)

- Land enterprise kinds, payment bands, restriction flags, duty breach detection and clawback are engine rules; the UI displays their results.
- The annual payment schedule, expiry sweep and cash posting are engine authority.
- Field use, agronomy gating on enrolled acres and NAV treatment are engine rules.
- Cash-at-signing plus a NAV receivable for the same enrollment needs an engine attribution answer before the UI can say "counted once".

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): typed infrastructure/farm-plan/negotiation/custom-hire/land-enterprise slices; desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - `landEnterpriseStatusView` is computed into `v6.landEnterprise` (`src/farmbench/engine/observe.ts:550,634`) but there is no `DeskViews` key for it (`src/_elysia/app/src/protocol.ts:931-963`) and no component reads `v6`.
  - The Land desk's easement table is built from generic record fields only - kind, acres, width, expiry and obligations (`src/_astro/src/game/land-plan.ts:27-35,200-228`); it cannot show annual payment, duty acknowledgement, clawback or croppable acres.
  - The Guided catalog exposes only enrollment (`src/_astro/src/game/action-catalog.ts:901-907`); honour, terminate and status are specialist tools in the all-tools dialog.
  - Duty alerts are the only duty surface, and the breach alert names the wrong recovery tool (`src/farmbench/engine/observe-alerts.ts:3875`).
  - No payment history exists, and the ledger is deliberately excluded from records (`src/_elysia/app/src/sessions/records.ts:17-30`), so the posted payment cannot be inspected in the dashboard.
  - The NAV treatment is ambiguous: the payment is cashed at signing and also carried as a receivable, so a "counted once" claim would not be honest today.
  - No acre-level comparison against the crop contribution the enrolled acres would have earned.
- **Verification:** spot-checked in source: `programs-desk.tsx:36` matches conservation/easement records and `land-desk.tsx:507` plus `animals-desk.tsx:2660-2674` surface conservation lease fields.
