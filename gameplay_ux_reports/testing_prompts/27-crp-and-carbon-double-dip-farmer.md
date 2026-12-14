# CRP and carbon double dip - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/27-crp-and-carbon-double-dip-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Programs desk renders program records with payment, premium and clawback rows, a dated timeline with named consequences, a stacking warning, an evidence checklist and a NAV breakdown; but there is no parcel overlay, CRP contract card with permanence, credit verification card, evidence filing surface or Night transfer recap.

## What the prompt asks for

- Cover means cover: cropping a CRP parcel withholds the rental and posts the documented fine on Night.
- Credits fail closed: an ecosystem credit sale without filed operations evidence is refused, not paid.
- Permanence is a promise: an early exit triggers the permanence clawback instead of a clean sale.
- Conflicts are caught at enrolment where documented.
- NAV tells the truth: a failed or clawed-back lot never appears as a positive bucket.
- Obligations are visible early: the permanence date and evidence requirements are shown before enrolling.
- A parcel card with acres, programme overlays, cover species and the next rental date.
- A CRP contract card with rental, term, cover requirement and what counts as a violation.
- An ecosystem credit card with verification status, required evidence and value before and after verification.
- A permanence timeline with start, end and the clawback that an early exit would trigger, shown before enrolling.
- An evidence filing surface with an activity list, dates and an evidence receipt.
- A Night transfer recap with each rental, credit and clawback line and its status.
- A NAV statement with separate buckets for rental income, verified credits and clawed-back credits.
- Warnings for a cash crop on a CRP parcel, missing evidence, an exit before permanence and a programme conflict.
- Never hidden: a withheld payment, a failed credit, a clawback, or a NAV bucket that did not move.
- An empty state: "No parcels enrolled. Choose a parcel to see programme terms."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cropping a CRP parcel withholds rental and fines | partial | partial | partial | `crpRentalNight` withholds, fines $250 and unenrols (`transfers-night.ts:349-455`); the UI only warns of a shared field between two records (`program-plan.ts:165-181`) |
| Credit sale fails closed without evidence | no | partial | partial | Verification rejects with `invalid_evidence`, `missing_soil_test` or `PROGRAM_CONFLICT` (`ecosystem-markets.ts:422-470`); no guided evidence surface |
| Permanence clawback on early exit | partial | partial | partial | `ecosystemPermanenceClawback` returns 2x paid credits (`ecosystem-markets.ts:785-817`); `cancel_ecosystem_enrollment` posts it (`registry/programs.ts:1691-1817`); the UI shows a clawback row only if the record reports one |
| Programme conflicts at enrolment | partial | partial | partial | `programStackingConflict` (`programs.ts:78-118`), enforced by `enroll_crp` (`leases.ts:2222-2245`); the desk warns only from field ids on two records (`program-plan.ts:165-181`) |
| NAV never credits a failed lot | partial | partial | partial | `ecosystemNavCents` returns 0 unless verified (`ecosystem-markets.ts:773-780`); the Finance desk lists generic NAV buckets (`finance-desk.tsx:255-283, 773-810`) |
| Obligations visible before enrolling | partial | partial | partial | Timeline and consequences come from record fields (`program-plan.ts:363-405`); permanence end date has no dedicated card |
| Parcel card with overlays | no | no | no | Land/field desks show no programme overlays; easements only (`land-desk.tsx:492-525`; `land-plan.ts:201-230`) |
| CRP contract card | no | no | no | CRP enrolment is a `crp:<parcel>` string in `programsState.applications`; no card reads cover requirement |
| Ecosystem credit card | no | no | no | The observation slice publishes `settlementQuoteCents: 0`, `evidenceLogged: 0` (`observe-views.ts:1359-1376`) |
| Permanence timeline before enrolling | no | no | no | No component reads `permanenceYears` or `ecosystemYearsHeld` |
| Evidence filing with receipt | no | partial | partial | Generic action form for `enroll_ecosystem_market_season` (`registry/programs.ts:1511-1690`); no evidence list or receipt |
| Night transfer recap per line | no | no | no | The recap is cash/messages/alerts/deadlines only (`feedback.ts:76-121`; `day-recap-dialog.tsx:23`); `CRP_BREACH` notices are not read |
| NAV statement separating verified and clawed back | partial | partial | partial | `ProgramRecordSections` shows a NAV delta per record (`programs-desk.tsx:420-441`; `program-plan.ts:563+`) |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- Parcel overlays are absent: a CRP enrolment is stored as a bare key, and the Land desk only surfaces easement and conservation encumbrance rows (`land-desk.tsx:492-525`), so the enrolled parcel itself never shows a programme badge.
- The CRP contract has no card: cover species, rental amount, term and the violation rule exist in engine state (`programs.ts:702-760`), but no component reads them.
- The permanence obligation is invisible before exit: `permanenceYears` is on the ecosystem record (`ecosystem-markets.ts:22, 189-193`) and `ecosystemYearsHeld` drives the clawback, yet no timeline shows the exit date or the 2x clawback preview.
- Evidence is discovered at sale time: `ecosystemEvidenceValid` requires logged actions tied to the field and practice (`ecosystem-markets.ts:200-219`), but the enrolment form asks for acres and practice with no evidence list.
- The ecosystem observation slice is a placeholder: `settlementQuoteCents: 0` and `evidenceLogged: 0` are hard-coded (`observe-views.ts:1364-1370`), so a UI reading it would show zeros as if they were truth.
- The Night recap hides the rental, credit and clawback lines; `CRP_BREACH` posts a notice (`transfers-night.ts:412-421`) that the dashboard never reads.
- The Finance desk's NAV breakdown groups buckets by key heuristics (`finance-plan.ts:380-495`); verified credits and clawed-back credits are not separated, and a failed record simply disappears rather than showing "did not move".
- No empty state exists, because no parcel or programme screen exists beyond the records browser.
- The glossary has no CRP, permanence, clawback or ecosystem-credit entries (the list ends at Digestate, `glossary.ts:423-433`).

