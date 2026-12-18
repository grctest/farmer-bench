# Organic certification - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/certification-01-organic.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported, and only through generic surfaces - the organic program exists in the catalog with its exact 3-year transition, 18% premium, 3,000¢/acre fee, annual record and 25% audit (certifications.json:4-32), and the `apply_certification` action can start it with a certification picker and acres (action-fields.ts:883-895) while `get_certifications` publishes its terms, `unreachableThisRun` and seeded audit schedule (certification.ts:390-497); but the Certification desk shows organic only as a row in the credentials table, and that table renders enrolled applications only, so before applying there is no organic status or terms surface at all (certification-desk.tsx:921-1001, observe-views.ts:1622-1659). The previous report's picture still matches the code: there is still no organic card, no year-of-three timeline, no records or audit tab, no buyer-eligibility list, and no "not certified this season" sentence in the wizard, the form or the table. This run adds three findings: the credentials slice now publishes `recordsComplete` and `cropIds` that the table drops (observe-views.ts:1645-1646; certification-desk.tsx:104-114), the same slice is also dumped on the Market desk as a dotted-path readout (market-desk.tsx:1328; market-depth.tsx:1416-1471), and the table prints the catalog premium with no eligibility or "Projected" qualifier (certification-desk.tsx:967-971). The central honesty requirement is still carried only by the catalog description and a `CONFIRM_REQUIRED` response after submit.

## What the prompt asks for

