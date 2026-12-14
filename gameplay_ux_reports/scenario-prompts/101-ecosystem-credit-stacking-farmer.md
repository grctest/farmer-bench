# Ecosystem-credit stacking farmer (credits as the enterprise) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/101-ecosystem-credit-stacking-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - ecosystem records, evidence counts, quotes and verification tools already reach the dashboard through the Programs and Certification desks and a generic "Settle ecosystem credits" action, but there is no Credits desk, claim map, evidence timeline, verification wizard, permanence ledger or payment receipt.

## What the prompt asks for

- Three program cards (Carbon, Water quality, Biodiversity) with practice, enrolled acres, an evidence completeness ring, verification status, next deadline, expected payment range and permanence window.
- A claim map: practices down the side, programs across the top, one owner per action, with two claims on one action made visually impossible.
- An evidence timeline, newest first, with date, field, practice, claiming program, status (complete, missing, stale) and an age chip.
- A verification wizard (confirm program-year, review the exact records that will be cited, submit) with a deadline countdown, returning a receipt rather than "submitted".
- A payment receipt with program, program-year, verified practice, credit quantity, price basis, gross, fees, net and cash/NAV deltas, each line marked settled.
- A permanence ledger: credits still at risk, reserve held, reversals detected, clawback posted.
- Estimate-versus-settled separation everywhere, single-claim enforcement, stale-evidence refusal, one payment per program-year and clean re-enrollment.
- Accessibility: the claim map as a real keyboard table, icon-plus-word evidence states, full dates plus age, reduced-motion ring, and 8th-grade explanations of permanence, clawback and program-year.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| A Credits desk with three program cards | no | no | no | `office-dialog.tsx:53-189` has Programs and Certification but no Credits entry; `programs-desk.tsx` lists records by kind with no per-program card |
| Claim map with a single owner per action | no | no | no | No component reads `programId` for stacking; `ecosystemStackingConflict` exists only in `ecosystem-markets.ts:288` |
| Evidence timeline with stale/missing status | no | partial | no | `programs-desk.tsx:154-260` shows a generic `TimelineSection` from `programTimeline` (`program-plan.ts:363`); no evidence rows or age chips |
| Evidence completeness ring | partial | partial | no | `certificationAudit` (`program-plan.ts:475`) reports expected/missing records as text only; no ring |
| Verification flow with cited records | partial | partial | no | `eco-credits` action (`action-catalog.ts:866-870`) opens the generic `ActionDialog`; `settle_ecosystem_credits` (`advanced-systems.ts:2134`) has no record review step |
| Payment receipt with settled lines | partial | partial | partial | `journal-panel.tsx` renders `TurnResultView` receipts generically; `programFinancials` (`program-plan.ts:255`) labels estimates only |
| Permanence reserve and clawback debit | no | no | no | `ecosystemPermanenceClawback` and `ecosystemPendingClawbackCents` exist (`ecosystem-markets.ts:785,844`); no UI renders them |
| Expected range versus settled credit | partial | partial | no | `SalesDeskView.ecosystem` (`protocol.ts:815`) is `unknown`; the engine slice has records with `creditsIssued` and `evidenceLogged` (`observe.ts:2077-2088`, `observe-views.ts:1359-1375`) and is never read |
| Warnings: stale record, duplicate claim, window closing | partial | partial | no | Engine alerts flow into `context.alerts` and `journal-panel.tsx` AlertsTab; no credits-specific card |
| Journal/inbox line per verification and clawback | partial | partial | partial | Write results live in the localStorage journal (`language.ts`) plus InboxTab; no program-year grouping |
| Re-enrollment without carrying payment | no | partial | no | `ecosystemEnrollmentRecordForSeason` (`ecosystem-markets.ts:409`) exists; no re-enroll card |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no `CreditsDesk` component under `src/_astro/src/components/game/`. The closest surfaces are `programs-desk.tsx` (generic program records, financials, timeline, audit, NAV delta) and `certification-desk.tsx` (certifications and audits).
- The engine publishes an ecosystem slice - records with `programId`, `status`, `creditsIssued`, `settlementQuoteCents`, `evidenceLogged` and `enablingTool` (`observe.ts:2077-2088`, assembled at `observe-views.ts:1359-1375`) - but `SalesDeskView.ecosystem` is `unknown` (`protocol.ts:815`) and no desk reads it; `market-desk.tsx:731` dumps it through `EngineSlice`.
- There is no claim-map matrix, no practice-by-program grid and no single-owner check in the UI; `ecosystemStackingConflict` (`ecosystem-markets.ts:288`) is never surfaced.
- No evidence timeline: `programTimeline` reads the record's own deadline/end/spot-check/audit fields, not dated practice evidence with stale detection (`ecosystemEvidenceValid`, `ecosystem-markets.ts:201`).
- No verification wizard: `ProgramApplicationWizard` is for applications, and the `eco-credits` action goes straight to a one-screen form and confirm.
- No permanence ledger and no clawback card; `ecosystemPermanenceClawback` and `ecosystemPendingClawbackCents` have no consumer, and `finance-desk.tsx` NAV buckets would not label at-risk credits.
- `src/_astro/src/game/suggestions.ts:97-335` has no "evidence missing", "record stale" or "verification window closing" nudge.
- `src/_astro/src/game/glossary.ts:18-423` lacks "permanence", "clawback" and "program-year".
- `src/_astro/src/components/game/programs-desk.tsx:106-440` shows financials, timeline, spot check, audit and NAV delta per record but has no program-level aggregation, no at-risk value and no estimate/settled legend.

