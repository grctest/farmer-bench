# FSA ARC/PLC program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-01-fsa-arc-plc.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — leaning weak.** The Programs desk is a capable generic record inspector: it renders financial rows (payment, AGI, payment limit, premium, clawback and a derived "Remaining · estimate"), a dated timeline with consequences, a spot-check card, an audit section and a NAV delta (`src/_astro/src/components/game/programs-desk.tsx:110-446`; `src/_astro/src/game/program-plan.ts:258-595`). A three-step "Guided application" wizard can open a program form and shows a checklist (`src/_astro/src/components/game/program-application-wizard.tsx:38-237`). But none of this is ARC/PLC-specific: there is no eligibility meter against the $900,000 AGI ceiling or $125,000 limit, no 85% base-acre worked example, no day-30/137/215 rail before enrolment, no ARC-vs-PLC election explanation, no per-crop bounded acreage rows, no document checklist with statuses, and no payment statement with net and ledger link. `apply_grant` has no field metadata at all (`src/_astro/src/game/action-fields.ts` has no `apply_grant` entry), so the election would appear as a bare key. A stale-reference finding: the earlier report's `observe-alerts.ts:984-998` FSA deadline-pin citation cannot be verified — that file is absent from the current server tree; deadline pinning now lives in `src/_astro/src/game/deadline-pin.ts:68-88` and generic calendar days in `src/_astro/src/game/finance-plan.ts:739-772`.

## What the prompt asks for

- Make ARC/PLC understandable: what it is, who qualifies, how payment is computed.
- Show the $900,000 AGI ceiling, $125,000 payment limit and 85% base-acre factor.
- Make the day-30 enrol / day-137 acreage / day-215 payment sequence impossible to miss, each with a consequence.
- Explain the 5% acreage spot check and its failure path.
- Show that documents must be closed before payment.
- Post exactly one payment into the ledger and Inbox; explain duplicates and missed deadlines.
- Enrolment form: ARC-vs-PLC election as a radio with a one-sentence meaning, not a code.
- Acreage rows bounded by planted acres with a live total against base acres.
- Payment calculator: base acres × 85% × guarantee factors, plain-language formula, a range labelled "estimate".
- Programs card with status vocabulary, next deadline and estimated payment.
- In-dialog receipts with a stamp and next deadline; payment statement as the final receipt.
- Guided hooks: Inbox letters, plan-queue chores, no automatic enrolment.
- AI cockpit replay of eligibility, computation and once-only settlement.
- Accessibility: keyboard path, icon+text+colour deadlines, labelled meters, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = carried end to end; **partial** = related surface exists but generic/incomplete; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Program file with terms/deadlines | partial | partial | no | Searchable program records grouped by kind with field list and live metrics (`src/_astro/src/components/game/programs-desk.tsx:599-755`); no program-specific terms text |
| Status vocabulary (Not enrolled/Enrolled/Reported/Paid/Rejected) | no | no | no | Raw `status` field only, rendered via `titleCase` (`src/_astro/src/components/game/program-plan.ts:58-66`, `src/_astro/src/components/game/programs-desk.tsx:682-703`) |
| Eligibility: AGI meter vs $900,000, limit vs $125,000 | partial | partial | no | `programFinancials` renders an AGI and Payment limit row only when the record reports them; no ceiling comparison or progressbar (`src/_astro/src/game/program-plan.ts:223-307`; `src/_astro/src/components/game/programs-desk.tsx:110-156`) |
| 85% base-acre factor explained | no | no | no | No program-specific factor text anywhere in the frontend; ceilings are engine-side only |
| Deadline timeline with consequences | partial | partial | no | `programTimeline` + `TimelineSection` render dated entries and a named consequence when a penalty/clawback key shares a stem (`src/_astro/src/game/program-plan.ts:349-397`; `src/_astro/src/components/game/programs-desk.tsx:158-210`) |
| Deadline rail before enrolment | no | no | no | Only generic `context.deadlines` are pinned (`src/_astro/src/game/deadline-pin.ts:68-88`); no pre-enrolment ARC/PLC rail verifiable |
| ARC/PLC election with meaning | no | no | no | No `apply_grant` entry in `src/_astro/src/game/action-fields.ts`; wizard selects a program record only (`src/_astro/src/components/game/program-application-wizard.tsx:140-176`) |
| Acreage rows bounded by planted acres, live total | no | no | no | Wizard acres is a free number `min={0}` (`:208-220`); `file_acreage_report` has `filedAcres` with `min:0, unit:'acres'` but no upper bound (`src/_astro/src/game/action-fields.ts:1065-1068`) |
| Payment estimate range with plain formula | partial | partial | no | `programFinancials` shows Payment and derived `Remaining · estimate`, but no range or formula (`src/_astro/src/game/program-plan.ts:258-307`; `src/_astro/src/components/game/programs-desk.tsx:110-156`) |
| Spot check: 5% tolerance, variance, status | partial | partial | no | Card shows due day, days left, note and pass/fail only when reported; no 5% tolerance or variance (`src/_astro/src/game/program-plan.ts:410-460`; `src/_astro/src/components/game/programs-desk.tsx:212-268`) |
| Document checklist with blocking reasons | partial | partial | no | Wizard checklist shows "Signed application / Acreage map / Practice records" only when no evidence keys exist; no statuses or blockers (`src/_astro/src/components/game/program-application-wizard.tsx:127-134`; `src/_astro/src/game/program-plan.ts:187-194`) |
| Payment statement: gross, deductions, net, ledger link | partial | partial | no | Financial rows are whatever cents fields the record carries; no net statement or link (`src/_astro/src/components/game/programs-desk.tsx:110-156`) |
| Duplicate payment prevented and explained | no | no | no | No once-only message or history surface in the desk |
| Missed deadline with next valid action | partial | partial | no | Late deadlines sort first in `deadline-pin.ts:65-88`; no late-filing card |
| Guided Inbox letters / plan-queue chores | partial | n/a | n/a | "Applications on file" hints with enabling-tool buttons (`src/_astro/src/components/game/programs-desk.tsx:556-597`); no program letter vocabulary |

