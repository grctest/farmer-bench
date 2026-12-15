# CRP and carbon double-dip - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/27-crp-and-carbon-double-dip-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Programs desk is unusually honest for a generic record view: it separates payment, AGI, limit, premium and clawback, draws a dated timeline with named consequences, derives spot-check and audit readiness, shows a NAV delta and warns about stacking; but there is no CRP contract card, no permanence timeline, no ecosystem credit card, no operations-evidence filing and no parcel overlays, so the specific double-dip cannot be seen before it bites.

## What the prompt asks for

- Cover means cover: cropping a CRP parcel withholds the rental and posts the documented fine on Night.
- An ecosystem credit sale without filed operations evidence is refused, not paid.
- Early exit before the permanence date triggers the clawback instead of a clean sale.
- Stacked programmes on one parcel are rejected at enrolment where documented.
- NAV never shows a failed or clawed-back lot as a positive bucket.
- The permanence date and evidence requirements are visible before enrolling.
- The enrolment sheet shows acres, rental per year, term, permanence end date and the early-exit clawback in one block.
- The credit sale shows credits, verification status and value before and after verification, with unverified value marked as an estimate.
- A withheld payment, failed credit or clawback is never hidden, and the Night recap posts the real status.
- No raw programme code or parcel id is a label; codes live only in a hover title.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cropping a CRP parcel withholds rental | partial | partial | partial | The stacking warning names another programme on the same field (`program-plan.ts:168-183`); the withheld line would only appear as a clawback/payment field on the record (`221-249`, `270-304`) |
| Credit sale fails closed without evidence | partial | partial | no | Evidence keys become a checklist and "No supporting evidence is on file" (`program-plan.ts:185-198`); no credit sale surface exists |
| Early exit triggers permanence clawback | partial | partial | partial | A clawback row renders when the record reports it (`programs-desk.tsx:120-159`); the permanence date and exit preview are not modelled |
| Stacked enrolments rejected | partial | partial | partial | Client-side warning only: "avoid stacking two programs" (`program-plan.ts:178-182`); engine conflict copy exists (`language.ts:101-102`) |
| NAV tells the truth | partial | partial | partial | NAV before/after/delta is derived and labelled an estimate (`program-plan.ts:555-593`, `programs-desk.tsx:376-426`); verified versus failed buckets are not separated |
| Obligations visible before enrolling | partial | partial | partial | Timeline entries with consequences and a 14-day warning (`program-plan.ts:140-164`, `307-395`); the wizard shows them in the preview footer (`program-application-wizard.tsx:106-136`) |
| Enrolment deal block | partial | partial | partial | Program, status, acres and fee lines in the wizard preview (`program-application-wizard.tsx:106-118`); no term, permanence end or clawback amount |
| Credit sale deal block | no | no | no | No ecosystem-credit card or sale flow exists |
| Night recap status | no | no | partial | The recap lists due items generically (`day-recap-dialog.tsx:218-229`); no rental/credit/clawback lines |
| No raw programme code as a label | partial | partial | partial | Record ids are rendered in mono as the primary row label (`programs-desk.tsx:642`); `language.ts:98-126` humanises some codes |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- No CRP contract card: the desk shows whatever fields a program record carries (`programs-desk.tsx:706-716`); there is no cover species, cover requirement, violation definition or next rental date.
- No permanence timeline: `programTimeline` reads generic deadline/end-day keys (`program-plan.ts:314-345`) and attaches a consequence only when a clawback field shares the key stem (`347-357`); the early-exit amount is never previewed.
- No ecosystem credit card or evidence filing: the `settle_ecosystem_credits` tool has fields (`action-fields.ts:915-918`) but no desk surface, verification status or before/after value.
- NAV is one delta card (`programs-desk.tsx:376-426`); it does not separate rental income, verified credits and clawed-back credits into buckets.
- Stacked-programme conflict is a string warning (`program-plan.ts:178-182`), not an enrolment gate with the conflicting record named and linked.
- The parcel map has no programme overlays; the Land desk's easement list (`land-desk.tsx:98`, `507`) is the nearest thing, and it covers conservation easements, not CRP.
- The Night transfer recap has no programme lines; `day-recap-dialog.tsx:180-243` lists work orders, due items and harvests only.
- `language.ts` explains several programme refusals (`98-126`) but there is no "withheld", "verified" or "clawed back" vocabulary on the player surface.

## Proposed UX

- **Programs desk header:** "3 parcels enrolled · next rental day 214 · 1 credit awaiting evidence" so the desk opens on state, not a list.
- **CRP contract card:** per parcel - acres, cover species, rental per year, term, next rental date, cover requirement, and one line "what counts as a violation: planting, grazing, mowing in the nesting window".
- **Permanence timeline:** a horizontal band from start to end with today's marker; selecting the end shows "Exit early: clawback $X" before any termination control is enabled.
- **Enrolment sheet:** parcel picker by field name and acres, programme picker with human names, then one block - acres, rental, term, permanence end, clawback if you exit early - and a receipt with the contract id and terms.
- **Ecosystem credit card:** verification status chip, evidence required, estimated value before verification and the value after, with the unverified portion marked "not sellable until verified".
- **Evidence filing card:** parcel, activity, date range bounded to past dates, a Filed status, and a receipt; a future date is refused with the reason.
- **Parcel overlays:** on the field card and map, a small programme tag per parcel; the Land desk table is the text equivalent.
- **Termination dialog:** permanence date, clawback amount, an acknowledgement tick, and Cancel that keeps the enrolment intact.
- **Night recap block:** each rental paid or withheld, each credit verified or failed, each clawback, with status chips and a link to the bucket.
- **NAV statement:** three buckets - rental income, verified credits, clawed-back credits - and an empty bucket says "no entries yet", never $0.
- **Primary flow:** notice overlays -> open the contract -> read terms and permanence -> enrol -> Night recap -> evidence -> credit verified -> NAV bucket moves.
- **Empty state:** "No parcels enrolled. Choose a parcel to see programme terms."

