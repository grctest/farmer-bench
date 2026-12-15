# Certified-organic + ecosystem-services farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/09-certified-organic-ecosystem-farmer.md`. Focus: the Guided Farm experience of turning compliance and practice records into premiums and credit payments over a full season.

## Player fantasy

You farm by the rulebook and make the rulebook pay. Every field has a paper trail, every practice has a reason, and the premium at the elevator and the credit cheque at the end of the season exist because you kept the records honest. The fantasy is a clean audit and a payment that arrives because nothing was fudged - compliance as a craft, not a chore.

## Goals

- **See where you stand**: transition days, whether a certification is reachable this run, record gaps, credit status, program conflicts and every deadline on one wall.
- **Certify**: apply for a certification, understand the transition (organic transitional versus multi-year organic), pass the audit, and earn the premium it promises.
- **Keep records**: file every practice, let completed work orders log themselves, and know which evidence an inspector will accept.
- **Sell certified**: get the premium only for eligible crops with complete records, at every outlet.
- **Earn ecosystem credits**: enroll eligible fields and practices, verify, settle, and live with measurement uncertainty, permanence clawbacks and expiry.
- **Use programs**: apply for grants, file acreage reports, close required documents, and avoid stacking the same practice in two programs.
- **Close the loop**: reconcile certification fees, record labour, registry fees, premiums, credits, program payments and clawbacks to cash and NAV.

## Where it appears

- **Guided Farm:** the Programs desk, the Certification desk, the Ecosystem desk and the Journal deadline wall; a field card with practice badges; suggestion cards ("Your audit is in 5 days and 2 records are missing"); journal and inbox results.
- **Manual:** the compliance and information tool group (certifications, records, ecosystem markets, programs, filings) with schema-driven forms - brief here.
- **AI cockpit:** a compliance view of the calls made, the state deltas and any rejected call with its code - brief here.

## Core loop

1. **Notice** the deadline wall and the desk cards: a transition countdown, a record gap, a credit ready to verify, a stacking conflict.
2. **Choose** one honest next action: file the missing record, apply, audit, enroll, verify, settle, file the report.
3. **Confirm** after a preview of the fee, the commitment, the expected premium or payment, and the clawback risk.
4. **See** the result: coverage rises, the premium line posts, the credit settles, the deadline clears, the journal records it.
5. **Plan** the next cycle - the next audit window, the next credit verification - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read status | Certification and Ecosystem desks | - | Shows transition days, unreachable-this-run flags, record gaps, credit status, conflicts and deadlines |
| Apply for certification | Certification desk > Apply | Certification, acres, crops | Opens the transition clock and the audit window |
| Log a practice record | Records drawer > File entry | Actor, action, target, note | Adds inspector-visible evidence; coverage moves |
| Pass the audit | Certification card > Audit | - | Settles the certification result: pass, finding or suspension |
| Sell certified | Grain sale wizard | Lot, outlet | Pays the premium only for eligible lots with complete records |
| Enroll in a market | Ecosystem desk > Enroll | Market, field, practice | Binds field evidence to the market; pays the registry fee |
| Verify credits | Ecosystem card > Verify | Enrollment | Measures the practice and sets the credit estimate |
| Settle credits | Ecosystem card > Settle | Enrollment | Posts the payment once; NAV carries the rest |
| Cancel an enrollment | Ecosystem card > Cancel | Enrollment | Ends it and states the clawback before confirming |
| Apply for a program | Programs desk > Apply | Program, acres | Starts eligibility; a conflicting program is refused |
| File an acreage report | Programs desk > File | Program, acres | Keeps the program current |
| Close program documents | Program card > Documents | Document | Clears the required-document gate |
| File an acreage report (detail) | Programs desk > File | Program picker with the deadline; acres bounded 0 to planted acres and pre-filled from field records; report year defaulting to the current year | Keeps the program current; an acreage above the planted total is explained inline, never silently accepted |

## Screens and panels

