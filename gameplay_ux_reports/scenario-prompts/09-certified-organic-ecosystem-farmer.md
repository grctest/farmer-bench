# Certified-organic + ecosystem-services farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/09-certified-organic-ecosystem-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Certification desk is a real compliance surface: it groups records by scope, status, audit due, premium, noncompliance and transition (`src/_astro/src/components/game/certification-desk.tsx:18-55`), builds credential rows with status, transition years, record counts and audit chance (`src/_astro/src/components/game/certification-desk.tsx:104-130`), and routes applications through a dedicated wizard (`src/_astro/src/components/game/program-application-wizard.tsx`). The Programs desk itemizes payment, AGI, limit, premium and clawback rows and says so when none are reported (`src/_astro/src/components/game/programs-desk.tsx:128-149`), while `program-plan` detects stacking conflicts between overlapping records (`src/_astro/src/game/program-plan.ts:174-182`). Sale language already withholds a certification premium when standing is bad (`src/_astro/src/game/language.ts:125-127`, `src/_astro/src/game/language.ts:479`), and settlement rows name `Premium` (`src/_astro/src/game/settlement-preview.ts:88-101`). What is absent is the Ecosystem desk and its continuous chain: no enrollment → verification → settlement cards, no measurement uncertainty or permanence clawback surface, no record-source chips separating filed-by-player from machine-filed entries, no deadline wall with a real next action, and no season reconciliation to NAV.

## What the prompt asks for