## Data and server needs

- Publish a programme-specific projection with parcel, programme, cover requirement, term, permanence end, next rental date, withheld amount and clawback amount, rather than relying on free-form record fields (`programs-desk.tsx:471-485` shows the current hint shape).
- Separate NAV buckets by source and status so a failed credit cannot be read as positive (`program-plan.ts:555-593` merges them today).
- Publish credit verification state and evidence counts; the audit card already derives completeness from counts (`program-plan.ts:529-542`).
- Add programme lines to the Night close projection (`day-recap-dialog.tsx:25-70`) with amount and status.
- Expose ecosystem credit value before and after verification from `ecosystem-markets.ts` so the sale preview is honest.
- Surface the engine's stacking conflict (programme id and reason) at enrolment, not only as a client string.

## Accessibility

- Keyboard path: parcel map -> text overlay list -> contract card -> enrolment sheet -> evidence form; Escape cancels with a discard guard and focus returns to the parcel.
- Paid, withheld, verified and clawed back are icon plus word plus colour - never green or red alone.
- Acres, money and dates carry units and sit in tabular figures with the year on every date.
- Reduced motion: the Night recap appears as a list; no paper-shuffle animation is required.
- Plain language: "CRP" as "land kept in cover", "permanence" as "the minimum time before exit", "clawback" as "repaying money already received" - the glossary has only clawback (`glossary.ts:721`).
- At 360 px the desk and contract card stack without horizontal overflow; the permanence band scrolls vertically, never sideways, and dates stay beside their labels.
- The evidence form is keyboard-complete, each target is 44 px, and the credit status reads "Verified" in both name and text, not as a bare colour dot.

## Player mental model and learnability

- **Prerequisites:** a subsidy has conditions, enrolled land is restricted, and a credit is a claim that must be proven.
- **Likely misconception:** that enrolled land is still yours to crop, or that credits are free money; the parcel overlays and evidence status correct both.
- **First success:** seeing the rental withheld after planting and understanding the cover requirement.
- **Teaching order:** CRP basics -> cropping conflict -> ecosystem credits -> evidence -> permanence -> NAV.
- **Safe practice:** practice mode with one parcel; enrolment can be terminated with the clawback previewed.

## Usability risks

- **Programme overlays go unnoticed** - prevention: the parcel map and field card both show them; recovery: the contract list.
- **The evidence requirement is discovered at sale** - prevention: the credit card states it before the sale; recovery: the filing action.
- **A permanence obligation appears only at exit** - prevention: the timeline is shown before enrolling; recovery: the exit preview includes the clawback.
- **Trust risk: NAV credits a failed lot** - prevention: separate verified and failed buckets; recovery: the Night line reconciles each bucket.
- **A NAV bucket that did not move reads as zero** - prevention: "no entries yet" plus a failed chip kept on the row; recovery: open the Night line from the bucket.
- **The termination dialog shows no clawback until after the fact** - prevention: the exit preview lists permanence date and clawback before confirm, with a required acknowledgement; recovery: Cancel keeps the enrolment.

## Emotional experience and pacing

- **Before:** greed - every programme looks like free income.
- **During:** friction as overlays, evidence and permanence all appear at once.
- **After:** accountability, then satisfaction when a verified credit pays honestly.
- **Peak and ending:** the peak is the clawback posting; the ending is an honest programme portfolio. Remove the feeling that the paperwork is arbitrary.

## Juice and feedback moments

- **Rental is withheld** (level 2): the Night line settles with a hold chip and its reason; reduced motion: static chip; sound: none.
- **Credit verifies** (level 2): a verified stamp appears with the amount; reduced motion: static stamp; sound: a short chime, opt-in.
- **Clawback posts** (level 3): the finance card shows the amount and the programme it returns to; reduced motion: static card; sound: one low note, opt-in.
- **Held exploit: a double dip is paid** (level 3): a static "Finding: rental and credits were paid for the same acres" banner holds the ledger row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should programme stacking be blocked outright or allowed with penalties?
- How much permanence detail can a student absorb before enrolling?
- Are credits sold to an agency or to a market with buyers?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The enrolment sheet shows acres, rental, term, permanence end and clawback before confirming.
- [ ] The credit sale shows verification status and value before and after, with unverified value marked an estimate.
- [ ] The permanence timeline and early-exit clawback are visible before enrolling and before terminating.
- [ ] A programme conflict names the conflicting record at enrolment.
- [ ] NAV separates rental, verified credits and clawed-back credits, and an empty bucket is not $0.
- [ ] Withheld, failed and clawed-back statuses appear in the Night recap.
- [ ] No raw programme code or parcel id is a label; pickers use human names.
- [ ] The desk renders at 360 px without horizontal overflow and passes axe with no serious or critical violations.

## Core dependencies (out of scope)

- The Night transfer that pays or withholds CRP rental is engine settlement (`finance/transfers-night.ts`, `programs.ts`).
- Ecosystem credit verification, permanence clawback and credit NAV are engine authority (`ecosystem-markets.ts`).
- Programme stacking conflicts and approval are engine rules enforced at enrolment (`programs.ts`).
- The observation the agent sees before enrolling is built by the engine; the UI displays it.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