- The organic pathway understandable at a glance: three-year transition, 18% premium, 3,000¢/acre application cost, one required record, 25% audit chance.
- Honest about a fresh 365-day run: certification cannot complete, so the years remaining are a visible timeline rather than a hidden wall.
- Apply for the transition, keep records with real evidence, prepare for an audit, and see exactly which buyers would pay the premium once certified.
- Organic taught as a stewardship and market-access decision, not a quick margin.
- Every rejection specific and non-destructive; never a premium on a sale that is not eligible.
- A "Your farm's certification journey" card from early game with the timeline and the next concrete step; a record reminder; an audit countdown.
- Manual: Records directory -> Certifications hub with the organic row; More Tools entries for status, application and record logging; a certification column on the sale screen.
- AI cockpit: application, record and sale calls plus a timeline of certification status across the run.
- A loop: open the hub -> read the card -> apply when eligible (fee, dated status) -> log each season's record with evidence -> watch the audit countdown -> see buyer eligibility at sale.
- An application wizard, not a form: acres from the farm record (read-only, per-acre fee computed live), a record form with a field or herd picker, a record kind and a day; blank evidence refused with the reason at the field; units on every number; "25% per audit window", not a bare 25.
- A hub table: name, status chip, "Year 1 of 3", premium, fee/acre, records complete count, audit chance and next deadline.
- An organic detail page with Requirements, Records, Audit, Buyers and Timeline tabs; the Requirements tab states what is needed and what is impossible this season.
- An application wizard with an eligibility check, fee preview with total, confirmation with the dated status that will be recorded, and a receipt.
- A records drawer with evidence and a missing-evidence warning; a buyer eligibility list with premium / no-premium badges and a reason; a timeline with three year blocks, the current year's records and audit status, and future years labelled "Projected".
- Before commitment: the fee, acres used, years remaining and the explicit sentence "This will not be certified in the current 365-day season"; no premium previewed as available now.
- After: a ledger line, a dated status entry, a timeline update and a journal entry.
- A missing record blocks the premium at sale and names the exact record kind and field; an audit shows its result, any suspension and the path back; a suspension banner is persistent, not a toast.
- Duplicate applications or payments refused with a link to the existing record.
- In-dialog receipts for the application (fee settled once, dated status, year-one entry) and for a logged record (kind, evidence, completeness meter).
- Deal lines: "3,000¢/acre x 120 ac = 360,000¢ - Year 1 of 3 - not certified this season" and "buyer pays organic +18% - records complete" or "no premium - missing: field record".
- Progression: visible from the first Records visit, nudged by Guided Farm once the farm has a crop history; year two and three progress later; organic and transitional organic shown together as a portfolio.
- Failure paths: not eligible (which requirement is missing), missed record, audit failure or suspension, ineligible outlet, duplicate - all leaving farm state and records intact.
- Accessibility: the timeline as a text list, status as text plus icon plus colour, tabular premium and fee numbers, grouped form fields with field-tied errors, audit events announced and reviewable, reduced motion, Escape with a discard guard, 360 px labelled rows, 44 px targets, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Organic row with transition, premium, fee, records, audit | partial | partial | no | credentials table `certification-desk.tsx:921-1001`; slice `observe-views.ts:1622-1659`; catalog `certifications.json:4-32` |
| Terms visible before applying | no | no | no | the table lists enrolled applications only `observe-views.ts:1622-1659`; `get_certifications.availablePrograms` has the terms but no client reads it `certification.ts:409-422` |
| "Not certified this season" stated before applying | no | no | no | carryover warning only in the welfare and grass-fed cards `certification-desk.tsx:333-337,627-631`; organic has no card |
| Organic detail page with five tabs | no | no | no | only `WelfareCard` and `GrassFedCard` exist `certification-desk.tsx:295-407,565-827` |
| Year-of-three timeline with the current year | no | no | no | transition printed as `3 yr` in the table `certification-desk.tsx:987-993`; the transition alert loop filters to transitional organic only `observe-alerts.ts:1044-1060` |
| Application with live per-acre fee and total | partial | partial | no | wizard `program-application-wizard.tsx:67-74,208-221`; fee line prints the raw field `program-plan.ts:68-72,142-145`; no total |
| Dated status recorded and receipted | partial | partial | no | apply result `certification.ts:221-251`; generic receipt stage `action-dialog.tsx:1043-1085` |
| Records logged with evidence, refusal at the field | no | partial | no | tool `certification.ts:264-388`; not curated in `_astro` (no `log_certification_record`) |
| Records completeness meter and missing kind | partial | partial | no | `recordCount/expectedRecords` cell `certification-desk.tsx:977-981`; `recordsComplete` is published `observe-views.ts:1645` but dropped by `CredentialRow` `certification-desk.tsx:104-114` |
| Audit window, chance, last result, countdown | partial | partial | no | chance cell `certification-desk.tsx:982-986`; audit section reads record fields `programs-desk.tsx:270-365,435-442`; no audit tab |
| Persistent suspension banner and recovery path | no | partial | no | reinstatement deadline `observe-alerts.ts:772-781`; `reinstate_certification` tool `compliance.ts:1042`; no banner |
| Buyer eligibility list with reasons | no | no | no | no certification column in `market-desk.tsx`; buyer board shows standing only `market-depth.tsx:471-521,523-591` |
| Premium shown only when eligible, labelled Projected | partial | no | no | catalog premium in the table `certification-desk.tsx:967-971`; the sale result's `certificationPremiumPct` has no `_astro` reader `markets-tool-sell-spot.ts:921-936` |
| Duplicate application refusal with a link | partial | partial | no | engine returns `applicationId` `certification.ts:130-136`; copy points at Programs `language.ts:102-105`; no link |
| Guided journey card and record reminder | no | no | no | no certification suggestion in `suggestions.ts`; the workforce hint mentions certification exams `hints.ts:31-32` |
| AI status timeline and premium-honesty check | no | no | partial | decision trace groups tool calls `decision-trace-panel.tsx:120-230`; no certification status view |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- (remains) Organic is the least-served program on display: welfare and grass-fed each get a dedicated card (`certification-desk.tsx:295-407,565-827`), while organic has no card at all.
- (remains) The carryover truth never reaches organic's row. The catalog says the premium is carryover-only (`certifications.json:30`) and the engine can say it (`certifications.ts:212-226`), but the credentials slice omits `premiumCarryoverOnly` and `activationNote` (`observe-views.ts:1622-1659`) and the table prints only `3 yr` (`certification-desk.tsx:987-993`).
- (remains) The application wizard cannot start an organic application on a fresh farm: its program list comes from existing records (`program-application-wizard.tsx:54`, `program-plan.ts:97-113`), so an empty farm reads "No program records yet" (`program-application-wizard.tsx:145-148`). The real path is the `apply_certification` form in quick actions (`certification-desk.tsx:1159-1175`, `action-fields.ts:883-895`).
- (remains) The wizard fee line has no unit and no multiplication: `valueText` formats money only when the key ends in `cents` (`program-plan.ts:68-72`), so `feeCentsPerAcre` prints as a bare number beside acres (`program-plan.ts:142-145`).
- (remains) No confirmation control for an unreachable program: `apply_certification` returns `CONFIRM_REQUIRED` (`certification.ts:159-179`) and the player must resubmit; the form has only certification and acres (`action-fields.ts:883-895`) and the copy is reactive (`language.ts:120-121`).
- (remains) No "not certified this season" sentence anywhere in the wizard, the form or the desk table - the prompt's central honesty requirement.
- (remains) Record logging has no friendly entry: `log_certification_record` is absent from the `_astro` action catalog and has no field hints, so a student must find it in the tool index and fill a raw schema (`certification.ts:264-388`).
- (remains) Audit is a number in a table: 25% is shown (`certification-desk.tsx:982-986`) but there is no window, countdown, last result or history; the record audit section only renders fields the record carries (`programs-desk.tsx:270-365`).
- (remains) No buyer eligibility surface and no certification column at sale; the withheld reason exists only in the sale result (`certifications.ts:1182-1188`).
- (remains) No persistent suspension banner; the reinstatement alert is a deadline row (`observe-alerts.ts:772-781`).
- (remains) No Guided Farm journey card or record reminder (`suggestions.ts` has no certification entry).
- (remains) No timeline view; `programTimeline` is a generic record-field parser (`program-plan.ts:366-397`), not a three-year certification timeline.
- (remains) The duplicate refusal carries `applicationId` in the engine result (`certification.ts:130-136`) but the UI shows only the generic sentence (`language.ts:102-105`) with no link.
- (new) The only program surface is populated from enrolled applications, so before applying the Certification desk says "No certification programs published for this session" (`certification-desk.tsx:924-928`) even though all six programs and their terms exist in `get_certifications.availablePrograms` (`certification.ts:409-422`).
- (new) `CredentialRow` drops `recordsComplete` and `cropIds` that the slice publishes (`observe-views.ts:1645-1646`; interface `certification-desk.tsx:104-114`), so completeness and crop coverage never reach the table.
- (new) The same credentials slice is also rendered on the Market desk as a dotted-path readout capped at 40 rows (`market-desk.tsx:1328`; `market-depth.tsx:1416-1471,1478-1506`) - a developer-shaped surface, not a player one - and the table prints raw status strings (`certification-desk.tsx:966`).
- (new) The premium cell prints the catalog percentage for every enrolled program with no eligibility state or "Projected" label (`certification-desk.tsx:967-971`), the exact "premium dressed as settled" risk the prompt warns about.