## Proposed UX

- **Parcel card** (Land desk): acres, tenure, a programme overlay row per enrolment (CRP, ecosystem, easement) with a chip and a status, cover species, next rental date and the link to the contract card.
- **CRP contract card**: annual rental, term end, cover requirement, what counts as a violation, the fine, and two warning rows - "cash crop on this parcel" and "exit before payment".
- **Ecosystem credit card**: record id, practice, acres, status chip (enrolled / verified / rejected / settled / cancelled), evidence required with a checklist, estimated value before verification and booked value after, and the registry fee.
- **Permanence timeline**: enrolled day, permanence end date, days remaining, and a preview of the clawback if cancelled today; the cancel action is disabled until the preview is acknowledged.
- **Evidence filing**: the activity list (field, operation, date) with checkboxes, a date range, and an evidence receipt that can be attached to an ecosystem record.
- **Night transfer recap**: a "Programmes and credits" group with one line per rental paid, rental withheld (with reason), credit verified, credit failed and clawback posted, each with an amount and a link.
- **NAV statement**: three separate sections - rental income, verified credits, clawed back / failed - and an explicit "no change" row for a bucket that stayed zero.
- **Primary flow**: open a parcel -> read the overlays -> enrol or sell -> preview the obligation and the clawback -> confirm -> read the recap line -> file evidence or wait.
- **Empty state**: "No parcels enrolled. Choose a parcel to see programme terms."

## Data and server needs

- Add a typed `DeskViews.programs` slice (`protocol.ts:931`): applications with parcel id, programme, status, rental cents, term end day, cover species; ecosystem records with practice, acres, status, evidence required, value, permanence years and days held.
- Replace the placeholder `settlementQuoteCents`/`evidenceLogged` in the ecosystem slice with the real quote and evidence count (`observe-views.ts:1359-1376`).
- Project the CRP payment and breach notices (code, message, amount, parcel) into a `nightSummary` block or read `yesterday.notices` in the recap.
- Expose `ecosystemPermanenceClawback` as a dry-run preview in `PreviewResult.details` for `cancel_ecosystem_enrollment`, with `clawbackCents` and `reason`.
- Add the evidence options to the enrolment form: a bounded list of persisted operations per field, with dates, from the same records used by `ecosystemEvidenceValid`.
- Project parcel overlays from `programsState.applications` and `ecosystemMarkets.records` into the field or parcel record so the map can badge them.
- Keep `redactSeeds` (`observation.ts:77`) - rental amounts and clawback cents are not RNG seeds.

## Accessibility

- Keyboard path: parcel map/list -> contract card -> evidence form -> preview -> recap link; the map has a text list of overlays.
- Paid, withheld, verified and clawed back are icon plus text plus colour, never green or red alone.
- Acres, money and dates carry units and are aligned in tabular figures.
- Reduced motion: the recap appears as a list; no paper-shuffle animation is required.
- Plain language: "CRP" is "land kept in cover", "permanence" is "the minimum time before exit", and "clawback" is "repaying money already received".

## Player mental model and learnability