- **Certification card:** status, transition countdown in days, an "unreachable this run" flag with the reason, audit date, record requirements and the premium it would pay.
- **Records ledger:** entries by day with a source chip (filed by you or recorded automatically), coverage by category, and the gap between work completed and evidence filed.
- **Ecosystem market cards:** annual versus seasonal, enrolled fields, verification status, estimated versus settled credit, clawback exposure and expiry date.
- **Deadline wall:** every requirement as a row with a due date, a countdown, an owner and an enabling action.
- **Program cards:** eligibility, payment day, required documents, and a stacking-conflict badge before you apply.
- **Sale premium line:** the certified premium shown separately from the base price, with the reason it did or did not apply.
- **Season reconciliation:** fees, premiums, credits, program payments and clawbacks by line, ending on NAV.
- **Empty state:** "No certification yet. Start with a records habit; the Certification desk explains the transition before you apply."

## Feedback and consequences

- **Before commitment:** the application fee, the transition length, the expected premium, the registry fee, the payment window, and the clawback if you leave early.
- **After commitment:** journal lines in plain language, an inbox result linked to the certification or enrollment, and cash or receivable deltas.
- **Warnings:** audit window, record gap, credit expiry, clawback exposure, stacking conflict, acreage-report deadline.
- **Never hide:** that a premium is unreachable this season, that a record was machine-filed rather than filed by you, or that a credit could be clawed back.
- **The deal is visible before commitment:** the Review step restates the fee, the transition or verification length, the expected premium or payment range (labelled an estimate), the payment window and the clawback if you leave early.
- **In-dialog receipt:** applying, verifying or settling ends with a receipt in the dialog - seal, the program or certification line, cash or receivable posted, the next deadline, and "Do another" - not just a journal line.

## Progression and unlocks

- **New player:** one program and one deadline; filing a record and watching coverage move.
- **Early:** the certification path, with the transition explained before the fee is paid.
- **Mid game:** ecosystem enrollment, a second market, and program documents.
- **Later:** multi-year certification, stacked-but-compatible programs, and a full audit history.

## Failure and recovery

- "Organic certification needs a multi-year transition. You are on day 214 with 96 days left - it cannot finish this season." -> Keep records and plan next season.
- "Your audit is in 5 days and 3 required records are missing." -> The records drawer lists exactly which.
- "This practice is already enrolled in another program." -> The program card shows the conflict and the compatible alternative.
- "Leaving this market early triggers a clawback of the credits already paid." -> Stay, or confirm the clawback knowingly.
- "This sale cannot pay the certified premium: the lot records are incomplete." -> File the missing entries or sell uncertified.
- "No credit payment is available for this enrollment yet." -> Verify first; the card shows the next step.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Paperwork and audits consume owner hours; the desk shows what a filing or an inspection costs in time.
- Completed work orders log themselves where the engine supports it; the records ledger shows which entries came from the crew and which still need you.
- Crew can be assigned to recordkeeping duties, and the roster shows who is responsible for a gap.

## Accessibility and comfort

- Deadline rows use text and dates, never color alone: "Due in 3 days - audit window".
- Money and percentages carry units and tabular figures; an estimate is visually distinct from a settled value.
- Long regulation text is collapsed by default with a plain-language summary and an expandable source.
- Tables are keyboard-sortable and the whole flow works without a pointer.
- Reduced motion removes count-ups; the final coverage and payment values are always shown.
- 360 px width is the reference phone: the deadline wall is one row per requirement that wraps, the records ledger becomes cards, and no regulation table forces page overflow.
- Every action is at least 44 px, axe reports no serious or critical violations with the audit dialog open, and each control's accessible name matches its visible label ("File record", not "log_practice").

## Player mental model and learnability

- **Prerequisites:** the student knows rules exist, records matter, and a certificate is not the same as a cheque.
- **Likely misconception:** that certification is a one-time badge and credits are free money. The desk must show the transition clock, the audit, the verification and the clawback as one continuous chain.
- **First success:** filing the first complete record set and watching coverage rise.
- **Teaching order:** read the deadline wall -> file records -> apply for certification -> sell a certified lot -> enroll a credit -> close a program document.
- **Safe practice:** practice mode; applications are previewed and can be withdrawn before submission; no clawback is charged without a confirmation that states it.

