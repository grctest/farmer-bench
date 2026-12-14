# Conservation easement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-10-conservation-easement.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - enrollment, duty acknowledgment, early termination with a clawback and a NAV bucket all exist in the engine with real published bands, but the dashboard shows the easement only as a generic records entry and never as a contract with a clawback meter, duty checklist or acres-removed indicator.

## What the prompt asks for

- Enrollment as a clear contract: which acres, how many, what rate, what term, what duties, what clawback.
- Enrolled acreage visibly leaving production everywhere - field cards, planting pickers, work orders - not just in one report.
- The annual amount paid once, on the documented day, from acres and rate.
- Duties as a checklist the player can complete, not a surprise notice.
- Early exit and clawback previewed before signing and again before exiting.
- Honest NAV: easement income and removed crop value both visible.
- Guided surfaces: a Conservation card in Holdings, an easement tab per parcel, a payment inbox card and a duty reminder.
- Manual: Programs tools (enroll, terminate, file) with a parcel picker.
- An AI trace of the enroll/exit decision, the payment and the duty notices.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See the easement as a contract | no | partial | no | Land desk Easements table shows id/kind/acres/width/expires/obligations (`land-desk.tsx:490-561`); land-enterprise enrollments are kind `enrollment` and match no desk regex (`records.ts:178-245`, `land-desk.tsx:20-21`) |
| Enroll with rate and term | no | partial | no | One catalog chore "Enroll an easement" (`action-catalog.ts:901-906`) opens `enroll_land_enterprise` (`land-enterprises.ts:25-70`); bands, term and clawback share exist engine-side (`land-enterprises.ts:63-140`) |
| Clawback preview before signing | no | no | no | `clawbackPreviews` are computed in the status view (`land-enterprises.ts:697-724`) but never rendered; enroll returns only the payment |
| Clawback preview before exit | no | partial | no | `terminate_land_enterprise` returns clawback previews (`land-enterprises.ts:90-110`); the confirm dialog shows them only as flattened detail rows (`action-dialog.tsx:249-330`) |
| Acres removed shown everywhere | no | no | no | Field observation omits `enrolledAcres` (`observe-views.ts:2732-2870`); Holdings has no Land section (`holdings-card.tsx:248-340`); the planter still lists the field (`entity-choices.ts:29-65`) though the engine gates it (`agronomy.ts:1221`) |
| Duties as a checklist | no | partial | no | `honour_land_enterprise_duty` exists (`land-enterprises.ts:112-125`); no checklist, status chip or reminder card in the UI |
| Payment posted once on the day | no | partial | no | Payment is booked at enrollment (`land-enterprises.ts:224-244`); the ledger and cash update but no inbox or payment calendar card exists |
| NAV bucket visible | no | partial | no | `landEnterpriseNavBucket` exists (`land-enterprises.ts:726-745`); finance desk buckets come from records (`finance-plan.ts:441-490`), not from this view |
| Duplicate enrollment refused with a link | no | no | no | The engine returns `PRECONDITION_FAILED` (`land-enterprises.ts:198-210`); `explainCode` has no mapping (`language.ts:3-38`) |
| AI trace of enroll, payment, duties | no | no | partial | Trace groups tool names and error codes per round (`decision-trace-panel.tsx:60-120`) |

Legend: yes = supported end to end; partial = reachable but unshaped; no = not represented.

## Gaps

- The easement contract is effectively invisible. Enrollments live in `extendedSystems.landEnterprises.enrollments` and appear in the generic Records dialog as an `enrollment` row, but neither the Land desk (`land-desk.tsx:20-21`) nor the Programs desk (`programs-desk.tsx:29-32`) matches that kind; the Easements card only lists records already typed as easements.
- No contract card: no acres, rate, annual amount, start and end dates, duty chips or clawback meter in one place.
- No acres-removed indicator. `croppingAcresForLandEnterprise` (`land-enterprises.ts:40-46`) and `enrolledAcres` are engine-only; the field card and map still show the full acres, and the planting picker does not explain a missing parcel.
- No duty checklist or reminder. A missed duty posts a clawback in the Night pass (`land-enterprises.ts:500-600`), arriving as a fine the player did not see coming.
- No payment calendar or history; the payment is a silent cash change at enrollment.
- No exit dialog: terminating is a raw tool call; Cancel is not the default because no dialog exists.
- No parcel picker for unheld parcels; the enroll form's field selector is generic (`entity-options.ts:46-140`).
- `PRECONDITION_FAILED`, `RECORD_CAP_EXCEEDED` and the breach notice have no plain-language mapping or next step (`language.ts:3-38`).