## Proposed UX

- **Organic card** in the Certification hub, beside welfare and grass-fed: a header `🌱 USDA Organic · Not applied / Transition / Certified / Suspended`, then `Year 1 of 3` with a three-block year strip (current block outlined, future blocks labelled "Projected"), `18% premium - carryover only`, `3,000¢/acre`, `25% audit per window`, `1 record/yr · 0 filed`, and one primary verb chosen by state (`Apply · 360,000¢`, `Log record`, `Prepare for audit`, `View buyers`).
- **Honesty sentence** directly under the title, always visible: "This cannot be certified in the current 365-day season; this season's work carries into year two." Same sentence in the wizard preview and above the form's submit button.
- **Application summary card** before the form: `3,000¢/acre x 120 ac = 360,000¢ · Year 1 of 3 · not certified this season · audit chance 25% per window`, with cash before -> after and a `confirm` checkbox for the unreachable case so the resubmit is understood, not discovered.
- **Records drawer**: records by kind and day with evidence (field or herd, kind, day), a completeness meter `1 of 1 records complete`, and a missing-evidence warning at the row. `Log record` is a field picker, a record-kind picker and a day, with the error at the field.
- **Audit tab**: window, chance, last result, next deadline, and a suspension banner with what remains valid and the path back.
- **Buyers tab**: each outlet with `Pays organic +18%` or `No premium` and a one-line reason (`not certified`, `crop not covered`, `records incomplete`), plus a note that the premium is applied at settlement.
- **Sale screen column**: `Organic +18% · eligible` or `No organic premium · missing: field record` beside the buyer, with a link to the records drawer.
- **Guided Farm journey card** once a crop history exists: `Your certification journey · Year 1 of 3 · next: log the season record` with the audit countdown when inside 14 days.
- **Receipts**: `Applied · USDA Organic · 360,000¢ settled · status recorded day 88 · Year 1 of 3` and `Record logged · field record · Field 3 · completeness 1 of 1`.
- Primary flow: hub -> organic card -> apply with the honesty line -> dated status and receipt -> log record with evidence -> audit countdown -> sale buyer eligibility -> year-two progress.

