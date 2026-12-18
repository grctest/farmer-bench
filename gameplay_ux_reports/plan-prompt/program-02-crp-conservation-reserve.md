# CRP conservation reserve - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-02-crp-conservation-reserve.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — leaning weak.** There is a first-class CRP action in the catalog — "Enroll a parcel in CRP" (`src/_astro/src/game/action-catalog.ts:1255-1260`) — and the Programs desk gives any resulting record the same generic financials, timeline, spot-check and NAV sections as other programs (`src/_astro/src/components/game/programs-desk.tsx:110-446`). Land/lease records are filtered into a "Leases / easements" stat chip (`:462-464`, `:552-553`). But the CRP-specific fantasy is not carried: there is no eligible-parcel map highlight, no Enrol/Ineligible picker with reasons, no read-only multi-year commitment card, no planting-prohibition warning on the planting picker, no rules comparison stating that ARC/PLC income limits do not apply, and no contract history. `enroll_crp` has no field metadata in `action-fields.ts`, so `parcelId`/`leaseId` appear as raw keys. The earlier report's `observe-alerts.ts` deadline citation is stale — that file is no longer present in the server tree.

## What the prompt asks for

- Make CRP a clear conservation choice with annual payment and long land commitment.
- Show which parcels are eligible and why (eligible flag, conflict rules).
- Make the day-30 / day-137 / day-215 deadline sequence visible.
- State that CRP does **not** use the ARC/PLC AGI ceiling or payment limit.
- Explain and enforce the planting prohibition.
- Show the 5% acreage spot check and its consequences.
- Make the payment appear exactly once and be traceable.
- Make violations, missed deadlines and duplicates recoverable with clear next steps.
- Loop: notice eligible parcel → inspect terms → enrol → report → keep compliant → payment → review.
- Parcel picker grouped Eligible/Ineligible with a reason on each ineligible row; bounded whole acres; read-only contract term.
- CRP card with enrolled acres, annual payment, years remaining, next deadline, compliance status.
- Parcel map with eligible outline + text-equivalent list; commitment card with lock explanation.
- Deadline timeline, compliance checklist, payment statement, rules comparison, empty state.
- In-dialog receipt with a dated contract entry and next step; no automatic enrolment or exit.
- Accessibility: keyboard path through map/list and forms, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = carried end to end; **partial** = related surface exists but generic/incomplete; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| CRP enrolment action exists | yes | yes | partial | Catalog entry "Enroll a parcel in CRP" with `extraInputs: ['parcelId','leaseId']` (`src/_astro/src/game/action-catalog.ts:1255-1260`) |
| CRP program file / terms | partial | partial | no | Programs desk groups records by kind with field list and live metrics (`src/_astro/src/components/game/programs-desk.tsx:599-755`); no CRP terms text |
| Eligible-parcel map + text-equivalent list | no | no | no | The farm map has no CRP glyph in `farm-board.tsx`; the Programs desk is a record list, not a parcel map (`src/_astro/src/components/game/programs-desk.tsx:616-666`) |
| Parcel picker grouped Eligible/Ineligible with reasons | no | no | no | No `enroll_crp` entry in `src/_astro/src/game/action-fields.ts`; generic forms show raw `parcelId` keys |
| Long commitment shown before enrol (lock) | no | no | no | No commitment card in the desk or wizard (`src/_astro/src/components/game/program-application-wizard.tsx:38-237`) |
| Rules comparison (no AGI/limit gate) | no | no | no | No CRP-specific note anywhere in the frontend; `programFinancials` would still print an AGI/limit row if a record carried one (`src/_astro/src/game/program-plan.ts:223-307`) |
| Deadline timeline with consequences | partial | partial | no | Generic `programTimeline`/`TimelineSection` from reported keys (`src/_astro/src/game/program-plan.ts:349-397`; `src/_astro/src/components/game/programs-desk.tsx:158-210`) |
| Planting prohibition enforced / explained | no | no | no | No CRP filter in the planting picker; `enroll-crp` is a market verb with no downstream compliance card (`src/_astro/src/game/action-catalog.ts:1255-1260`) |
| Spot check 5% + failure path | partial | partial | no | Card shows day/note/pass/fail only when reported, no tolerance or variance (`src/_astro/src/game/program-plan.ts:410-460`; `src/_astro/src/components/game/programs-desk.tsx:212-268`) |
| Payment once + statement + ledger link | partial | partial | no | Financial rows only; no net statement or ledger link (`src/_astro/src/components/game/programs-desk.tsx:110-156`) |
| Violation event with named rule and next step | no | no | no | No violation card in the desk; `language.ts` may carry a code string but no guided surface renders it |
| Contract history / years remaining | no | no | no | No contract file surface; lease/easement records only counted as a stat chip (`:462-464`) |
| In-dialog receipt with dated contract entry | partial | partial | no | Generic receipt stage only (`src/_astro/src/components/game/action-dialog.tsx:492-506`, `:984-1012`) |
| Empty state for no eligible parcels | no | no | no | Wizard says "No program records yet" / "No fields yet" (`src/_astro/src/components/game/program-application-wizard.tsx:145-147`, `:182-184`) |