## Proposed UX

- **Credits desk (Office tab "Credits"):** a header with verified credits, estimated annual range, reserve held and next verification date; then three program cards. Detail stays one layer down.
- **Program card:** program name and icon, practice list, enrolled acres, a completeness ring with the number at its centre ("14 of 18 records"), verification status chip, next deadline in days, expected range labelled "estimate", permanence window ("credits at risk until 2028"), and a primary "Verify program-year" action.
- **Claim map:** a real table with practices as rows and programs as columns. A claimed cell reads "Corn-field 12 - Carbon - 12 Mar 2026"; an unclaimed cell reads "available". The row header shows the action and date. When a second claim is attempted, the owning program's cell pulses once and the refusal names it.
- **Evidence timeline:** rows with full date, field, practice, program chip, status icon plus word ("complete", "missing", "stale 41 days"), and an Attach button. A filter chip per program. A stale row explains the date mismatch and offers "Re-log with a current record".
- **Verification wizard:** step 1 confirms program and program-year with a deadline countdown; step 2 lists the exact evidence records that will be cited with their dates and status, and blocks Submit while any is missing or stale; step 3 previews the credit quantity range and permanence hold, then Submit.
- **Payment receipt:** program, program-year, verified practice, credit quantity, price basis, gross, fees, net and cash/NAV delta; settled lines use the plain style and estimates the dashed style already implied by `receiptRow` (`finance-desk.tsx:158-168`).
- **Permanence ledger:** at-risk credits, reserve held, reversals detected and clawbacks posted; a reversal is a persistent amber card with the program-year and the amount debited, never a toast.
- **Re-enroll:** a program card footer action that opens a fresh program-year with the old receipt archived.
- **Empty state:** "No programs yet. Enrolling in one program is enough to start; the claim map will keep each action to a single claim."
- **Primary flow:** enroll -> log one practice -> the claim map shows its owner -> attach evidence -> verify -> read the receipt -> add a second program and meet the duplicate refusal -> permanence review.

## Data and server needs

- Type the existing `SalesDeskView.ecosystem` slice (`protocol.ts:815`) and add it to the Credits desk; extend it with per-record practice ids, fields, dates, evidence status, permanence end day/reserve and verified/settled credit values.
- Add a `credits` projection (or `desks.credits`) to `TurnContext` carrying program definitions from the catalog, per-program completeness, next deadline and at-risk value.
- Extend `PreviewResult.details` for verification with owning program, program-year, cited record ids, credit range and reserve hold.
- Surface clawback events in `InboxEntryView` with program-year and amount so the clawback card is server-backed.
- Keep `redactSeeds` unchanged; program ids, dates and credit values are not seeds.

## Accessibility

- Claim map is a semantic table: arrow keys move cells, each cell announces "practice, program, claimed or available", and the row header announces the action.
- Evidence status is icon plus word, never colour alone; the age chip reads "41 days old" and the full date "12 Mar 2026".
- Units everywhere: credits, acres, dollars, dates, with tabular figures on the receipt.
- The completeness ring is decorative; the number and denominator are the accessible value.
- Reduced motion removes the ring animation and the cell pulse; the number is final (`juice.ts:8-14`).
- Glossary entries for "permanence", "clawback" and "program-year" open from the card's first-use links.

## Player mental model and learnability

- **Prerequisites:** a credit is paid for a verified practice, and records have dates.
- **Likely misconception:** that doing a good practice earns money automatically, or that one action can be sold to several programs. The claim map and the evidence timeline correct both: money needs a record, a verification and a single owner.
- **First success:** logging one action and watching it claim exactly one program.
- **Teaching order:** enroll, log one practice, attach evidence, verify, read the receipt, then add the second program and meet the claim map, then permanence.
- **Safe practice:** practice mode with one program; evidence rows are editable until verification and verification can be previewed without submitting.

## Usability risks