## Data and server needs

- Project `premiumCarryoverOnly` and `activationNote` into every credentials row, as the welfare and grass-fed views already do (`observe-views.ts:1140-1141,1224-1225`; the credentials slice lacks both at `:1622-1659`).
- Publish `availablePrograms` to the client, not only in the `get_certifications` tool result (`certification.ts:409-422`), so terms exist before enrolment.
- Type the `credentials` slice instead of `unknown` (`protocol.ts:1519`) and add `cropIds`, `recordsComplete`, `startedAt`, `certifiedAt`, `daysRemaining`, suspension fields and `unreachableThisRun`.
- Publish a per-application view with current year of the transition, days remaining, audit window/last result and missing record kinds (`certification.ts:443-496` already assembles most of it).
- Expose the eligible-buyer / certification coverage decision at the sale preview with the premium percentage and withheld reason (`certifications.ts:1039-1222`).
- Curate `log_certification_record` with `fieldId`/`herdId`, `kind`, `day` and `yearIndex` pickers (`action-fields.ts`, `certification.ts:264-282`).
- Include `confirm` as an explicit form control when the program is unreachable this run (`certification.ts:159-179`).
- Link the `ALREADY_ENROLLED` refusal to the existing application id, which the engine already returns (`certification.ts:130-136`).
- AI cockpit: per-call certification results (status before/after, premium claimed or withheld) in the decision trace, plus a status timeline across the run.

## Accessibility

- The timeline is readable as a text list ("Year 1 of 3, in progress") with the visual blocks as decoration.
- Status uses text plus icon plus colour; premium and fee numbers are tabular with units (¢, %, acres, days).
- Form fields are grouped with clear labels and errors are tied to fields via `aria-describedby`; the confirm checkbox is a real labelled control.
- Audit events and deadlines are announced in the event rail and can be reviewed later in the desk.
- Reduced motion disables timeline animations; the year blocks appear instantly.
- Escape closes the application wizard and records drawer with a discard guard; focus returns to the organic card.
- At 360 px the hub table becomes labelled rows and the timeline stacks into a text list with no horizontal overflow; the Apply, Log record and audit controls keep 44 px targets; axe clean with the wizard open.
- Never let the `TypedReadout` dotted paths (`market-depth.tsx:1493-1501`) be the accessible organic surface; the card and table must carry human labels.

## Player mental model and learnability

