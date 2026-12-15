# Conservation lease and land enterprises - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/78-conservation-lease-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Land desk lists parcels, lease files, easement records and land deadlines with a guided lease-renewal wizard (`land-desk.tsx:143-682`), and the engine already projects enrollments, duties, bands, clawback previews and enrolled-versus-croppable acres (`protocol.ts:1934-1987`), but the Land-enterprise slice is only read as a KPI count (`office-dialog.tsx:421-441`), there is no Enterprises tab, duty calendar, clawback preview, termination flow or payment history, and honoring a duty is only reachable as a raw tool.

## What the prompt asks for

- **Read the offer:** valid enterprise kinds, payment bands, restrictions, duty dates and clawback terms before enrolling.
- **Enroll deliberately:** choose a field and acres and see exactly which acres leave production.
- **Honour the terms:** acknowledge every duty on time and understand what a missed duty costs.
- **Exit cleanly:** terminate or let the term expire, with the clawback previewed if it applies.
- **Weigh the opportunity cost:** the annual payment against the crop contribution the acres would have made.
- **Count it once:** the payment appears in cash and NAV exactly once, with a season recap.
- Screens: Enterprises tab, parcel card with enrolled acres, enrollment dialog, duty calendar, clawback preview, termination dialog, payment history, opportunity-cost comparison, suggestions and journal lines.
- Kinds and fields are labelled choices; acres is a bounded whole number with its unit and default, and the annual payment updates from it.
- An ineligible kind is disabled with its reason, and a missing payment band reads "not published", never $0.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Enterprises tab with kinds, bands, enrollments | partial | partial | partial | Slice projected `protocol.ts:1934-1987`, `observation.ts:1860-1925`; only a KPI count is read `office-dialog.tsx:421-441` |
| Parcel card with enrolled acres | partial | partial | partial | Parcel board and table `land-desk.tsx:293-350`, `:455-490`; `enrolledAcresByField` is projected (`protocol.ts:1966-1971`) but never shown |
| Enrollment dialog with payment and restriction | partial | partial | partial | Catalog verb `action-catalog.ts:1336-1342`; fields kind/fieldId/acres `action-fields.ts:924-933`; generic dialog stages `action-dialog.tsx:86-90` |
| Duty calendar | no | no | no | Duties with due, acknowledged and breached are projected (`protocol.ts:1934-1945`); honour duty is a tool only (`land-enterprises.ts:97-124`) |
| Clawback preview | no | no | no | `clawbackPreviews` projected (`protocol.ts:1960-1964`); terminate is a tool only (`land-enterprises.ts:67-92`) |
| Termination dialog | no | partial | partial | `terminate_land_enterprise` specialist tool (`land-enterprises.ts:67-92`); no catalog verb, no preview |
| Payment history | no | no | no | Annual payment and due day are in the enrollment view (`protocol.ts:1934-1945`); no history surface |
| Opportunity-cost compare | no | no | no | Nothing in the Land desk or recap compares payment with crop contribution |
| Payment counted once in NAV | partial | partial | partial | KPI shows enrollment count only (`office-dialog.tsx:421-441`); no NAV attribution line |
| Alerts as suggestion/journal lines | partial | partial | partial | `landEnterpriseAlerts` feed engine alerts (`observe-views.ts:5080`); no suggestion card |
| Empty state | partial | n/a | n/a | "No easement records reported." (`land-desk.tsx:555-558`) |
| First-use explanations | partial | partial | n/a | `easement` (`glossary.ts:489-492`) and `clawback` (`:721-726`) exist; no "hunting lease" or "payment band" entry |
| Table and text views | yes | yes | partial | Captioned tables `land-desk.tsx:455-490`, `:548-620`; lease list `:493-545` |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- **No Enterprises tab.** The whole land-enterprise slice - enrollments, duties, bands, previews, enrolled acres - is built and shipped to the client (`protocol.ts:1974-1987`) but only its length is shown on the Office land tab (`office-dialog.tsx:421-441`).
- **The enrollment dialog is a generic form.** `enroll_land_enterprise` exposes kind options, a free field choice and a bare acres number (`action-fields.ts:924-933`); no payment band, restriction summary, duty dates, clawback terms or live annual payment appears before Confirm.
- **Acres is not bounded by the field.** The field is `{ kind: 'number', min: 1 }` (`action-fields.ts:932`), not 1..eligible acres, and no `enrolledAcresByField` is consulted.
- **Duty acknowledgement is unreachable.** `honour_land_enterprise_duty` is a registry tool (`land-enterprises.ts:97-124`); no catalog verb, no calendar row, no reminder beyond a generic alert.
- **Termination has no preview.** `terminate_land_enterprise` is a tool (`land-enterprises.ts:67-92`) and the clawback is already projected (`protocol.ts:1960-1964`), but no dialog shows the amount or cash available before the act.
- **No payment history or NAV attribution.** A student cannot see when the annual payment posts or whether it is counted once.
- **No opportunity-cost comparison.** The crop contribution of the same acres is what makes the choice a decision, and it is absent.
- **Missing values default to zero.** The desk builder fills absent payment, clawback and acre values with 0 (`observation.ts:1901-1958`), so a missing band would read "$0" rather than "not published" unless the UI re-checks the raw field.
- **The restriction is invisible at the parcel.** Easement rows show kind, acres, width and obligations (`land-desk.tsx:548-620`), not "these acres stopped cropping" or the hunting-lease exception.
- **Lease deadlines are conflated with enterprise duties.** The "Lease obligations" strip counts land-kind deadlines (`land-desk.tsx:163-180`, `:663-685`), which mixes pasture-lease dates with conservation duties.
- **No suggestion card.** Nothing proposes an eligible field, a duty due soon, or a payment that beats cropping.