- **One action is believed to fund three credits** - prevention: the claim map assigns one owner and the log form shows the claim before commit; recovery: the duplicate refusal names the owning program.
- **A stale record is accepted as current** - prevention: an age chip on every row and a stale refusal; recovery: re-log with a fresh dated record.
- **An expected payment is treated as cash** - prevention: program cards say "estimated range" and only receipts say "settled"; recovery: the receipt and NAV delta show the truth.
- **Trust risk: NAV includes credits that can be clawed back** - prevention: the permanence ledger lists at-risk value beside NAV; recovery: a reversal card shows exactly what was debited.

## Emotional experience and pacing

- **Before:** idealism and a little suspicion of paperwork.
- **During:** meticulous attention - each row is small, each deadline is real.
- **After:** vindication when verification returns a receipt; sober resolve when a reversal lands.
- **Peak and ending:** the peak is the first verified payment across all three programs; the ending is the permanence review, where the player sees what survived. Remove busywork: every row must visibly matter to a payment.

## Juice and feedback moments

- **Evidence row stamps to a program** (level 1): the row takes its program tag and the ring count increments; reduced motion: tag and number appear at once; sound: none.
- **Verification receipt** (level 3): the three program lines settle one at a time and the net counts to its final value; reduced motion: final receipt; sound: a warm paper stamp, opt-in.
- **Clawback** (level 2): the permanence ledger shows the debit in amber with the reason and the program-year; reduced motion: static debit; sound: one low note, opt-in.
- **Re-enrollment** (level 1): the program card resets to a fresh year with the old receipt archived; reduced motion: static; sound: none.

## Open questions

- How much evidence burden is teachable before the credits desk becomes a filing simulator?
- Should the permanence reserve be player-chosen or an automatic percentage - and does choosing teach the risk better?
- Can a clawback ever be insured or appealed, and would that make the lesson richer or softer?
- Should the completeness ring count records or weighted evidence value, and which is easier for a student to trust?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The claim map shows a single owning program for every logged action.
- [ ] A stale or hand-built evidence record is refused with a reason and a next action.
- [ ] A program-year pays at most once, and the receipt shows the settled number.
- [ ] A reversal posts a visible clawback against the permanence reserve.
- [ ] Re-enrollment starts a fresh year without carrying the previous payment.
- [ ] Estimates and settled credits are visually distinct everywhere.
- [ ] Any credit value the engine cannot publish shows "unavailable", never a guess.

## Core dependencies (out of scope)

- Practice eligibility, evidence validation, per-year verification, payment and permanence clawback are engine authority (`ecosystem-markets.ts`); the UI displays their results and never recomputes them.
- Credit price and NAV booking are engine and catalog truth; the UI shows the settled receipt.
- Program definitions and practice lists come from the catalog; the UI renders them without inventing programs.
- The permanence window and reversal rules are engine rules; the UI explains them in plain language.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no `CreditsDesk` component under `src/_astro/src/components/game/`. The closest surfaces are `programs-desk.tsx` (generic program records, financials, timeline, audit, NAV delta) and `certification-desk.tsx` (certifications and audits).
  - The engine publishes an ecosystem slice - records with `programId`, `status`, `creditsIssued`, `settlementQuoteCents`, `evidenceLogged` and `enablingTool` (`observe.ts:2077-2088`, assembled at `observe-views.ts:1359-1375`) - but `SalesDeskView.ecosystem` is `unknown` (`protocol.ts:815`) and no desk reads it; `market-desk.tsx:731` dumps it through `EngineSlice`.
  - There is no claim-map matrix, no practice-by-program grid and no single-owner check in the UI; `ecosystemStackingConflict` (`ecosystem-markets.ts:288`) is never surfaced.
  - No evidence timeline: `programTimeline` reads the record's own deadline/end/spot-check/audit fields, not dated practice evidence with stale detection (`ecosystemEvidenceValid`, `ecosystem-markets.ts:201`).
  - No verification wizard: `ProgramApplicationWizard` is for applications, and the `eco-credits` action goes straight to a one-screen form and confirm.
  - No permanence ledger and no clawback card; `ecosystemPermanenceClawback` and `ecosystemPendingClawbackCents` have no consumer, and `finance-desk.tsx` NAV buckets would not label at-risk credits.
  - `src/_astro/src/game/suggestions.ts:97-335` has no "evidence missing", "record stale" or "verification window closing" nudge.
  - `src/_astro/src/game/glossary.ts:18-423` lacks "permanence", "clawback" and "program-year".
  - `src/_astro/src/components/game/programs-desk.tsx:106-440` shows financials, timeline, spot check, audit and NAV delta per record but has no program-level aggregation, no at-risk value and no estimate/settled legend.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