## Gaps

- No eligible-parcel highlight and no text-equivalent parcel list with eligibility/conflict columns; the Programs desk is a record list keyed by id (`src/_astro/src/components/game/programs-desk.tsx:616-666`).
- No `enroll_crp` field metadata, so the parcel and lease ids are raw keys with no grouped eligible/ineligible rows (`src/_astro/src/game/action-fields.ts` has no `enroll_crp` entry).
- No commitment card and no deliberate second confirmation for a multi-year lock (`src/_astro/src/components/game/program-application-wizard.tsx:38-237`).
- No rules comparison; a CRP record that happens to carry an AGI field would be rendered with an AGI row by the generic financials (`src/_astro/src/game/program-plan.ts:223-307`).
- No planting-prohibition enforcement surface: the catalog action exists but nothing connects it to the planting picker or shows a violation card (`src/_astro/src/game/action-catalog.ts:1255-1260`).
- Spot-check tolerance/variance is not projected; "at risk" cannot be judged from the card (`src/_astro/src/components/game/programs-desk.tsx:212-268`).
- No "rate not published" handling: an unset rate would simply be absent from the financial rows, which a player could read as $0 (`src/_astro/src/game/program-plan.ts:258-307`).
- The deadline rail before enrol cannot be verified: `observe-alerts.ts` is gone; only generic `context.deadlines` are pinned (`src/_astro/src/game/deadline-pin.ts:68-88`).
- AI cockpit shows generic logs and domain-grouped tool decisions, not parcel eligibility traces or violation events (`src/_astro/src/game/decision-trace.ts:175-248`).

## Proposed UX

Reuse **Programs desk → CRP**, the existing **farm map** with a list equivalent, the **ProgramApplicationWizard** upgraded into an enrolment flow, the shared **action dialog**, the **plan queue** for document chores and the **AI cockpit** timeline. No new desk.

