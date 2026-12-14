# Organic certification - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-01-organic.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine has the full three-year organic program, records, seeded audits and premium settlement, and the dashboard has a Certification hub and a program application wizard, but the hub's kind filter drops certification applications, there is no timeline, no buyer-eligibility or premium preview at sale, and the apply form's `CONFIRM_REQUIRED` path is an unexplained checkbox.

## What the prompt asks for

- The organic pathway at a glance: three-year transition, 18% premium, 3,000¢/acre fee, one required record, 25% audit chance.
- Honesty that a fresh 365-day run cannot complete organic; years remaining as a visible timeline, not a hidden wall.
- Apply for the transition, keep records with real evidence, prepare for an audit, and see which buyers would pay the premium once certified.
- Organic taught as stewardship and market access, not a quick margin.
- Every rejection specific and non-destructive; never show a premium on an ineligible sale.
- Guided Farm "certification journey" card, record reminder, audit countdown.
- Manual: Records -> Certifications hub with the organic row, More Tools entries, the sale screen's certification column.
- AI cockpit: application, record and sale calls plus a certification-status timeline across the run.
- Hub table, detail tabs, application wizard, records drawer, buyer eligibility list, three-year timeline.
- Persistent suspension banner, duplicate-application refusal, record-blocked sale with a pre-filled form.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Certification hub row | partial | partial | no | `CertificationDesk` (`certification-desk.tsx:117-368`); `CERT_KIND` (`:14-15`) does not match application records whose kind is `application` (`records.ts:80-118`) |
| Status chip and transition progress | partial | partial | no | `status` is a stored field (`compliance-state.ts:19-36`); no "Year 1 of 3" anywhere |
| Premium %, fee/acre, records, audit chance | partial | partial | no | definitions hold them (`certifications.json` organic row); only `feeCents`, `recordCount`, `status`, `acres` are in the application record (`compliance-state.ts:19-36`) |
| Application wizard | partial | partial | no | `ProgramApplicationWizard` (`program-application-wizard.tsx:36-234`); `apply_certification` is curated (`action-catalog.ts:726-732`) |
| "Cannot certify this season" sentence | no | no | no | engine returns `CONFIRM_REQUIRED` with `unreachableThisRun` (`certification.ts:163-180`); no `CONFIRM_REQUIRED` handler in `_astro` |
| Confirm after refusal | partial | partial | no | a raw boolean renders as a checkbox (`action-dialog.tsx:492-503`); no reason, no round trip |
| Records with evidence | partial | partial | no | `log_certification_record` requires field/herd + kind + day + corroborated work (`certification.ts:260-370`); specialist form only |
| Missing-evidence warning / pre-filled form | no | no | no | engine validates (`certifications.ts` evidence check); no record drawer |
| Audit countdown and 25% chance | partial | partial | no | seeded schedule only in `get_certifications` (`certification.ts:391-520`); `programs-desk.tsx:280-360` shows record counts, not chance |
| Buyer eligibility list | no | no | no | channels declare `requires_certification` (`schemas.ts:435-436`); not projected (`protocol.ts:931-962`) |
| Premium preview at sale | no | no | no | premium settles in `elevator.ts:888-1031` and `logistics.ts:1866-1974`; no sale UI references certification |
| Three-year timeline | no | no | no | no timeline component for certification; `programTimeline` only lists deadlines (`program-plan.ts:382-417`) |
| Suspension banner | partial | partial | no | status is a record field; no persistent banner |
| Duplicate application refusal | partial | partial | no | `ALREADY_ENROLLED` (`certification.ts:126-137`); not mapped in `language.ts:5-31` |
| Guided journey card | no | no | no | suggestions contain no certification entry (`suggestions.ts:158-170`) |
| AI status timeline | no | no | partial | tool names only (`decision-trace-panel.tsx:114-150`) |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The hub does not list the thing it exists for: application records have kind `application` (`records.ts:80-118`), while `CERT_KIND` matches `certif|audit|organic|...` (`certification-desk.tsx:14-15`). The Programs desk, whose regex includes `application` (`programs-desk.tsx:29-30`), is where they actually appear.
- The catalog is not in the client. Transition years, premium, fee per acre and audit chance live in `certifications.json` and reach the UI only inside a tool result (`get_certifications`, `certification.ts:391-520`), not as `TurnContext` data (`protocol.ts:1191-1219`).
- The three-year wall is not stated where the decision is made. The wizard preview has no transition line (`program-application-wizard.tsx:65-78`, `program-plan.ts:112-198`), and the engine only says it after the submit as a `CONFIRM_REQUIRED` envelope (`certification.ts:163-180`).
- There is no timeline: year blocks, "Year 1 of 3", current-year records and audit status do not exist as UI.
- There is no buyer eligibility list and no certification column at sale, even though the catalog carries `requires_certification` (`schemas.ts:435-436`) and the premium is computed in `certificationPremiumPct` (`certifications.ts:234-280`).
- Record keeping is a raw form. Nothing shows expected vs filed records with a completeness meter, and a blocked sale cannot pre-fill the missing record (`certification.ts:260-330`).
- Audit information is buried: the 25% chance, next audit day, last result and suspension are engine data (`certification.ts:391-520`) with no countdown card or persistent banner.
- Error copy is missing for `ALREADY_ENROLLED`, `CONFIRM_REQUIRED`, `FIELD_PRACTICE_INELIGIBLE` and suspension (`language.ts:5-31`).