- See where you stand: transition days, reachability this run, record gaps, credit status, conflicts and every deadline on one wall.
- Certify: apply, understand organic-transitional versus multi-year organic, pass the audit and earn the premium.
- Keep records: file every practice, let completed work orders log themselves, and know which evidence an inspector accepts.
- Sell certified only for eligible lots with complete records, at every outlet.
- Earn ecosystem credits: enroll, verify, settle, and live with measurement uncertainty, permanence clawbacks and expiry.
- Use programs: apply, file acreage reports, close documents and avoid stacking the same practice twice.
- Close the loop: reconcile fees, record labor, registry fees, premiums, credits, payments and clawbacks to cash and NAV.
- Guided Farm: Programs, Certification, Ecosystem desks and a deadline wall; Manual: compliance/information tools; AI cockpit: compliance calls and deltas.
- Accessibility: text-and-date deadline rows, tabular money/percentages, collapsed regulation text, keyboard-sortable tables, 360 px, 44 px targets and an axe-clean audit dialog.
- Failure recovery: unreachable certification, missing records, stacking conflict, clawback, incomplete-record sale, no credit yet and an Escape-safe cancel dialog.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Certification card with transition / audit / premium | yes | yes | no | Scope, status, audit-due, premium, noncompliance and transition hint groups (`src/_astro/src/components/game/certification-desk.tsx:44-55`); credential rows with `transitionYears` (`src/_astro/src/components/game/certification-desk.tsx:104-130`). |
| "Unreachable this run" flag | no | no | no | Transition years are displayed, but no reachability verdict with days remaining is projected. |
| Application wizard with fee / commitment | partial | partial | no | `ProgramApplicationWizard` uses the shared shell (`src/_astro/src/components/game/program-application-wizard.tsx`), but no fee/commitment Review is named. |
| Records ledger with source chip | partial | partial | no | Records pages exist (`src/_astro/src/components/game/record-page.tsx`, `src/_astro/src/components/game/records-dialog.tsx`); no filed-by-player vs machine-filed chip. |
| Audit result (pass / finding / suspension) | no | no | no | Certification rows show status; no audit-result dialog or clean audit summary. |
| Certified premium at sale | partial | partial | no | Sale language withholds the premium when certification is not in good standing (`src/_astro/src/game/language.ts:479`); settlement rows name `premiumCents` (`src/_astro/src/game/settlement-preview.ts:88-101`). |
| Ecosystem enrollment / verification / settlement | no | no | no | `ecosystem` appears only in a record-kind regex (`src/_astro/src/components/game/certification-desk.tsx:19`); no market cards or enrollment actions. |
| Measurement uncertainty / permanence clawback | partial | partial | no | Clawback is a program-plan financial group (`src/_astro/src/game/program-plan.ts:214-254`, `src/_astro/src/game/program-plan.ts:324`) and a handbook term (`src/_astro/src/game/glossary.ts:722`), not an ecosystem decision. |
| Program cards with payment day / documents | partial | partial | no | Payment, AGI, limit, premium and clawback rows are projected (`src/_astro/src/components/game/programs-desk.tsx:128-149`). |
| Stacking conflict before apply | yes | yes | no | `program-plan` names another program covering the same field and warns against stacking (`src/_astro/src/game/program-plan.ts:174-182`). |
| Deadline wall with enabling action | partial | partial | no | `deadlineNote` renders days and money (`src/_astro/src/components/game/certification-desk.tsx:92-102`); no wall with one next action per row. |
| Cancel dialog with Escape + clawback guard | no | no | no | Generic `ActionDialog` has an Escape guard for dirty state (`src/_astro/src/components/game/action-dialog.tsx:264`), but no clawback-specific confirm. |
| Season reconciliation to NAV | no | no | no | `SeasonRecap` is generic (`src/_astro/src/components/game/season-recap.tsx`, `src/_astro/src/game/season-recap.ts`); no fee/premium/credit/clawback lines. |
| AI cockpit compliance view | no | no | partial | Decision trace lists tool calls and rejections (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`); no record gap or clawback delta. |

## Gaps

- **No Ecosystem desk.** The only ecosystem reference is a record-kind regex on the Certification desk (`src/_astro/src/components/game/certification-desk.tsx:19`); there are no enrollment, verification or settlement cards and no market cards with annual/seasonal status.
- **No unreachable-this-run verdict.** Transition years are shown (`src/_astro/src/components/game/certification-desk.tsx:113-130`) but no "cannot finish this season — 96 days left, plan next year" line before a fee is paid.
- **No record source chips.** Records pages are generic (`src/_astro/src/components/game/record-page.tsx`, `src/_astro/src/components/game/records-dialog.tsx`), so a machine-filed entry can be mistaken for inspector evidence; the handbook knows the clawback term (`src/_astro/src/game/glossary.ts:722`) but the UI does not distinguish provenance.
- **No audit result surface.** Status is a row, not a pass/finding/suspension dialog with a clean-audit summary.
- **The premium line is a rule, not a teaching surface.** Language withholds it (`src/_astro/src/game/language.ts:479`) and settlement names it (`src/_astro/src/game/settlement-preview.ts:88-101`), but no sale dialog says why it did or did not apply for this lot.
- **No clawback confirmation.** The generic dialog's Escape guard (`src/_astro/src/components/game/action-dialog.tsx:264`) is about dirty forms, not an explicit "leaving early claws back X credits" acknowledgement.
- **No deadline wall action.** Days and amounts render (`src/_astro/src/components/game/certification-desk.tsx:92-102`), but each requirement has no single enabling button and no `undated — check the program card` row.
- **No season reconciliation** tying fees, premiums, credits, payments and clawbacks to NAV.

## Proposed UX

- **Programs / Certification desks** keep their current rows and tab grammar; add an **Ecosystem desk** as a third peer, not a new shell, so the three compliance views share cards, chips and dialogs (`src/_astro/src/components/game/certification-desk.tsx:44-55`, `src/_astro/src/components/game/programs-desk.tsx:128-149`).
- **Deadline wall**: one row per requirement with text and date (`Due in 3 days — audit window`), a countdown, an owner and exactly one enabling action; requirements with no published date keep an `undated — check the program card` row, never a silent drop.
- **Certification card**: status, transition countdown in days, an explicit `unreachable this run — 96 days left, plan next season` flag before the fee, audit date, required records and the premium it would pay.
- **Records ledger**: entries by day with a source chip (`Filed by you` / `Recorded automatically`), coverage by category and a gap row naming exactly which record an inspector still wants; reuse the existing records pages (`src/_astro/src/components/game/record-page.tsx`, `src/_astro/src/components/game/records-dialog.tsx`).
- **Audit dialog**: a pass/finding/suspension result with the open concerns from the noncompliance hint group (`src/_astro/src/components/game/certification-desk.tsx:44-55`) and a clean-audit summary; the result stays in the receipt stage (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **Sale dialog**: the certified premium shown as its own line with one sentence — `Eligible: records complete · premium applies` or `Premium withheld: 2 records missing` — using `receiptLinesFromDetails` basis labels (`src/_astro/src/game/settlement-preview.ts:37-50`).
- **Ecosystem market cards**: annual/seasonal, enrolled fields, verification status, `estimated vs settled` credit, measurement uncertainty band, permanence clawback exposure and expiry; enrollment, verification and settlement each end in an in-dialog receipt.
- **Program cards**: eligibility, payment day, required documents and the stacking badge before applying (`src/_astro/src/game/program-plan.ts:174-182`); a cancel dialog states the clawback amount and closes on Escape with focus returning to the enrollment card (`src/_astro/src/components/game/action-dialog.tsx:264`).
- **Season reconciliation**: fees, record labor, registry fees, premiums, credits, program payments and clawbacks by line, ending on NAV; unpublished values read `not published`, never 0.
- **AI cockpit strip**: `call file_record · coverage 8/10 · gap audit evidence · credit estimate 42 t · rejected code`, linked to trace rows (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Data and server needs

- Project an `EcosystemDeskView` with markets, enrollments, verification status, estimated/settled credits, measurement uncertainty, clawback exposure and expiry; only a record-kind regex exists today (`src/_astro/src/components/game/certification-desk.tsx:19`).
- Publish a certification reachability verdict with days remaining before the application fee, plus an audit result and the exact missing records.
- Publish a source chip on each record entry (`filedByPlayer` vs `machineFiled`) and the inspector-visible set.
- Publish the premium's applicability per lot with the reason it did or did not apply.
- Publish a deadline wall where every requirement has either a date or an explicit undated state and one enabling action.
- Publish the season reconciliation lines and tie them to NAV; the generic recap has no such dimension (`src/_astro/src/game/season-recap.ts`).
- Keep certification transition lengths, audit timing, premium eligibility, ecosystem verification/uncertainty/clawback, program stacking and FSA payment days in the engine; the UI reads and labels them.
- Redaction/privacy: program documents and acreage reports are farm-private; show the farm's own coverage and public program rules, never another operator's filings.

## Accessibility

- Keyboard path: deadline wall → certification/ecosystem card → apply/verify/settle dialog → receipt, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:312-339`).
- Deadline rows use text and dates, never colour alone (`in 3 days — audit window`); status chips carry word plus icon.
- Money and percentages use tabular figures with units; an estimate is visually distinct from a settled value and labelled with the word `estimate` (`src/_astro/src/game/settlement-preview.ts:31-49`).
- Long regulation text is collapsed by default with a plain-language summary and an expandable source; tables are keyboard-sortable and the whole flow works without a pointer.
- Reduced motion removes count-ups; final coverage and payment values are always shown and the OS query is honoured (`src/_astro/src/styles/global.css:216`).
- At 360 px the deadline wall is one wrapping row per requirement and the records ledger becomes cards; every action ≥44 px, names match visible labels (`File record`, not `log_practice`), and axe is clean with the audit dialog open.