- **CRP card:** enrolled acres, annual payment, contract years remaining, next deadline, compliance status, using `StatusCard` and `BasisChip` (`src/_astro/src/components/common/game-ui.tsx:624`, `:1161`). If the rate is unset, show "rate not published" via `NotPublished` (`:213`), never $0.
- **Parcel map:** outline eligible parcels with a conservation glyph; provide a keyboard-walkable list of rows "acres · eligibility · conflict" where the map is decorative and the list is the accessible equivalent (`EntityPicker` at `:1071` is a reusable building block). Enter opens a parcel card; Escape returns focus to the row.
- **Enrol form:** picker grouped Eligible/Ineligible with the reason on each ineligible row; bounded whole-acre field 0..eligible acres with unit chip "acres" and a default from the eligible acres; contract term shown as read-only text, not a selectable duration.
- **Commitment card:** "10-year-style commitment" with a clear lock indicator and a plain sentence; the confirm is a deliberate second step ("I understand this land is locked"), not a reflex click.
- **Rules comparison:** a note beside eligibility — "CRP has its own rules — the ARC/PLC income ceiling and payment limit do not apply here." Suppress AGI/limit rows for CRP records.
- **Deadline timeline:** day 30 / day 137 / day 215 with icons, text, days remaining and consequences, using `Timeline` (`src/_astro/src/components/common/game-ui.tsx:824`).
- **Compliance checklist:** "no crop planting on CRP · maintain cover · documents closed" with pass / at risk / violation text. The planting picker excludes CRP parcels; if a planted CRP parcel is detected, show a named violation card: rule, payment at risk, stop use / contact office.
- **Payment statement:** amount, posting day, ledger link, "paid once this year". A duplicate attempt links to history.
- **Receipt:** the enrol result stays in-dialog as a dated contract entry ("Enrolled 148 acres, day 12") with years remaining, obligations and "View contract" / "Done" (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **AI cockpit:** a CRP trace with parcel eligibility reasons, contract timeline, payment posting record and violation events (`src/_astro/src/game/decision-trace.ts:175-248`).

## Data and server needs

- Project eligible-parcel flags, conflict reasons and the payment rate into the program/land view so the map and picker can state them without client inference.
- Add `enroll_crp` field metadata with a grouped parcel picker and bounded acres (`src/_astro/src/game/action-fields.ts`).
- Project the multi-year contract term, years remaining and obligations; suppress AGI/limit rows for CRP.
- Project the spot-check 5% tolerance and current variance; project violation events with a named rule and next step.
- Add a ledger link and posting day to the payment row; add "rate not published" semantics for an unset rate.
- Redaction/privacy: parcel identifiers are farm assets, not personal data; still keep raw ids in disclosures and out of the cockpit trace's visible labels.

## Accessibility

- Keyboard path: map list → parcel card → enrol form → review → receipt; Escape closes the card with focus returning to its row (`src/_astro/src/components/game/action-dialog.tsx:264-275`).
- Deadlines use icon + text + colour; a table view lists them (`Timeline` at `src/_astro/src/components/common/game-ui.tsx:824`).
- Units: $, acres, years, days, percentages with words; commitments and violations use plain sentences.
- The parcel map has a list equivalent; every parcel is reachable by Tab and its status word is the accessible name.
- At 360 px parcel cards stack in one column with no horizontal overflow, rows and milestones are 44 px, axe-clean on the file and enrol form.
- Reduced motion honoured globally (`src/_astro/src/styles/global.css:216`); the conservation glyph is redundant with text.

## Player mental model and learnability

- **Prerequisites:** the student knows a parcel can be set aside from crops and that a contract can run several years.
- **Likely misconception:** CRP is the same as ARC/PLC with the same income limits. The rules comparison must say CRP has its own rules and show no AGI/limit meters.
- **First success:** enrol one eligible parcel and see the annual payment and years remaining on the CRP card.
- **Teaching order:** eligible parcel → payment rate → multi-year commitment → planting prohibition → deadlines → payment.
- **Safe practice:** the commitment confirmation is a deliberate second step, and the parcel map shows the land before it locks.

## Usability risks

- **Planting on CRP land** — prevention: mark locked, exclude from planting picker; recovery: a named violation card says stop use, contact office, payment may be withheld — never a silent fine.
- **Not realising the commitment length** — prevention: commitment card before enrol; recovery: contract file shows years remaining; no auto-exit.
- **Missing the day-137 report** — prevention: timeline countdown plus Inbox letter; recovery: file late if allowed with penalty risk stated.
- **Looking for an AGI meter that does not exist** — prevention: rules note beside eligibility; recovery: panel never shows ARC/PLC limits.
- **Trust risk — an unset rate read as $0.** Prevention: "rate not published" via `NotPublished`; recovery: file explains when the rate is set.
- **Disabled option with invisible reason.** Prevention: each ineligible parcel row states its reason and the conflict; recovery: row links to inspect or improve the parcel.

## Emotional experience and pacing

- **Before:** stewardship pride with a mild worry about the lock.
- **During:** deliberate, contract-like, a little solemn.
- **After:** satisfaction from conservation income; honesty when a violation is flagged.
- **Peak and ending:** the annual payment posting is the peak; the yearly compliance review is the ending.
- **Feeling to remove:** fear of an invisible violation.

## Juice and feedback moments

- **Parcel enrolled** (level 2): outline fills with the glyph and the contract card stamps; reduced motion: static glyph; sound: soft pencil scratch, opt-in.
- **Payment posted** (level 2): statement line appears with amount and posting day; reduced motion: final values; sound: mail chime, opt-in.
- **Violation flagged** (level 1): amber banner names the rule and next step, never alarm red; reduced motion: same text and icon; sound: none.

## Open questions

- How legible is a multi-year commitment in a season-by-season game — should the timeline show seasons instead of years?
- Does the planting prohibition need an in-world fence visual, or is a locked parcel enough?
- What makes a student choose CRP over cropping marginal ground?

## Acceptance criteria

- [ ] A student can find an eligible parcel, enrol, report and receive a payment without JSON or a tool name.
- [ ] The long commitment and its lock are clear before enrolling.
- [ ] The planting prohibition is explained and enforced with a recoverable message.
- [ ] CRP does not show ARC/PLC AGI or payment-limit rules.
- [ ] The three deadlines are visible with consequences; the 5% spot-check path is understandable.
- [ ] The payment posts exactly once and is traceable; the AI cockpit explains eligibility and posting.
- [ ] The parcel map has a text-equivalent list and every parcel is reachable by keyboard.
- [ ] The enrolment form previews acres, annual payment, contract years and the planting prohibition before the second confirmation.
- [ ] The enrol result is an in-dialog receipt with a dated contract entry, in one shell with the file and statement.
- [ ] An ineligible or conflicting parcel states its reason; an unset rate reads "rate not published", never $0.
- [ ] At 360 px there is no overflow, targets are 44 px, axe is clean, and a test names the planting-on-CRP violation path.

## Core dependencies (out of scope)

- Eligible-parcel flags, conflict rules, payment-rate calibration and the annual payment band.
- Spot-check mechanics, Night posting and once-only guards.
- Contract persistence over the multi-year commitment and NAV/scoring treatment.
- A guided `enroll_crp` parcel picker and a planting-picker exclusion hook — neither exists in the current frontend field metadata.
