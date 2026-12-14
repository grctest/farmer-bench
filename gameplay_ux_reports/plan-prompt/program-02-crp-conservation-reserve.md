# CRP conservation reserve - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-02-crp-conservation-reserve.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - CRP is a real engine contract (`enroll_crp`, a $245-$290/acre rental band, a 10-15 year term, an annual cap and a once-only payment guard), and the Programs and Land desks list the underlying records, but nothing shows eligibility, the lock, the planting prohibition, the contract clock or the payment statement, so stewardship-with-a-contract has no legible surface.

## What the prompt asks for

- Make CRP a clear conservation choice with an annual payment and a long land commitment.
- Show which parcels are eligible and why (eligible-parcel flag, conflict rules).
- Make the deadline sequence visible: enrol by day 30, report acreage by day 137, payment day 215.
- Make it obvious that CRP does **not** use the ARC/PLC AGI ceiling or payment limit - it has its own rules.
- Explain the planting prohibition: no crops on CRP land.
- Show the acreage spot check (5% tolerance) and its consequences.
- Make the payment appear exactly once and be traceable in the ledger.
- Make a violation or missed deadline recoverable with clear next steps.
- Provide the surfaces: Finance -> Government programs -> CRP card, farm map with eligible parcels highlighted, Inbox letters, plan-queue chores and journal; Manual More Tools -> Government programs -> CRP with parcel list, enrolment form, contract file, compliance checklist and payment history; and an AI-cockpit parcel-eligibility trace, contract timeline, payment posting record and violation events.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| CRP card: enrolled acres, annual payment, contract years left, next deadline, compliance status | partial | partial | no | Records are grouped on the Programs desk (`programs-desk.tsx:444-476`); the contract term and payment month are returned by `get_program_status` (`observe.ts:1371-1400`) but nothing renders them |
| Eligible parcels highlighted on the map with a conservation glyph | no | no | no | The farm board draws fields, herds and buildings only (`farm-board.tsx:119-148,317`); the Land parcel board lists tenure and rent without eligibility or CRP status (`land-desk.tsx:368-425`; `land-plan.ts:140-164`) |
| Commitment card: multi-year lock, plain explanation | no | no | no | The 10-15 year term lives in the catalog band (`calibrated-finance.ts:359-367`); no UI states it before enrolment |
| Deadline timeline day 30 / 137 / 215 | partial | partial | no | The generic Timeline section renders dated fields (`programs-desk.tsx:154-206`); CRP has a payment month/day (`calibrated-finance.ts:365`; `transfers-night.ts:328-330`) but no injected canonical deadlines |
| Rules comparison: no AGI or payment-limit meters for CRP | no | no | no | `ProgramsDesk` renders the same financial section for every program record (`programs-desk.tsx:106-152,635-638`); there is no CRP-specific rules note |
| Compliance checklist: no planting, cover kept, documents | partial | partial | no | Planting on CRP is allowed and punished rather than blocked (`registry-work-order-planting.ts:843-868`); `crpEnrollmentEffects` removes plantable and insured acres (`programs.ts:728-760`); no checklist UI |
| Enrol an eligible parcel by day 30 | partial | partial | partial | `enroll_crp` exists (`leases.ts:2139-2200`) and checks parcel eligibility, acreage report and signup window (`programs.ts:695-726`); the generic form shows no eligibility, rent or term (`action-dialog.tsx:133-211`) |
| Report acreage by day 137 | partial | partial | partial | Shared `file_acreage_report` (`finance.ts:1810-1860`); no CRP-specific framing |
| Payment statement at day 215 with ledger link and "paid once" | partial | partial | no | `crpPaidForYear` guards the once-only payment (`programs.ts:247-260`) and Night posts it (`transfers-night.ts:328-330`); the financials section shows rows without a statement or ledger link (`programs-desk.tsx:106-152`) |
| Violation message: rule named, next step, no silent fine | partial | partial | no | Engine records the breach (`registry-work-order-planting.ts:843-868`); CRP codes are absent from `language.ts:3-38`, so messages fall back to spaced-out codes |
| Spot check 5% tolerance and failure path | partial | partial | no | `SpotCheckSection` shows pass/fail and a note (`programs-desk.tsx:208-264`); the tolerance (`programs.ts:896`) and the correction path are not shown |
| Payment history | partial | partial | no | Records grouped by kind (`programs-desk.tsx:471-476`); no CRP history of payments and compliance events |
| No auto-exit from the commitment | partial | partial | no | `unenroll_crp` exists (`leases.ts:2281-2285`) and the contract is state; the UI never shows that exit is a deliberate act |
| Reminder 10 days before each deadline | no | no | no | No CRP reminder duty or alert preference in the UI |
| Tutorial: find parcel -> enrol -> report -> payment | no | no | no | Objectives stop at plant, tend, harvest, sell, day 7 (`tutorial.ts:70-107`) |
| Compare conservation income with crop income | no | no | no | No surface compares the rental band with cropping a marginal parcel |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- Eligibility is engine-only: `crpCatalogParcelEligible` reads the parcel's `program_eligible` feature (`programs.ts:275-277`; `parcels.json:56`), and `crpEnrollmentGateCode` distinguishes not-eligible, missing acreage report, late report and closed signup (`programs.ts:695-726`), but the parcel board shows only tenure, rent, owner and expiry (`land-desk.tsx:368-425`).
- The commitment has no face. The $245-$290/acre band, the 10-15 year term and the $50,000 annual cap (`calibrated-finance.ts:359-367`) appear nowhere before the confirm, so the "contract you cannot casually undo" tension is lost.
- The rules note is absent exactly where the confusion is most likely: the Programs desk shows AGI and payment-limit rows for any record that reports them (`programs-desk.tsx:106-152`; `program-plan.ts:220-304`) and never says CRP is exempt.
- The planting prohibition is a punishment, not a prevention: the planting path explicitly allows it, records `crp_breach:planted_enrolled_cover`, and leaves settlement to the Night sweep (`registry-work-order-planting.ts:843-868`; `agronomy.ts:1277`).
- The map cannot show CRP land, so the spatial "this strip along the creek is set aside" story has no place; the board is fields, herds and buildings (`farm-board.tsx:119-148`).
- The payment is guarded once (`programs.ts:247-260`) but there is no statement, no posted-day line and no ledger link, so traceability fails.
- The contract clock (years remaining) and payment month are computed by `get_program_status` (`observe.ts:1371-1400`) but never shown, so the long commitment is invisible after enrolment.
- Violations and gate failures speak in codes: `PARCEL_NOT_PROGRAM_ELIGIBLE`, `MISSING_ACREAGE_REPORT`, `ACREAGE_REPORT_LATE`, `SIGNUP_WINDOW_CLOSED` (`programs.ts:695-706`) are not in `language.ts:3-38`.