## Proposed UX

- **Conservation card** in Holdings (and a Land section): active easements with acres, annual amount, term end and a duty status chip. Empty state: "No conservation easements. Owned parcels with eligible acres are listed here."
- **Easement tab** on each eligible parcel: rate, eligible acres, annual amount, term, duties, payment day, and a clawback meter that reads "$4,800 would be repaid today" with a text value.
- **Enrollment confirm**: annual income over the term, total value, opportunity cost of cropping those acres, and the year-one exit cost beside the term income - each projected number labelled as an estimate, the rate as settled.
- **Acres-removed indicator** on the field card and map: "35 ac in easement, 205 ac croppable", with enrolled acres greyed on the map and a reason chip in the planting picker that links to the contract.
- **Duty checklist**: each duty as a row with due date written out ("March 1, 2027"), days remaining, status chip (done / due / at risk) and a "Mow" or "Plant" action; never red panic, amber at most.
- **Payment calendar**: next payment date and amount plus posted history, linked from the inbox card.
- **Exit dialog**: the exact clawback, restored acres, crops that could follow, with Cancel as the default and "Exit anyway" as a secondary.
- **Refusal cards** with next steps: "These acres are already enrolled" -> "View the existing contract"; "The easement runs to 2031; exiting now would repay 60% of payments received" -> "Keep the easement" / "Exit anyway"; "Cover was mowed during the nesting window" -> "View notice" / "Restore cover".
- Primary flow: notice eligible acres -> read the contract -> enroll with preview -> complete duties -> receive the payment -> review, renew or exit.

## Data and server needs

- A `LandEnterpriseStatusView` projection on `TurnContext` (enrollments, bands, clawback previews, enrolled acres by field) instead of tool-only data (`land-enterprises.ts:697-724`).
- `enrolledAcres` and `croppableAcres` on the field observation (`observe-views.ts:2732-2870`), plus `enterpriseUse` so the map can grey the acres.
- An enrollment record whose kind matches the Land and Programs desk regexes, or a dedicated desk view; today `enrollment` matches neither (`land-desk.tsx:20-21`, `programs-desk.tsx:29-32`).
- A clawback preview in the enrollment dry-run payload; enroll returns only `annualPaymentCents` and the enrollment (`land-enterprises.ts:224-260`).
- A duty reminder deadline carrying the duty code and the honouring tool, with an `enablingAction` prefill (`evidence-lists.tsx:241-270`).
- Payment inbox entries and a NAV bucket line from `landEnterpriseNavBucket` (`land-enterprises.ts:726-745`).
- Parcel/field options for unheld parcels in `entity-options.ts`.
- Trace events naming the easement decision, the payment and the duty notice (`decision-trace.ts:1-120`).

## Accessibility

- Dates are written out ("March 1, 2027") and also shown as days remaining; money uses tabular figures with a currency unit.
- The clawback meter has a text value; the duty checklist is keyboard-operable and each status is announced.
- Colour is never the only signal for a duty: word chip plus icon.
- Reduced motion stops any payment celebration; the payment amount appears final.
- Focus returns to the contract card after the exit dialog closes, and Cancel is the default button.

## Player mental model and learnability

- **Prerequisites:** the student knows a parcel has acres, that cropped acres earn money, and that land can be owned.
- **Likely misconception:** an easement is free money. The contract card shows duties, the payment day and the clawback meter next to the annual amount.
- **First success:** read the rate on one parcel, enroll it, complete one duty and receive one payment in the inbox.
- **Teaching order:** eligible acres and rate, the contract terms, enrollment, annual duties, the payment, then early exit and clawback.
- **Safe practice:** the exit dialog opens with Cancel as the default, and a refused enrollment leaves the parcel untouched.

