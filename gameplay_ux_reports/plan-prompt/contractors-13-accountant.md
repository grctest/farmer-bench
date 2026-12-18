# Accountant - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-13-accountant.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported: the tax sheet with its filing verbs, the raw election and filing tools, the lender shelf with pledged lots and liens, and the accountant's state-derived projection deliverable all exist. But there is no accountant entry, no engagement tracker, no election comparison, no projection document and no package checklist; the projection is only an invisible key in the applications list, and the lender's review window is an engine constant that no desk shows.

## What the prompt asks for

- Engage an accountant for a tax filing, a depreciation election and a lender-ready cash-flow projection.
- Make the wait and deadline real: a five-day reply against the lender's day 1-30 review window.
- Teach the trade-off between §179, bonus depreciation and MACRS without tax-code knowledge.
- Keep the fee honest: $200 posts once, duplicate requests do not double-bill, a late or stale engagement has consequences.
- Show the projection as a document that actually feeds the lender package.
- Guided Farm: Finance -> Professionals -> Accountant, a tax desk with election cards, a lender package row, a pending-engagement card and an engagement report.
- Manual: consultation form, tax election form, lender package filing and a professional-fee ledger line.
- AI cockpit: the deadline math, the wait, the applied election and the filed package, with a decision line.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = reachable through a generic desk, form or raw value but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Finance -> Professionals -> Accountant entry | no | partial | partial | No professional directory exists; the only path is the generic specialist form (`action-catalog.ts:2694-2716`). |
| $200 fee, five-day reply, deliverables | partial | partial | partial | `SPECIALISTS.accountant` is $200/5 days (`consultation.ts:61-68`) and the tool description lists it (`registry/consultation.ts:165`); the reply card shows the fee after booking (`info-desk.tsx:305-310`). |
| Deadline card and lender review window | no | no | no | The lender shelf publishes only the next covenant check day (`finance-desk.tsx:240-352`, `:268`); `LenderDeskView` has no review window (`protocol.ts:1862-1873`), although the engine defines the day 1-30 window (`lender.ts:45-48`). |
| Pending engagement tracker (day 1 of 5) | partial | partial | partial | The generic reply card shows a day countdown, reply state and stale day (`info-desk.tsx:268-303`), not a per-day progress list, documents received or a locked fee line. |
| Engagement report: filing, election comparison, projection | no | partial | no | The accountant reply derives a projection and tax deliverables (`consultation.ts:644-711`), and `verifiedProjectionDocumentKeys` reads them (`:1690-1708`), but no frontend view renders them; the Tax sheet shows only the year position and verbs (`finance-desk.tsx:354-411`). |
| Election cards with side-by-side impact | no | partial | no | `set_tax_election` is a raw form with `assetClass`, `expensingLimitCents` and `assetCostCents` (`finance-tax.ts:105-156`), launched from the Tax sheet verbs (`finance-desk.tsx:363-370`). `taxElectionState` computes the comparison (`tax.ts:182-212`) but the UI shows none of it. |
| Attach projection to the lender package | no | partial | no | `file_lender_package` accepts a verified artifact id (`finance-credit.ts:602-720`); the lender shelf has no package rows or completeness (`finance-desk.tsx:240-352`), and `lenderPackageStatus` is not projected (`lender.ts:110-125`). |
| Duplicate request dedupe | partial | partial | partial | The engine rejects a repeated `requestKey` or an identical brief within the window (`consultation.ts:417-448`); `requestKey` sits under More arguments (`registry/consultation.ts:83`; `action-dialog.tsx:672-680`). |
| Late/stale consequence visible | no | no | no | `MIN_PROJECTION_QUALITY` gates the deliverable (`consultation.ts:141,662-686`) but no UI shows a stale or late projection. |
| Cancellation preview | partial | partial | partial | `cancelConsultation` refunds before arrival and forfeits after (`consultation.ts:1529-1645`), but it is a raw action with no preview line. |
| Professional-fee ledger line | partial | yes | partial | The fee posts to `professional_fees` (`consultation.ts:523-540`), visible only in the generic journal/ledger (`journal-panel.tsx`). |
| Accountant standing visible | no | no | no | `accountant` is not a `COUNTERPARTY` key (`reputation.ts:16-40`), so no standing record or panel can exist. |
| AI decision line for timing | no | no | no | `domainOfTool` has no `manage_consultation` mapping (`decision-trace.ts:94-103`); the panel groups tool calls by domain only (`decision-trace-panel.tsx:351-381`). |

## Gaps