## Proposed UX

- **Certification Hub table:** rows per program - `USDA Organic`, status chip `Transition - Year 1 of 3`, `18% premium`, `3,000¢/ac`, `records 1/1`, `audit 25%`, `next deadline day 210`. A separate `Transitional Organic` row shows `0 years - 9% premium - reachable this season` so the player understands the relationship.
- **Organic detail page with tabs:** `Requirements`, `Records`, `Audit`, `Buyers`, `Timeline`. Requirements states in plain words: "Three years of transition. A fresh 365-day season cannot finish this certificate; the premium is paid only after it is certified."
- **Application wizard:** eligibility check (acres, crops, history, prior enrolment), fee preview `3,000¢/ac x 120 ac = 360,000¢`, the unreachable sentence, a confirm step that records the dated status, and a receipt.
- **Records drawer:** records by kind and day with evidence; `Expected 1 - Filed 0 - Missing 1`; `Add record` opens the form pre-filled with field and kind from the missing record.
- **Audit card:** `Audit chance 25% - next possible day 240 - last result: none`, plus a persistent suspension banner when suspended, with `what remains valid` and `reinstate` (fee shown).
- **Buyer eligibility list (sale screen):** each outlet row `pays organic premium` / `does not` with a one-line reason (`not certified`, `crop not covered`, `records incomplete`) and the computed premium in ¢ on the ticket preview.
- **Timeline:** three year blocks; the current year shows records and audit, future years are labelled `Projected`, and past years are `Complete` or `Missed`.
- **Guided card:** "Your certification journey" with the next concrete step; it appears only once a crop history exists.
- **Primary flow:** hub -> organic card -> apply with the honest sentence -> record with evidence -> audit card -> sale screen buyer column -> year milestone.

## Data and server needs

- Add a `certification` block to `DeskViews` (`protocol.ts:931-962`): program definitions (id, name, category, transition years, premium %, fee/acre, annual record requirement, audit chance, crop ids, reachable this run), applications (id, program, status, acres, fee paid, record count, expected records, records complete, started/certified/expiry days, last audit result, suspension until, days remaining) and the seeded next audit day.
- Source it from `certificationsWithTransitional`, `activeCertifications` and `seededAuditSchedule` (`certifications.ts:175-220`, `certification.ts:41-73`) instead of a tool-only read.
- Project buyer eligibility per channel: `requires_certification` (`schemas.ts:435-436`) plus the computed `certificationPremiumPct` for the crop (`certifications.ts:234-280`) so the sale screen can show premium before settlement (`elevator.ts:888-1031`).
- Keep per-acre fee basis and premium in the application view; the record has only a total `feeCents` (`compliance-state.ts:19-36`).
- Expose record evidence (field/herd, kind, day, year) and the corroboration result so the drawer can explain a missing-evidence rejection (`certification.ts:260-330`).
- Map `ALREADY_ENROLLED`, `CONFIRM_REQUIRED`, `FIELD_PRACTICE_INELIGIBLE` and suspension codes to plain copy in `language.ts:5-31`.

## Accessibility

- The timeline is a text list ("Year 1 of 3, in progress") with blocks as decoration.
- Status uses text plus icon plus colour; premium and fee are tabular with units (`%`, `¢/ac`, `¢`).
- Forms group fields with labels and tie errors to fields; the confirm step explains why before the checkbox.
- Audit events and deadlines appear in the event rail and can be reviewed later.
- Reduced motion disables timeline animation; nothing is conveyed by motion alone.

## Player mental model and learnability

- **Prerequisites:** the student knows a certification is a standard with records and an audit, and that a season is 365 days.
- **Likely misconception:** paying the fee certifies the farm. The application summary must say, in plain words, that three years cannot finish in this run.
- **First success:** apply for the transition, log the first required record with evidence, and see `Year 1 of 3`.
- **Teaching order:** timeline and premium, application and fee, records with evidence, audit, then buyer eligibility at sale.
- **Safe practice:** the hub is readable from the first visit and the Guided card nudges only after a crop history exists.