## Proposed UX

- **Finance -> Government programs -> CRP card**: `CRP · 120 ac enrolled · $3,200/yr · 9 of 10 years left · next: acreage report in 54 d · compliant`, with a conservation glyph and `Open contract`.
- **Parcel map overlay**: eligible parcels outlined in a conservation tone with a leaf glyph, enrolled parcels filled and locked, each with a label `Parcel 12 · 80 ac · eligible` or `CRP until year 2031`. A list alternative mirrors it.
- **Commitment card before enrol**: `10-15 year contract · $245-$290/ac/yr · annual cap applies · land stays in cover`, the lock icon and `you cannot casually undo this` in plain words.
- **Enrolment form**: parcel picker showing eligibility, conflict and payment rate; acres; annual payment estimate labelled `estimate`; the planting prohibition stated; a second deliberate confirm for the commitment.
- **Rules comparison note** beside the CRP file: `CRP has its own rules - the ARC/PLC income ceiling and payment limit do not apply here.` No AGI or payment-limit meters on this file.
- **Compliance checklist**: `No crop planting on CRP`, `Maintain cover`, `Documents filed`, each `pass / at risk / violation` with the rule and next step.
- **Deadline timeline**: day 30 enrol, day 137 report, day 215 payment, each with consequence text.
- **Payment statement**: `CRP payment $3,200 posted on day 215 · paid once for year 3` with a ledger link.
- **Violation card**: `You planted on CRP land - this is a program violation. The payment may be withheld and the contract reviewed.` in amber, never alarm red, with `stop use`, `contact the office` and `view contract`.
- **Primary flow:** notice an eligible parcel -> inspect rate and term -> enrol -> report -> keep cover -> read the payment -> review compliance.
- **Empty state:** `No eligible parcels - improve a marginal area or check the map.`

## Data and server needs

- Project CRP parcels and contract state into a desk slice: enrolled acres, annual payment, years remaining, gate code, compliance status and payment history (`programs.ts:695-760`; `observe.ts:1371-1400` already derives much of it).
- Expose the parcel `program_eligible` feature and conflict status to the Land desk (`parcels.json:56`; `programs.ts:275-277`).
- Publish the rental band, contract years, annual cap and payment day (`calibrated-finance.ts:359-367`; `transfers-night.ts:328-330`).
- Inject the three canonical deadlines and the payment month into the record (`programs.ts:122-127`).
- Return the ledger row id with the CRP payment so the statement can link to it (`transfers-night.ts:218,328`).
- Add CRP tools to `decision-trace.ts:20-94`; `enroll_crp` and `unenroll_crp` resolve to `other` today.
- Add CRP codes and the breach warning to `language.ts:3-38`.

## Accessibility

- Keyboard path through the map/list, parcel card and forms; the map has a list alternative with parcel, acres, eligibility and CRP status.
- Deadlines use icon + text + colour, and a table lists them all.
- Units: `$`, acres, years, days, percentages; the commitment reads as words (`ten to fifteen years`).
- Commitments and violations use plain sentences, not jargon, and never colour alone.
- Screen-reader labels for the parcel overlay and the timeline.
- Reduced motion: the conservation glyph appears without the fill animation (`juice.ts:7-23`; `global.css:216-219`).