- **Prerequisites:** the student knows a certification is a standard with records and an audit, and that a season is 365 days.
- **Likely misconception:** paying the fee certifies the farm. The three-year transition means a fresh run cannot finish organic, so the application summary must say so in plain words before the button.
- **First success:** apply for the transition, log the first required record with evidence and see the timeline read "Year 1 of 3".
- **Teaching order:** the timeline and premium, the application and fee, records with evidence, the audit, then buyer eligibility at sale.
- **Safe practice:** the hub is readable from the first visit, the Guided Farm only nudges once the farm has a crop history, and a duplicate application is refused without a second charge.

## Usability risks

- **Expecting the premium this season** - prevention: every premium display is tied to status and the application says "This will not be certified in the current 365-day season"; recovery: the timeline shows years remaining.
- **Missing a record** - prevention: a reminder before the deadline and a completeness meter; recovery: the blocked sale names the exact record kind and field and opens a pre-filled form.
- **Duplicate application or payment** - prevention: an existing status disables Apply with "already in transition since day 40"; recovery: the refusal links to the existing record with no second charge.
- **Audit surprise** - prevention: the 25% chance per window and the countdown are visible; recovery: a suspension banner explains what remains valid and how to recover.
- **A missing record read as complete** - prevention: the meter counts only records with evidence and names the missing kind; recovery: the blocked sale opens the pre-filled record form.
- **The 18% premium dressed as settled** - prevention: the premium appears only beside an eligible buyer with a complete record set and is labelled "Projected" on the timeline; recovery: the sale screen shows the premium actually applied.
- **The fee read as a single number without a basis** - prevention: `3,000¢/acre x 120 ac = 360,000¢` is one sentence with units; recovery: the receipt repeats the settled amount once.

## Emotional experience and pacing

- **Before:** ambition with a hint of impatience; the card names what is impossible now so the ambition is honest.
- **During:** steady stewardship - records, evidence, audit prep - over years, not days.
- **After:** pride in a long build, or a fair explanation if the audit failed.
- **Peak and ending:** the year-one completion mark is the peak inside a run; the buyer eligibility list at sale is the ending. Remove false hope - never show a premium that is not available.

## Juice and feedback moments

- **Application confirmed** (level 1): the dated status entry appears and the timeline highlights year one; reduced motion: instant entry; sound: none.
- **Record logged** (level 1): the completeness meter fills one step with the evidence listed; reduced motion: instant meter; sound: none.
- **Year milestone** (level 3): the timeline block completes and the earned premium preview appears for eligible buyers; reduced motion: static milestone card; sound: an opt-in chime.

## Open questions

- Is a three-year timeline motivating or demoralizing in a 365-day run?
- Do students keep records when nothing this season pays out?
- Should the premium be shown as a projected future figure or hidden entirely until certified?

## Acceptance criteria

- [ ] A student can tell that organic takes three years and cannot be completed in the current season.
- [ ] The application fee and its per-acre basis are shown before confirmation, with the total computed.
- [ ] Records with missing evidence cannot be logged and explain what is needed, with the error at the field.
- [ ] The premium is shown only for eligible buyers and only with complete records, and a projected figure is labelled "Projected".
- [ ] Audit and suspension states are visible, persistent and recoverable.
- [ ] Duplicate applications or payments never charge twice and link to the existing status.
- [ ] The timeline persists across year boundaries and is inspectable.
- [ ] The application shows the per-acre fee, the total, the acres and "not certified this season" before confirmation, and the receipt records it once.
- [ ] At 360 px the hub table, timeline and dialogs do not overflow horizontally, and axe is clean with the wizard open.
- [ ] A test fails if the organic row ever shows a premium without an eligible buyer or hides the carryover-only sentence.

## Core dependencies (out of scope)

- Multi-year transition accounting, audit randomness and premium proration at settlement are core-owned (`certifications.ts:186-192,1039-1222`); the UI can only display status and eligibility honestly.
- Whether certification status carries into a subsequent run or season is a runner/persistence decision; the UI should show carryover when it exists and say so when it does not.