## Usability risks

- **Expecting the premium this season** - prevention: every premium display is tied to status and the application states the limit; recovery: the timeline shows years remaining.
- **Missing a record** - prevention: a reminder before the deadline and a completeness meter; recovery: the blocked sale shows the exact record kind and field with a pre-filled form.
- **Duplicate application or payment** - prevention: an existing status disables `Apply`; recovery: the refusal links to the existing record and charges nothing.
- **Audit surprise** - prevention: the 25% chance and next possible day are visible; recovery: the suspension banner explains what remains valid and how to recover.

## Emotional experience and pacing

- **Before:** ambition with a hint of impatience.
- **During:** steady stewardship - records, evidence, audit prep - over years, not days.
- **After:** pride in a long build, or a fair explanation if the audit failed.
- **Peak and ending:** the year-one completion mark is the peak inside a run; the buyer eligibility list at sale is the ending. Remove false hope - never show a premium that is not available.

## Juice and feedback moments

- **Application confirmed** (level 1): the dated status entry appears and year one is highlighted; reduced motion: instant entry; sound: none.
- **Record logged** (level 1): the completeness meter fills one step with the evidence listed; reduced motion: instant meter; sound: none.
- **Year milestone** (level 3 in Guided Farm only): the timeline block completes and the eligible-buyer premium preview appears; reduced motion: static milestone card; sound: opt-in chime. Manual/AI stay at level 1/0.

## Open questions

- Is a three-year timeline motivating or demoralizing in a 365-day run?
- Do students keep records when nothing this season pays out?
- Should the premium be shown as a projected future figure or hidden until certified?

## Acceptance criteria

- [ ] A student can tell that organic takes three years and cannot be completed in the current season.
- [ ] The application fee and its per-acre basis are shown before confirmation.
- [ ] Records with missing evidence cannot be logged and explain what is needed.
- [ ] The premium is shown only for eligible buyers and only with complete records.
- [ ] Audit and suspension states are visible, persistent and recoverable.
- [ ] Duplicate applications or payments never charge twice.
- [ ] The timeline persists across year boundaries and is inspectable.

## Core dependencies (out of scope)

- Multi-year transition accounting, audit randomness and premium proration at settlement are core-owned (`certifications.ts:80-156,1034-1069`, `elevator.ts:888-1031`); the UI can only display status and eligibility honestly.
- Whether certification carries into a later run or season is a runner/persistence decision; the UI should show carryover when it exists and say so when it does not.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - certification/program matching
- **Still open** (this report's own Gaps):
  - The hub does not list the thing it exists for: application records have kind `application` (`records.ts:80-118`), while `CERT_KIND` matches `certif|audit|organic|...` (`certification-desk.tsx:14-15`). The Programs desk, whose regex includes `application` (`programs-desk.tsx:29-30`), is where they actually appear. - _likely addressed - verify_ (wave: "certification/program matching")
  - The catalog is not in the client. Transition years, premium, fee per acre and audit chance live in `certifications.json` and reach the UI only inside a tool result (`get_certifications`, `certification.ts:391-520`), not as `TurnContext` data (`protocol.ts:1191-1219`). - _likely addressed - verify_ (wave: "certification/program matching")
  - The three-year wall is not stated where the decision is made. The wizard preview has no transition line (`program-application-wizard.tsx:65-78`, `program-plan.ts:112-198`), and the engine only says it after the submit as a `CONFIRM_REQUIRED` envelope (`certification.ts:163-180`). - _likely addressed - verify_ (wave: "certification/program matching")
  - There is no timeline: year blocks, "Year 1 of 3", current-year records and audit status do not exist as UI. - still open
  - There is no buyer eligibility list and no certification column at sale, even though the catalog carries `requires_certification` (`schemas.ts:435-436`) and the premium is computed in `certificationPremiumPct` (`certifications.ts:234-280`). - still open
  - Record keeping is a raw form. Nothing shows expected vs filed records with a completeness meter, and a blocked sale cannot pre-fill the missing record (`certification.ts:260-330`). - still open
  - Audit information is buried: the 25% chance, next audit day, last result and suspension are engine data (`certification.ts:391-520`) with no countdown card or persistent banner. - still open
  - Error copy is missing for `ALREADY_ENROLLED`, `CONFIRM_REQUIRED`, `FIELD_PRACTICE_INELIGIBLE` and suspension (`language.ts:5-31`). - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: the Certification desk now reads a bounded credentials slice with premium %, fee/acre, audit chance and transition years per program, shows audit deadlines, and matches certification applications by reference (`certification-desk.tsx:16-36,100-150,305-325,602-620,846`). The three-year wall in the wizard preview, buyer eligibility at sale and the missing error copy were not verified as addressed.