## Gaps

- No eligibility meters: the desk prints AGI or a limit only when the record happens to carry such a field, and a missing value disappears rather than reading "not on file" (`src/_astro/src/game/program-plan.ts:258-307`). The $900,000 / $125,000 constants live only in the engine (`src/farmbench/.../programs.ts` class of files) and are not projected.
- No payment calculator or range: the `get_fsa_payment` readout exists as a tool (`src/farmbench/tools/input-schema-fallbacks.json` lists its keys) but no panel invokes it, so the player sees no estimate before committing.
- No election explanation: `apply_grant` has no field metadata, so ARC vs PLC would appear as a bare input key.
- The deadline timeline is record-driven, not pre-commitment: entries appear only from reported deadline keys (`src/_astro/src/game/program-plan.ts:316-397`); no day-30 countdown before enrolment, and the earlier FSA-specific pin cannot be verified because `observe-alerts.ts` is gone.
- The spot-check card shows a due day and pass/fail but never the 5% tolerance or current variance, so "at risk" cannot be judged (`src/_astro/src/components/game/programs-desk.tsx:212-268`).
- Documents are generic checklist strings with no per-document status and no "close before payment" rule (`src/_astro/src/components/game/program-application-wizard.tsx:127-134`).
- The acreage input is a free number, not bounded per-crop rows with a live total (`src/_astro/src/components/game/program-application-wizard.tsx:208-220`).
- No program suggestion branch or tutorial objective; the desk has only a "Guided application" button (`:543-546`).
- The AI cockpit shows job logs (`src/_astro/src/islands/AIScreen.tsx:67`, `:87`) and the decision trace groups tools by domain (`src/_astro/src/game/decision-trace.ts:175-248`) but cannot replay an eligibility computation or payment formula.

## Proposed UX

Reuse **Finance → Government programs** via the existing **Programs desk**, the **ProgramApplicationWizard** (`ChoreWizard`), the shared **action dialog** for confirm/receipt, the **plan queue** for "prepare documents", the **Inbox** for letters and the **AI cockpit** timeline. No new desk.