- There is no accountant surface at all: no panel, no fee or lag summary, no deliverables list and no entry from Finance (`finance-desk.tsx:240-411` shows only the lender shelf and tax sheet).
- The five-day lag cannot be planned against the lender window because the window is not projected; only `nextCovenantCheckDay` is shown (`protocol.ts:1862-1873`; `finance-desk.tsx:268`), even though the window constants exist (`lender.ts:45-48`).
- The projection is generated (`consultation.ts:644-711`) but invisible: `programs-desk.tsx:456-457,550` shows applications as a count, so a student cannot see, read or attach the document.
- `lenderPackageStatus` with its missing-document list (`lender.ts:110-125`) never reaches the desk, so package completeness is unknowable before filing.
- The Tax sheet shows the result but not the decision: no §179/bonus/MACRS cards and no dollar impact (`finance-desk.tsx:354-411`; the computation exists at `tax.ts:182-212`).
- The election form asks for an asset class string and cents values, not an asset picker with a prefilled basis (`finance-tax.ts:105-156`).
- The reply's tax deliverables are keyed into the applications list (`consultation.ts:719-753`), which reads as a hidden side effect rather than a report.
- No duplicate warning appears in the form; the rejection arrives after Submit (`consultation.ts:417-448`).
- No engagement receipt states the fee, reply day, documents received and what will arrive.
- The accountant has no standing record, so the prompt's "standing in the panel and directory" cannot be satisfied without a core key (`reputation.ts:16-40`).
- (new) The reply card now shows reply state and a stale day (`info-desk.tsx:288-298,333-338`), but it carries no documents-received line, so a student cannot tell a ready engagement from a ready reply with a bad projection.

## Proposed UX

- **Finance -> Professionals row.** A compact directory card: "Accountant · $200 · replies in 5 days · finance specialist", a deliverables line ("tax filing, depreciation election, cash-flow projection") and a deadline ribbon that turns amber inside the lender window.
- **Engagement composer.** What the accountant will read (books, inventory, asset basis), a brief with a counter, a duplicate warning when one is pending, and one block before Confirm: fee, reply day, lender deadline, and "arrives in time: yes/no".
- **Engagement tracker.** A real list, not a spinner: requested -> day 1 of 5 -> ... -> ready, with the reply day fixed and the fee line locked.
- **Report card.** Filing summary, a projection document with a "prepared by accountant" stamp, an accuracy note and "Attach to lender package".
- **Tax desk.** Asset list with basis, three cards - "Deduct now (§179)", "Bonus depreciation", "Spread over years (MACRS)" - each showing immediate deduction, future depreciation and an estimated tax effect in dollars labelled "estimate". The accountant's hint is labelled "advice", never a default.
- **Projection document.** A one-page cash-flow chart plus a data table, its basis day, its quality, and the source consult id.
- **Lender package checklist.** Rows for each required document with pending / ready / attached / stale, the projection row linking back to the report.
- **Receipts.** The engagement receipt states the fee, reply day, documents received and what will arrive; an election receipt states the choice, tax now versus later and the redrawn projection.

## Data and server needs

- Project `lenderPackageStatus` (`lender.ts:110-125`) and the review window (`lender.ts:45-48`) into `LenderDeskView` (`protocol.ts:1862-1873`).
- Publish the accountant's deliverables with their document keys and quality instead of hiding them in `programsState.applications` (`consultation.ts:644-711,1690-1708`).
- Add `taxElectionState` (`tax.ts:182-212`) to the tax desk view so the three elections can be compared without recomputation.
- Extend `TaxDeskView` (`protocol.ts:1880-1887`) with the filing window start (`tax.ts:703-704`) and the days remaining.
- Extend `ConsultationAlert` (`consultation.ts:1380-1419`) with `deliverables`, `replyDay` and a duplicate marker (the alert already carries `arrivalDay` and `secondOpinion`).
- Add an accountant standing key or state explicitly that the accountant is standing-neutral (`reputation.ts:16-40`).
- Surface the filing-window and projection-quality errors as structured data (`finance-tax.ts:170-179`; `consultation.ts:662-686`).

## Accessibility

- Election cards use plain-language titles with the tax term in a subtitle, and card names match their visible titles.
- The projection chart has a data-table alternative and a text summary.
- Deadline countdowns are text plus a progress bar, with an announced warning at five days.
- Money in dollars; percentages are labelled "tax rate" or "premium".
- The engagement tracker is a real list for screen readers, not a spinner.
- At 360 px the three election cards stack in one column with no horizontal overflow, and the projection table scrolls inside its own labelled region.
- Axe is clean for serious/critical, and the deadline warning is visible text as well as a ribbon.