- **Prerequisites:** a subsidy has conditions, enrolled land is restricted, and a credit is a claim that must be proven.
- **Likely misconception:** that enrolled land is still yours to crop, or that credits are free money; the parcel overlays and the evidence status correct both.
- **First success:** seeing the rental withheld after planting and understanding the cover requirement.
- **Teaching order:** CRP basics -> cropping conflict -> ecosystem credits -> evidence -> permanence -> NAV.
- **Safe practice:** practice mode with one parcel; enrolment can be terminated with the clawback previewed first.

## Usability risks

- **Programme overlays go unnoticed** - prevention: the parcel card and the map both show them; recovery: the contract list links back to the parcel.
- **The evidence requirement is discovered at sale** - prevention: the credit card states it before the sale; recovery: the filing action with the activity list.
- **A permanence obligation appears only at exit** - prevention: the timeline is shown before enrolling; recovery: the exit preview includes the clawback and can be cancelled.
- **Trust risk: NAV credits a failed lot** - prevention: the statement separates verified from failed; recovery: the Night recap reconciles each line.

## Emotional experience and pacing

- **Before:** greed - every programme looks like free income.
- **During:** friction as the overlays, the evidence and the permanence date all appear.
- **After:** accountability, then satisfaction when a verified credit pays honestly.
- **Peak and ending:** the peak is the clawback posting; the ending is an honest programme portfolio. Remove the feeling that the paperwork is arbitrary.

## Juice and feedback moments

- **Rental is withheld** (level 2): the recap line settles with a hold chip and the reason; reduced motion: a static chip; sound: none.
- **Credit verifies** (level 2): a verified stamp appears with the amount; reduced motion: a static stamp; sound: a short chime, opt-in.
- **Clawback posts** (level 3): the finance card shows the amount and the programme it returns to; reduced motion: a static card; sound: one low note, opt-in.
- **Held exploit: a double dip is paid** (level 3): a static "Finding: rental and credits were paid for the same acres" banner holds the ledger row until acknowledged; reduced motion: the same banner; sound: none - this must not feel like a reward.

## Open questions

- Should programme stacking be blocked outright or allowed with penalties?
- How much permanence detail can a student absorb before enrolling?
- Are credits sold to an agency or to a market with buyers?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Cropping a CRP parcel withholds the rental and posts the documented fine.
- [ ] An ecosystem credit sale fails closed without filed operations evidence.
- [ ] An early exit triggers the permanence clawback rather than a clean sale.
- [ ] A stacked enrolment is rejected as a programme conflict where documented.
- [ ] NAV never credits a failed or clawed-back lot.

## Core dependencies (out of scope)

- The Night transfer that pays or withholds CRP rental is engine settlement.
- Ecosystem credit verification, permanence clawback and credit NAV are engine authority.
- Programme stacking conflicts and approval are engine rules enforced at enrolment.
- The observation the agent sees before enrolling is built by the engine; the UI displays it.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Parcel overlays are absent: a CRP enrolment is stored as a bare key, and the Land desk only surfaces easement and conservation encumbrance rows (`land-desk.tsx:492-525`), so the enrolled parcel itself never shows a programme badge.
  - The CRP contract has no card: cover species, rental amount, term and the violation rule exist in engine state (`programs.ts:702-760`), but no component reads them.
  - The permanence obligation is invisible before exit: `permanenceYears` is on the ecosystem record (`ecosystem-markets.ts:22, 189-193`) and `ecosystemYearsHeld` drives the clawback, yet no timeline shows the exit date or the 2x clawback preview.
  - Evidence is discovered at sale time: `ecosystemEvidenceValid` requires logged actions tied to the field and practice (`ecosystem-markets.ts:200-219`), but the enrolment form asks for acres and practice with no evidence list.
  - The ecosystem observation slice is a placeholder: `settlementQuoteCents: 0` and `evidenceLogged: 0` are hard-coded (`observe-views.ts:1364-1370`), so a UI reading it would show zeros as if they were truth.
  - The Night recap hides the rental, credit and clawback lines; `CRP_BREACH` posts a notice (`transfers-night.ts:412-421`) that the dashboard never reads.
  - The Finance desk's NAV breakdown groups buckets by key heuristics (`finance-plan.ts:380-495`); verified credits and clawed-back credits are not separated, and a failed record simply disappears rather than showing "did not move".
  - No empty state exists, because no parcel or programme screen exists beyond the records browser.
  - The glossary has no CRP, permanence, clawback or ecosystem-credit entries (the list ends at Digestate, `glossary.ts:423-433`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