## Proposed UX

- **Land desk gets an Enterprises tab beside Parcels/Leases/Easements/Auctions**, not a new desk. The tab opens with one summary strip: enrolled acres, annual payments, duties due, clawback at risk.
- **Offers list:** one row per kind: "Conservation easement - $65/acre/yr - no cropping on enrolled acres - duty day 120 - early exit repays a share", "Hunting lease - $25/acre/yr - cropping allowed - duty day 90". An ineligible kind is disabled with "This field is already enrolled" or "No eligible field".
- **Parcel card gains an enterprise line:** "Field 7 - 120 ac - 80 enrolled (easement), 40 croppable - $5,200/yr - duty due day 120" with the one enabling verb.
- **Enrollment dialog:** kind picker with band and restriction summary, field picker, an acres slider 1..eligible with a text field, "payment: $5,200/yr" updating live, "restricted acres: 80 of 120 - these stop cropping", duty dates and clawback terms, then Review with the crop contribution foregone (labelled estimate).
- **Duty calendar:** one row per duty with due date, acknowledged state, consequence ("missed: clawback $2,400"), and an "Acknowledge" button that confirms before posting.
- **Termination dialog:** clawback amount, reason, cash available, and a "let it expire" alternative with the expiry day.
- **Payment history:** rows of year, date, amount, ledger line, and "counted once in cash and NAV" with the NAV line's basis.
- **Primary flow:** Land -> Enterprises -> read offer -> enroll -> duty due -> acknowledge -> payment posts -> compare -> terminate or expire.

## Data and server needs

- Render the existing `LandEnterpriseDeskView` (`protocol.ts:1974-1987`) in the Land desk; no new engine read is needed for bands, duties, clawback or enrolled acres.
- Add catalog verbs over `honour_land_enterprise_duty` and `terminate_land_enterprise` with curated fields, and extend the enrollment verb's fields with a bounded acres input fed by `enrolledAcresByField`.
- Project the annual payment schedule and posted ledger lines so the history is engine truth, not a client reconstruction.
- Project the NAV bucket for land-enterprise payments, or an explicit "NAV attribution not published" state.
- Stop defaulting absent money fields to 0 in the desk builder (`observation.ts:1901-1958`); keep them absent so the UI can say "not published".
- Project a crop-contribution estimate per field for the comparison, clearly labelled as an estimate.
- Keep the payment band's internal negotiation or future schedule out of the UI; show only the published per-acre band.