## Player mental model and learnability

- **Prerequisites:** the student knows the lender has a review window and that tax has deadlines, even without tax-code knowledge.
- **Likely misconception:** "the accountant files instantly." The five-day reply must beat the lender window, and the panel shows the reply day on a calendar.
- **First success:** engage once, wait five days, apply one election and attach the projection to the lender package.
- **Teaching order:** the deadline, the fee and lag, the election trade-off, then the projection as a document.
- **Safe practice:** the election comparison is a preview until applied, so a student can compare §179, bonus and MACRS without committing.

## Usability risks

- **Engaging too late for the lender window** - prevention: a blunt warning if the reply would arrive after day 30; recovery: file incomplete at the 80% limit or wait, with both explained (`lender.ts:45-48,57-61`).
- **Double-billing a duplicate request** - prevention: the composer warns when an engagement is pending and dedupes by request key; recovery: "Already requested - reply on Day X" with no second charge (`consultation.ts:417-448`).
- **Choosing an election without understanding the trade-off** - prevention: each card shows immediate deduction, future depreciation and a dollar effect in plain titles; recovery: the projection updates after applying and can be revised.
- **Treating a stale projection as lender-ready** - prevention: the package row shows pending / ready / attached / stale; recovery: a stale row names what is missing.
- **An estimated tax effect read as a filed number** - prevention: every card dollar effect carries "estimate" and the projection carries an accuracy note; recovery: the applied election's receipt shows what actually posted.
- **A disabled Apply with no reason** - prevention: a blocked election says why (documents missing, engagement pending) on the card itself; recovery: the engagement card links to the fix.

## Emotional experience and pacing

- **Before:** pressure - the lender wants a clean package and the tax desk is full of choices.
- **During:** patient planning around a five-day wait that cannot be rushed.
- **After:** confidence when the projection is stamped and attached before the deadline.
- **Peak and ending:** the election comparison resolving into a choice is the peak; the attached projection in the lender package is the ending. Remove the feeling that the fee buys an instant answer.

## Juice and feedback moments

- **Engagement tracker advances** (Guided Farm 1 / Manual 1 / AI 0): day-by-day progress with the reply day fixed; reduced motion: same list; sound: none.
- **Report arrives** (Guided Farm 2 / Manual 1 / AI 0): the reply card opens with a filing summary and the projection document; reduced motion: static card; sound: soft chime, opt-in.
- **Election applied** (Guided Farm 2 / Manual 1 / AI 0): the tax desk shows the new choice and the projection redraws; reduced motion: final numbers; sound: stamp click, opt-in.
- **Package row attached** (Guided Farm 2 / Manual 1 / AI 0): the lender checklist row fills to complete; reduced motion: instant fill; sound: none.

## Open questions

- Can a student explain why a lower immediate deduction might still be right for an asset?
- Is the five-day lag best taught by a calendar or by a countdown on the engagement card?
- Should a late engagement be allowed at all, or does the warning need to be a hard stop?

## Acceptance criteria

- [ ] A student can engage the accountant, wait the five days, apply an election and attach the projection to the lender package.
- [ ] The fee posts once; a duplicate request does not double-bill.
- [ ] The reply day and the lender deadline are visible before committing.
- [ ] A late engagement is warned about, and a stale projection is marked in the package.
- [ ] Election cards explain the trade-off in plain language with dollar impacts.
- [ ] The projection is inspectable as a document and as a table.
- [ ] Failed or cancelled engagements leave cash and NAV intact.
- [ ] No hidden machine, worker, field or herd dependency is implied.
- [ ] The engagement and election receipts stay in-dialog until dismissed, and a duplicate request is deduped with no second charge.
- [ ] The reply day and the lender deadline sit side by side before Confirm, and a late reply is warned, not discovered.
- [ ] Election inputs are bounded, unit-labelled and defaulted from the asset; every dollar effect is labelled an estimate and the hint is labelled advice.
- [ ] The projection is readable as a document and as a data table at 360 px with no page overflow, targets meet 44 px, and every card is keyboard reachable.
- [ ] Axe is clean for serious/critical, card names match visible titles, and a test names the five-day lag and the no-double-bill rule.

## Core dependencies (out of scope)

- The full tax code, depreciation rules, lender credit mechanics and how strongly an accountant's accuracy/bias draw degrades a filing are engine-owned. The UX translates the outcome, not the code.
- Whether a projection is required versus optional for the lender package is a core credit rule; the UI reflects it.
- A named accounting firm identity and portrait would be catalog content, not gameplay logic.