## Player mental model and learnability

- **Prerequisites:** the student knows a parcel can be set aside from crops and that a contract can run for several years.
- **Likely misconception:** CRP is the same as ARC/PLC with the same income limits. The rules comparison must say CRP has its own rules and the file must never show AGI or payment-limit meters.
- **First success:** enrol one eligible parcel and see the annual payment and contract years remaining on the CRP card.
- **Teaching order:** eligible parcel -> payment rate -> multi-year commitment -> planting prohibition -> deadlines -> the payment.
- **Safe practice:** the commitment confirmation is a deliberate second step, and the parcel map shows the land before it locks.

## Usability risks

- **Planting on CRP land** - prevention: the parcel is marked locked and the planting form warns with the rule before commit; recovery: the violation card says stop use, contact the office and expect the payment to be withheld - never a silent fine.
- **Not realising the commitment length** - prevention: the commitment card appears before enrol; recovery: the contract file shows years remaining and obligations; there is no auto-exit.
- **Missing the day-137 acreage report** - prevention: timeline countdown plus Inbox letter; recovery: file late if allowed, with the penalty risk stated.
- **Looking for an AGI meter that does not exist** - prevention: the rules note sits beside the eligibility panel; recovery: the panel never shows ARC/PLC limits.

## Emotional experience and pacing

- **Before:** stewardship pride with a mild worry about the lock.
- **During:** deliberate, contract-like, a little solemn.
- **After:** satisfaction from conservation income; honesty when a violation is flagged.
- **Peak and ending:** the annual payment posting is the peak; the yearly compliance review is the ending. Remove the fear of an invisible violation.

## Juice and feedback moments

- **Parcel enrolled** (level 2): the parcel outline fills with the conservation glyph and the contract card stamps; reduced motion: static glyph; sound: soft pencil scratch, opt-in.
- **Payment posted** (level 2): the statement line appears with the amount and posting day; reduced motion: final values; sound: mail chime, opt-in.
- **Violation flagged** (level 1): an amber banner names the rule and the next step, never alarm red; reduced motion: the same text and icon; sound: none.

## Open questions

- How legible is a multi-year commitment in a game that runs season by season - should the timeline show seasons instead of years?
- Does the planting prohibition need an in-world fence visual, or is a locked parcel enough?
- What makes a student choose CRP over cropping marginal ground?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can find an eligible parcel, enrol, report and receive a payment without JSON.
- [ ] The long commitment and its lock are clear before enrolling.
- [ ] The planting prohibition is explained and enforced with a recoverable message.
- [ ] CRP does not show ARC/PLC AGI or payment-limit rules.
- [ ] The three deadlines are visible with consequences.
- [ ] The spot-check tolerance and failure path are understandable.
- [ ] The payment posts exactly once and is traceable.
- [ ] The AI cockpit explains eligibility and payment posting.

## Core dependencies (out of scope)

- Eligible-parcel flags, conflict rules, payment rate calibration and the annual payment band.
- Spot-check mechanics, Night posting and once-only guards.
- Contract persistence over the multi-year commitment and NAV/scoring treatment.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - Eligibility is engine-only: `crpCatalogParcelEligible` reads the parcel's `program_eligible` feature (`programs.ts:275-277`; `parcels.json:56`), and `crpEnrollmentGateCode` distinguishes not-eligible, missing acreage report, late report and closed signup (`programs.ts:695-726`), but the parcel board shows only tenure, rent, owner and expiry (`land-desk.tsx:368-425`). - still open
  - The commitment has no face. The $245-$290/acre band, the 10-15 year term and the $50,000 annual cap (`calibrated-finance.ts:359-367`) appear nowhere before the confirm, so the "contract you cannot casually undo" tension is lost. - still open
  - The rules note is absent exactly where the confusion is most likely: the Programs desk shows AGI and payment-limit rows for any record that reports them (`programs-desk.tsx:106-152`; `program-plan.ts:220-304`) and never says CRP is exempt. - still open
  - The planting prohibition is a punishment, not a prevention: the planting path explicitly allows it, records `crp_breach:planted_enrolled_cover`, and leaves settlement to the Night sweep (`registry-work-order-planting.ts:843-868`; `agronomy.ts:1277`). - still open
  - The map cannot show CRP land, so the spatial "this strip along the creek is set aside" story has no place; the board is fields, herds and buildings (`farm-board.tsx:119-148`). - still open
  - The payment is guarded once (`programs.ts:247-260`) but there is no statement, no posted-day line and no ledger link, so traceability fails. - still open
  - The contract clock (years remaining) and payment month are computed by `get_program_status` (`observe.ts:1371-1400`) but never shown, so the long commitment is invisible after enrolment. - still open
  - Violations and gate failures speak in codes: `PARCEL_NOT_PROGRAM_ELIGIBLE`, `MISSING_ACREAGE_REPORT`, `ACREAGE_REPORT_LATE`, `SIGNUP_WINDOW_CLOSED` (`programs.ts:695-706`) are not in `language.ts:3-38`. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