## Accessibility

- Keyboard: map -> Land desk -> Enterprises tab -> offer row -> enrollment dialog -> acres -> Review -> Confirm; focus trapped and restored (`action-dialog.tsx:215-228`).
- Enrollment, duty and clawback states carry an icon and a word, never colour alone.
- Units always: acres, $/acre, $ and days, with tabular figures for money.
- The duty calendar has a text-list view and the comparison a table toggle.
- The acres slider has a text input beside it and an accessible name that includes its value and unit.
- At 360 px the dialog and calendar fit one column with 44 px targets; the existing tables scroll inside their card (`land-desk.tsx:455-490`).
- Reduced motion removes the payment count-up; the settled amount remains. Sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** land can be owned or rented, and a contract has terms.
- **Likely misconception:** "An enrollment is free money and I can still crop the acres." The dialog must state the restriction before Confirm, and the duty calendar must show the obligations.
- **First success:** the first annual payment posted with a clean duty record.
- **Teaching order:** read the offer, enroll, honour a duty, see the payment, compare with cropping, terminate or expire.
- **Safe practice:** practice mode with one field; the enrollment is previewed; a termination shows the clawback before Confirm.

## Usability risks

- **Partial-acre restriction surprises the player** - prevention: the dialog names exactly which acres leave production and the parcel card marks them; recovery: the compare view shows the alternative.
- **A duty is missed silently** - prevention: the calendar, an inbox reminder and a countdown; recovery: the clawback preview and the next valid action.
- **The payment is double-counted in NAV** - prevention: the payment history says "counted once" and the NAV line shows its basis; recovery: an honest unavailable state if the engine cannot attribute it.
- **A hunting lease is assumed to stop cropping** - prevention: each kind carries its own restriction summary; recovery: the parcel card shows the actual use.
- **A missing payment band reads as $0** - prevention: an unpublished band shows "band not published", never $0; recovery: the payment history lists posted amounts with dates.
- **Terminate is disabled with no visible reason** - prevention: it names the blocking duty or the clawback on its face; recovery: the duty calendar row is one click from the action.

## Emotional experience and pacing

- **Before:** possibility - the land can earn without a plough.
- **During:** careful reading - terms, dates, acres.
- **After:** relief when the payment posts; unease when a duty or clawback appears.
- **Peak and ending:** the peak is a clean annual payment; the ending is the season recap with the land income and the acres that stayed wild. Remove the feeling of fine print: the terms should be readable in one screen.

## Juice and feedback moments

- **Enrollment posts** (level 2): the parcel card marks its use and the annual payment line settles; reduced motion: static card; sound: a warm paper stamp, opt-in.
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
- [ ] The enrollment dialog states the payment, the restricted acres, the duties and the clawback before Confirm.
- [ ] A conservation easement stops cropping on the enrolled acres and a hunting lease does not.
- [ ] Every duty has a due date, an acknowledgement state and a consequence.
- [ ] Termination previews the clawback and the cash available.
- [ ] The payment appears once in cash and NAV, and the history says so.
- [ ] The opportunity-cost comparison labels its crop estimate.
- [ ] Any value the engine does not publish - a future payment, a NAV attribution - shows an honest unavailable state.
- [ ] No raw tool name, JSON or enterprise id appears on the enrollment dialog; kinds and fields are labelled choices.
- [ ] Acres is a bounded whole number with its unit and default, and the annual payment updates from it.
- [ ] An ineligible kind is disabled with its reason, and a missing payment band reads "not published", never $0.
- [ ] The review shows payment, restricted acres, duties, clawback and foregone crop before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px both dialogs have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the parcel card.

## Core dependencies (out of scope)

- Land enterprise kinds, payment bands, restriction flags, duty breach detection and clawback are engine rules (`land-enterprises.ts`); the UI displays their results.
- The annual payment schedule, expiry sweep and cash posting are engine authority.
- Field use, agronomy gating on enrolled acres and NAV treatment are engine rules.
- If the engine does not publish a NAV bucket for the payment or a future band, the UI shows an honest unavailable state rather than a UI estimate.