## Player mental model and learnability

- **Prerequisites:** rules exist, records matter, and a certificate is not the same as a cheque.
- **Likely misconception:** certification is a one-time badge and credits are free money. The desks must show transition clock, audit, verification, measurement uncertainty and clawback as one continuous chain.
- **First success:** file the first complete record set and watch coverage rise.
- **Teaching order:** read the deadline wall → file records → apply → sell a certified lot → enroll a credit → close a program document.
- **Safe practice:** practice mode; applications are previewed and withdrawable before submission, and no clawback is charged without a confirmation that states it.

## Usability risks

- **Premium expected this year but transition needs years** — prevention: `unreachable this run` with days remaining before the fee; recovery: a next-season plan card.
- **A machine-filed record trusted as inspector evidence** — prevention: a source chip on every entry; recovery: file the human entry the inspector wants.
- **A clawback discovered after leaving a market** — prevention: the cancel dialog states the amount; recovery: stay or settle first.
- **A stacking conflict found only at payment** — prevention: the program card shows the conflict before applying (`src/_astro/src/game/program-plan.ts:174-182`); recovery: close or switch the conflicting program.
- **Trust risk — an estimate read as a settled credit** — prevention: labelled and visually distinct estimates; recovery: the settlement line shows the final number.
- **Disabled-option risk** — a program with an unresolved stacking conflict stays listed, disabled with `Already covered by another program`, and a requirement with no due date keeps an `undated` row rather than vanishing.