## Usability risks

- **Forgetting enrolled acres are still owned but not croppable** - prevention: the field card reads "35 ac in easement, 205 ac croppable"; recovery: the planting picker explains why the parcel is missing and points to the contract.
- **Signing without seeing the clawback** - prevention: the preview shows the year-one exit cost beside the term income; recovery: the contract card keeps the clawback meter visible all year.
- **Missing a duty deadline** - prevention: a duty reminder lands in the plan queue with days remaining; recovery: the checklist shows the mow or plant action and the compliance-notice path.
- **Reading the annual amount as guaranteed forever** - prevention: the term end date sits beside the amount; recovery: the renew-or-release choice is explained at term.

## Emotional experience and pacing

- **Before:** quiet interest in a payment that asks something of you.
- **During:** mild responsibility - the duty checklist and the nesting window keep you honest.
- **After:** satisfaction at a posted payment and a NAV bucket that moved for the right reason.
- **Peak and ending:** the first payment is the peak; the yearly review - renew or exit - is the ending. Remove the fear that signing is a trap.

## Juice and feedback moments

- **Enrollment confirm** (level 1): the contract card flips from available to active and the croppable acres number drops; reduced motion: instant state change; sound: none.
- **Payment posted** (level 2): the inbox card shows the amount and the ledger line settles; reduced motion: static amount; sound: soft chime, opt-in.
- **Duty at risk** (level 1): the checklist chip turns amber with days left, never red panic; reduced motion: same; sound: none.

## Open questions

- Is one enrolled parcel enough to teach the trade-off, or does stacking with CRP need to appear in the tutorial?
- Do students understand NAV well enough for the easement bucket to mean anything, or does it need its own explainer?
- Should the payment day be fixed by the program or chosen by the player at enrollment?

## Acceptance criteria

- [ ] A student can enroll acreage and receive a payment without reading JSON or a tool name.
- [ ] Enrolled acres disappear from planting and harvest choices.
- [ ] The annual payment preview and the clawback are shown before signing and before exiting.
- [ ] A duplicate enrollment is refused with a reason.
- [ ] Duties are listed with deadlines and a way to complete them.
- [ ] The payment posts once and appears in the inbox and ledger.
- [ ] Exiting early restores the acres and debits the published share once.
- [ ] The AI trace shows the enrollment choice, the payment and the duty response.

## Core dependencies (out of scope)

- The exact annual rate, duty day, term, early-exit clawback share and NAV bucket are engine/catalog rules (`land-enterprises.ts:63-140`).
- Payment posting happens in the engine's enrollment and Night settlement; the UI displays it.
- Whether stacked conservation programs are allowed on separate acres is engine policy.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The easement contract is effectively invisible. Enrollments live in `extendedSystems.landEnterprises.enrollments` and appear in the generic Records dialog as an `enrollment` row, but neither the Land desk (`land-desk.tsx:20-21`) nor the Programs desk (`programs-desk.tsx:29-32`) matches that kind; the Easements card only lists records already typed as easements. - still open
  - No contract card: no acres, rate, annual amount, start and end dates, duty chips or clawback meter in one place. - still open
  - No acres-removed indicator. `croppingAcresForLandEnterprise` (`land-enterprises.ts:40-46`) and `enrolledAcres` are engine-only; the field card and map still show the full acres, and the planting picker does not explain a missing parcel. - still open
  - No duty checklist or reminder. A missed duty posts a clawback in the Night pass (`land-enterprises.ts:500-600`), arriving as a fine the player did not see coming. - still open
  - No payment calendar or history; the payment is a silent cash change at enrollment. - still open
  - No exit dialog: terminating is a raw tool call; Cancel is not the default because no dialog exists. - still open
  - No parcel picker for unheld parcels; the enroll form's field selector is generic (`entity-options.ts:46-140`). - still open
  - `PRECONDITION_FAILED`, `RECORD_CAP_EXCEEDED` and the breach notice have no plain-language mapping or next step (`language.ts:3-38`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