- **Programs card per program** (ARC/PLC, CRP): name, a status word from a fixed vocabulary, "Next deadline: day 30 — enrol — 12 days", and "Est. payment $X–$Y · estimate". Use the existing `StatusCard`/`BasisChip` (`src/_astro/src/components/common/game-ui.tsx:624`, `:1161`).
- **Program file as one page:** status header → deadline timeline → Eligibility → Payment estimate → Documents, sharing the same shell as the forms (`ProgramRecordSections` at `src/_astro/src/components/game/programs-desk.tsx:423-446`).
- **Eligibility panel:** `AGI $412,000 of $900,000` and `Payments this year $18,000 of $125,000` as labelled `MetricGauge`s with text values (`src/_astro/src/components/common/game-ui.tsx:138`), `Base acres 240 × 85% = 204 payment acres` as a worked example in dollars, and "not on file" via `NotPublished` (`:213`) for any missing value.
- **Deadline timeline:** three milestones (day 30 enrol, day 137 report, day 215 payment) with icon + text + colour, days remaining and the consequence of missing each; keep a table view via `Timeline` (`src/_astro/src/components/game/programs-desk.tsx:824`).
- **Payment calculator:** `204 payment acres × guarantee factor × price ratio = $X–$Y` with the formula in plain words and the tag "estimate — not guaranteed"; never a single settled figure. Reuse `programFinancials` for any amounts actually reported.
- **Election form:** two radio rows — "ARC — pays when county revenue falls" and "PLC — pays when the price falls" — with a one-sentence trade-off. Needs field metadata under **Data and server needs**.
- **Acreage report form:** one row per eligible crop, "POTATOES — planted 120 ac — [120] acres — total 120 of 240 base", whole acres bounded 0..planted, with a live variance chip "within 5%" / "12% over — spot check risk".
- **Spot-check card:** extend the existing card with "Tolerance 5% · reported 120 ac · planted evidence 128 ac · variance 6.7% — at risk" and a failure card with "correct the report" / "appeal".
- **Document checklist:** each row "filed / missing / waiting on your signature" with the deadline it serves and a link to the blocking step; payment visibly on hold until all closed.
- **Payment statement:** "Gross $8,900 − sequestration $480 = net $8,420", posted day 215, ledger link, "paid once this year".
- **In-dialog receipts:** each form keeps its stamp ("Enrolled day 12"), reference and next deadline with "View file" / "Done" (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **AI cockpit:** a program trace card with eligibility inputs and reasons, payment factors, spot-check result and the once-only settlement record (`src/_astro/src/game/decision-trace.ts:175-248`).

## Data and server needs

- Project the FSA constants ($900,000 AGI ceiling, $125,000 limit, 85% factor, 5% tolerance) into the program view so meters can state them without client hard-coding.
- Project the `get_fsa_payment` readout — election, eligibility reasons, base/planted/filed acres, benchmark, gross, sequestration, net — onto the program file; it is already computed engine-side.
- Add election options and per-crop acreage bounds to `action-fields.ts` (there is currently no `apply_grant` entry and `file_acreage_report.filedAcres` has no max at `:1065-1068`).
- Give `close_program_documents` a guided entry and project required-document closure status per program.
- Add a ledger link and posted date to the payment row; add `not on file` semantics for absent values instead of dropping the row.
- Add a late-filing path action or an explicit "no late path this year" reason, and program Inbox-letter vocabulary.
- Redaction/privacy: eligibility figures are financial but not personal; do not expose operator identity in the cockpit trace, and keep raw record ids in disclosures rather than card names.

## Accessibility

- The program file is one Tab path: status header → timeline → each form field → primary submit; Escape leaves any form with focus returned to the step that opened it (`src/_astro/src/components/game/action-dialog.tsx:264-275`).
- AGI and payment-limit meters are labelled progressbars with text values ("$412,000 of $900,000"); colour is never the only carrier of a deadline or spot-check state (`src/_astro/src/components/common/game-ui.tsx:138`).
- Units always written: $, acres, days, percentages with words; the payment formula is a sentence, not only an expression.
- At 360 px the meters, timeline and acreage rows stack with no horizontal overflow; meters and document rows meet 44 px; axe-clean on the file and each form; accessible names match visible status words.
- Reduced motion honoured globally (`src/_astro/src/styles/global.css:216`); countdown meaning is text.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has base acres and that a government program can pay after a bad price or revenue year.
- **Likely misconception:** enrolling guarantees a payment. Eligibility and estimate must say "not guaranteed".
- **First success:** enrol by day 30 and see the stamped "Enrolled day 12" with an estimated payment range.
- **Teaching order:** what ARC/PLC is → eligibility → three deadlines → payment calculation → spot check.
- **Safe practice:** a tutorial year walks the checklist with the deadline rail visible; every projection is labelled estimate until the statement posts.

## Usability risks

- **Missing the day-30 enrolment** — prevention: card countdown plus Inbox letters 10 days out; recovery: late-filing path and next valid action from the office.
- **Acreage beyond 5% tolerance** — prevention: per-crop variance shown live; recovery: correct before the spot check or appeal after failure.
- **Estimate read as cash** — prevention: labelled range with formula in plain language; recovery: the payment statement reconciles estimate and actual line by line.
- **Expecting a second payment** — prevention: history shows the paid year and "paid once"; recovery: duplicate message links to history.
- **Trust risk — an estimate dressed as settled.** Prevention: `programFinancials` marks derived Remaining as an estimate and `formatValue` appends "(est.)" for estimate-keyed fields (`src/_astro/src/components/game/programs-desk.tsx:35-45`, `:115-135`); recovery: statement reconciles.
- **Disabled option with invisible reason.** Prevention: each checklist row states what it needs and the deadline it serves; recovery: row links to the blocking step.
- **Missing AGI or base acres read as zero** — prevention: "not on file" via `NotPublished`; recovery: eligibility panel explains how the value is recorded.

## Emotional experience and pacing

- **Before:** bureaucratic caution — a folder of acreage records and a deadline.
- **During:** focused paperwork with mild deadline pressure; each stamped step is a small relief.
- **After:** relief when the check posts; fairness, not confusion, when capped or rejected.
- **Peak and ending:** the payment statement posting is the peak; the year-history panel is the ending.
- **Feeling to remove:** not knowing why a payment differs from the estimate.

## Juice and feedback moments

- **Status stamp** (level 1): a stamp lands at each step ("Enrolled day 12"); reduced motion: instant label; sound: none.
- **Payment posted** (level 3): the amount rolls up on the Inbox statement and the ledger line lands; reduced motion: final amount highlighted; sound: mail chime, opt-in.
- **Deadline warning** (level 1): the next milestone turns amber with days remaining; reduced motion: text only; sound: none.

## Open questions

- Do students understand the ARC vs PLC election after one year, or does it need a side-by-side comparison card?
- Is the 85% base-acre factor better taught as a bar or as a worked example in dollars?
- What should the late-filing path actually allow before it becomes a free pass?

## Acceptance criteria

- [ ] A student can enrol, report acreage, close documents and collect a payment without JSON or a tool name.
- [ ] The AGI ceiling, payment limit and 85% factor are visible and explained.
- [ ] The three deadlines are impossible to miss and each has a consequence.
- [ ] The 5% spot-check tolerance and failure path are understandable and recoverable.
- [ ] Documents must be closed before payment, and the UI says so.
- [ ] The payment posts exactly once with a statement; rejected/missed cases suggest a next action.
- [ ] No raw tool name, JSON or status code appears; statuses read "Enrolled", "Reported", "Paid", "Rejected".
- [ ] The estimated payment is a labelled range with its formula, never a settled amount.
- [ ] Each form ends in a stamped in-dialog receipt with the next deadline, in one shell with the file and statement.
- [ ] Acreage fields are whole, bounded, unit-labelled, with a total checked against base acres before submit.
- [ ] At 360 px there is no overflow, targets are 44 px, axe is clean, and a test names the estimate-vs-statement reconciliation.
- [ ] An unknown AGI, limit or base-acre value reads "not on file", never zero.

## Core dependencies (out of scope)

- Base-acre records, AGI and payment-limit values, and the ARC revenue guarantee and maximum-payment factors.
- Spot-check mechanics, rejection codes, Night payment posting and once-only guards.
- Program election persistence across years and NAV/scoring treatment.
- A guided `apply_grant` election, a bounded per-crop acreage tool contract and a `close_program_documents` entry — today these are absent from the frontend field metadata and cannot be designed around silently.