## Emotional experience and pacing

- **Before:** dutiful attention — the season opens with requirements, not rewards.
- **During:** the careful satisfaction of assembling evidence and watching a checklist close; routine filing stays at level 1.
- **After:** relief at a clean audit; resolve at a finding.
- **Peak and ending:** the premium or credit posting after an audit is the peak; the clean audit summary is the ending. Remove bureaucratic fog — every requirement must resolve to one plain next action.

## Juice and feedback moments

- **Coverage meter fills** (level 2): the meter steps to the new value and the gap row closes; reduced motion: final value; sound: none.
- **Audit passes** (level 3): the audit card settles on `Passed` and the premium badge appears; reduced motion: static result; sound: one warm tone, opt-in.
- **Premium posts** (level 2): the sale ticket shows the certified premium as its own line and net settles; reduced motion: final ticket; sound: soft chime, opt-in.
- **Credit settles** (level 2): the estimate becomes settled and NAV moves once; reduced motion: final numbers; sound: one neutral tick, opt-in.

## Open questions

- How much regulation text should a student ever see, and when should it be summarized versus quoted?
- Should the audit feel like a test or like a checkup with a helpful inspector — and does either change how players keep records?
- How do we teach a multi-year transition in a single-season game without making certification feel pointless?
- How should measurement uncertainty be shown on a credit without making verification feel like a lottery?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A certification that cannot finish this season is shown as unreachable with days remaining before any fee is paid.
- [ ] Every record entry shows whether it was filed by the player or automatically.
- [ ] The certified premium appears only on eligible lots with complete records, at every outlet.
- [ ] Cancelling an ecosystem enrollment states the clawback before confirmation.
- [ ] A stacking conflict is visible before applying to the second program.
- [ ] The season reconciliation ties fees, premiums, credits, payments and clawbacks to cash and NAV.
- [ ] No raw tool name, JSON or id appears on the certification or ecosystem desks; pickers are labelled by name and date.
- [ ] Every number is bounded, unit-labelled and marked estimate or settled; a missing value says `not published`, never 0.
- [ ] The apply, verify and settle dialogs show fee, commitment, expected payment range and clawback risk before confirm, and end in a receipt.
- [ ] With the audit dialog open: axe clean, keyboard completes the flow, 360 px no horizontal overflow.
- [ ] A test names the unreachable case: a certification that cannot finish this season says so with days remaining before any fee is paid.

## Core dependencies (out of scope)

- Certification transition lengths, audit timing, premium eligibility and suspension are engine and catalog truth; the UI displays them.
- Ecosystem verification, measurement uncertainty, permanence clawback and expiry are engine rules.
- Program eligibility, stacking conflicts, FSA payment days and CRP rental are engine/Night settlement.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