## Usability risks

- **The premium is expected this year but the transition needs years** - prevention: the certification card says "unreachable this run" with days remaining before the fee; recovery: a next-season plan card.
- **A machine-filed record is trusted as inspector evidence** - prevention: every entry carries a source chip; recovery: file the human entry the inspector wants.
- **A clawback is discovered after leaving a market** - prevention: the cancel dialog states the amount; recovery: stay or settle first.
- **A stacking conflict is found only at payment** - prevention: the program card shows the conflict before applying; recovery: close or switch the conflicting program.
- **An estimate is read as a settled credit** - prevention: estimates are labelled and visually distinct; recovery: the settlement line shows the final number.
- **A requirement with no published due date vanishes from the deadline wall** - prevention: an "undated - check the program card" row, never a silent drop; recovery: the program card lists it with the contact.
- **The cancel-enrollment dialog has no Escape** - prevention: Escape closes with the clawback guard and focus returns to the enrollment card; recovery: the enrollment stays intact when the dialog is dismissed.

## Emotional experience and pacing

- **Before:** dutiful attention - the season opens with requirements, not rewards.
- **During:** the careful satisfaction of assembling evidence and watching a checklist close.
- **After:** relief at a clean audit; resolve at a finding.
- **Peak and ending:** the peak is the premium or credit posting after an audit; the ending is the clean audit summary. Remove the feeling of bureaucratic fog: every requirement must resolve to one plain next action.

## Juice and feedback moments

- **Coverage meter fills** (level 2): the meter steps to the new value and the gap row closes; reduced motion: final value; sound: none.
- **Audit passes** (level 3): the audit card settles on "Passed" and the premium badge appears on the certification card; reduced motion: static result; sound: one warm tone, opt-in.
- **Premium posts** (level 2): the sale ticket shows the certified premium as its own line and the net settles; reduced motion: final ticket; sound: a soft chime, opt-in.
- **Credit settles** (level 2): the estimated credit becomes settled and NAV moves once; reduced motion: final numbers; sound: one neutral tick, opt-in.

## Open questions

- How much regulation text should a student ever see, and when should it be summarized versus quoted?
- Should the audit feel like a test or like a checkup with a helpful inspector?
- How do we teach a multi-year transition in a single-season game without making certification feel pointless?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A certification that cannot finish this season is shown as unreachable with days remaining, before any fee is paid.
- [ ] Every record entry shows whether it was filed by the player or automatically.
- [ ] The certified premium appears only on eligible lots with complete records, at every outlet.
- [ ] Cancelling an ecosystem enrollment states the clawback before confirmation.
- [ ] A stacking conflict is visible before applying to the second program.
- [ ] The season reconciliation ties fees, premiums, credits, payments and clawbacks to cash and NAV.
- [ ] No raw tool name, JSON or id appears on the certification or ecosystem desks; markets, programs and documents are pickers labelled by their names and dates.
- [ ] Every number (acres, days of transition, fee, premium, credits, clawback) is bounded, unit-labelled and marked estimate or settled; a missing value says "not published", never 0.
- [ ] The apply, verify and settle dialogs show the deal - fee, commitment, expected payment range, clawback risk - before confirm, and end in an in-dialog receipt.
- [ ] With the audit dialog open: axe is clean for serious/critical violations, the keyboard completes the flow, and 360 px has no horizontal overflow.
- [ ] A test names the unreachable case: a certification that cannot finish this season says so, with days remaining, before any fee is paid.

## Core dependencies (out of scope)

- Certification transition lengths, audit timing, premium eligibility and suspension are engine and catalog truth; the UI displays them.
- Ecosystem verification, measurement uncertainty, permanence clawback and expiry are engine rules.
- Program eligibility, stacking conflicts, FSA payment days and CRP rental are engine/Night settlement.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
