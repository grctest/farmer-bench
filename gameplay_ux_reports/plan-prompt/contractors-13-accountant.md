# Accountant - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-13-accountant.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The accountant consult, tax election, tax filing and lender-package filing all exist as tools, but the dashboard has no tax desk, no election comparison, no engagement tracker and no projection document, so the five-day lag against the lender window cannot be planned visually.

## What the prompt asks for

- Engage an accountant for a tax filing, a depreciation election and a lender-ready cash-flow projection.
- Make the wait and the deadline real: a five-day reply against the lender's day 1-30 review window.
- Teach the trade-off between §179 immediate deduction, bonus depreciation and MACRS without requiring tax-code knowledge.
- Keep the fee honest: $200 posts once, duplicate requests do not double-bill, a late or stale engagement has consequences.
- Show the projection as a document that actually feeds the lender package.
- Provide a Finance -> Professionals entry, a tax desk with election cards, a package checklist row, a pending-engagement countdown and an engagement report.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See the lender window and tax deadline | partial | partial | partial | Deadline chips and obligations in `finance-desk.tsx:486` and `finance-desk.tsx:1020`; finance calendar `finance-desk.tsx:1073` |
| Engage the accountant | partial | partial | partial | Generic specialist action `action-catalog.ts:1250`; consult records in `info-desk.tsx:33`; tool `registry/consultation.ts:39` |
| Track the five-day reply | partial | partial | partial | Record fields and `CONSULT_REPLY_READY` notice `consultation.ts:683`; no engagement tracker |
| Compare §179 / bonus / MACRS | no | partial | no | `set_tax_election` `finance-tax.ts:106` is a schema form; no side-by-side impact |
| Apply an election | no | partial | partial | `set_tax_election` quick action is picked up by the "tax" filter `finance-desk.tsx:43`; no plain-language cards |
| File taxes | no | partial | partial | `file_tax_return` `finance-tax.ts:161`; appears as a generic finance action |
| Attach the projection to the lender package | no | partial | no | `file_lender_package` `finance-credit.ts:599` requires a verified artifact; it does not match `FINANCE_ACTION` `finance-desk.tsx:43`, so it is not even a quick action |
| Duplicate-request dedupe | partial | partial | partial | Engine `requestKey` and brief-window dedupe `consultation.ts:356`; the form sends no key and shows no "already requested" |
| Fee/standing outcome on cancel | partial | partial | no | `cancel` action `registry/consultation.ts:258`; accountant fees are refundable `consultation.ts:1424`; no confirmation copy |
| Accountant standing | no | no | no | No reputation effect exists for the accountant, and no UI states that |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- `Guided Farm`: no Finance -> Professionals entry and no tax desk. The accountant is a specialist line (`action-catalog.ts:1250`) whose records land in `InfoDesk`, while `FinanceDesk` filters only `FINANCE_KIND` (`finance-desk.tsx:41`), which does not match `consultation`, so the engagement is absent from the finance surface entirely.
- No engagement tracker: the five-day lag is only visible as an arrival day in a generic record, with no "requested -> 1 of 5 -> ready" progress, no locked fee line and no reply-day calendar.
- `set_tax_election` is a raw form over `assetClass`, `expensingLimitCents` and `assetCostCents` (`finance-tax.ts:106`), with no plain-language §179 / bonus / MACRS cards, no immediate-versus-future deduction comparison and no dollar tax effect.
- `file_tax_return` (`finance-tax.ts:161`) is a form with no filing-window countdown, no "already filed" state and no summary of what will be filed.
- `file_lender_package` (`finance-credit.ts:599`) demands a verified projection artifact id and rejects a name-only projection, but the UI offers no place to see, copy or attach that artifact; the record's `documentKey` is buried in flattened generic fields.
- No projection document view: the cash-flow report generated at reply time (`consultation.ts:578`) cannot be inspected as a chart or table, stamped, or marked stale.
- No lender package checklist row (pending / ready / attached / stale), so the player cannot see what the package still lacks.
- Duplicate dedupe exists in the engine (`consultation.ts:356`) but the composer neither warns about a pending engagement nor passes a `requestKey`, so a student can re-submit and hit an unexplained `DUPLICATE_CONSULT`.
- `AIScreen`: no decision line explaining the timing math (reply day versus day 30); the trace lists `manage_consultation` and `file_lender_package` as tool names.

## Proposed UX

Add a **Finance -> Professionals -> Accountant** panel and a tax desk beside the existing finance panels.

- **Panel header:** "$200 · reply in 5 days · finance specialist", a three-item deliverables list (cash-flow projection, tax election, filing summary), and a deadline ribbon that turns amber inside the lender window.
- **Engagement composer:** what the accountant will read (books, inventory, asset basis), a brief box with the 12-character minimum, and a duplicate warning: "Already requested - reply on Day X" with no second fee.
- **Engagement tracker:** requested -> 1 of 5 -> ... -> ready as a real list, a locked fee line, and "reply arrives on Day X" on a small calendar with the lender window shaded.
- **Tax desk:** asset list with basis, and three election cards - `Deduct now (§179)`, `Bonus depreciation`, `Spread over years (MACRS)` - each with immediate deduction, future depreciation and an estimated tax effect in dollars; a "recommended for this asset" hint comes from the accountant's reply and is labelled advice.
- **Projection document:** one-page cash-flow chart plus table, a "prepared by accountant" stamp, a quality/accuracy note, and `Attach to lender package`.
- **Lender package row:** "Accountant cash-flow projection: pending / ready / attached / stale", with a copyable artifact id and the missing-document list.
- **Late warning:** before committing, "This will arrive on Day 32, after the lender's Day 30 window" with `File as incomplete (80% limit)` or `Wait for next year`, both explained.
- **Filing summary:** what will be filed, the day-300 window state, and `File taxes` with a confirmation.

Primary flow: deadline card -> engage -> wait five days -> read the report -> compare elections -> apply -> attach the projection -> file.

## Data and server needs

- Add a `finance` extension to `TurnContext`: lender review window dates, tax election options with basis and dollar impacts, engagement status/reply day, projection document state and lender-package rows.
- Add `consultations` to the finance projection with accountant deliverables (`deliverable`, `taxDeliverables`, `quality`), the reply day and `requestKey` for dedupe; add consultation ids to `entity-options.ts`.
- Expose `ProjectionDocumentView` and `TaxElectionView` in `protocol.ts`, sourced from `buildCashFlowReport` (`consultation.ts:580`) and `taxElectionState` (`consultation.ts:579`) rather than recomputed in the browser.
- Share one lender package status projection between `FinanceDesk` and `file_lender_package` so attached/stale states cannot disagree with `verifiedProjectionDocumentKeys` (`consultation.ts:1574`).
- Add the missing `file_lender_package` and `manage_consultation` actions to the finance quick-action filter, or give them typed entries with prefill.
- Map the duplicate, insufficient-cash, late-window and missing-document codes to player copy with the next action.

## Accessibility

- Election cards use plain-language titles with the tax term as a subtitle ("Deduct now (§179)").
- The projection chart has a data-table alternative and a text summary; no value appears only in the chart.
- Deadline countdowns are text plus a progress bar, with an announced warning at five days.
- Money is dollars; percentages are labelled "tax rate" or "premium"; estimates are marked.
- The engagement tracker is a real list for screen readers, not a spinner.
- Forms keep required documents first and collapse optional notes; the brief counter is visible.

## Player mental model and learnability

- **Prerequisites:** the student knows the lender has a review window and that tax has deadlines, even without tax-code knowledge.
- **Likely misconception:** "the accountant files instantly." The five-day reply must beat the lender window, and the panel shows the reply day against the window.
- **First success:** engage once, wait five days, apply one election, and attach the projection to the lender package.
- **Teaching order:** the deadline, the fee and lag, the election trade-off, then the projection as a document.
- **Safe practice:** the election comparison is a preview until applied, so a student can compare §179, bonus and MACRS without committing.

## Usability risks

- **Engaging too late for the lender window** - prevention: a blunt warning when the reply day exceeds day 30; recovery: `File as incomplete (80% limit)` or `Wait for next year`, both explained.
- **Double-billing a duplicate request** - prevention: the composer warns when an engagement is pending and passes a request key; recovery: "Already requested - reply on Day X" with no second charge.
- **Trust risk - projected tax effects read as final** - prevention: election cards label dollar effects as estimates, the projection carries an accuracy note and a stamp, and the settled $200 fee is shown apart from the tax effect; recovery: after filing, the actual tax line is compared with the projection in the journal.
- **Treating a stale projection as lender-ready** - prevention: the package row shows pending / ready / attached / stale; recovery: a stale row names the missing artifact and links to a re-engagement.
- **Choosing an election without understanding the trade-off** - prevention: each card shows immediate deduction, future depreciation and a dollar effect in plain titles; recovery: the projection updates after applying and can be revised next crop year.

## Emotional experience and pacing

- **Before:** pressure - the lender wants a clean package and the tax desk is full of choices.
- **During:** patient planning around a five-day wait that cannot be rushed.
- **After:** confidence when the projection is stamped and attached before the deadline.
- **Peak and ending:** the election comparison resolving into a choice is the peak; the attached projection in the lender package is the ending. Remove the feeling that the fee buys an instant answer.

## Juice and feedback moments

- **Engagement tracker advances** (level 1): the day-by-day list ticks ("1 of 5") while the reply day stays fixed; reduced motion: same list; sound: none.
- **Report arrives** (level 2): the reply card opens with a filing summary and the projection document; reduced motion: static card; sound: soft chime, opt-in.
- **Election applied** (level 2): the tax desk shows the new choice and the projection redraws; reduced motion: final numbers; sound: stamp click, opt-in.
- **Package row attached** (level 2): the lender checklist row fills to complete; reduced motion: instant fill; sound: none. Manual stays at level 1, the cockpit at 0-1, evidence at 0.

## Open questions

- Can a student explain why a lower immediate deduction might still be right for an asset?
- Is the five-day lag best taught by a calendar or by a countdown on the engagement card?
- Should a late engagement be allowed at all, or does the warning need to be a hard stop?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can engage the accountant, wait five days, apply an election and attach the projection.
- [ ] The fee posts once; a duplicate request does not double-bill.
- [ ] The reply day and the lender deadline are visible before committing.
- [ ] A late engagement is warned about, and a stale projection is marked in the package.
- [ ] Election cards explain the trade-off in plain language with dollar impacts.
- [ ] The projection is inspectable as a document and as a table.
- [ ] Failed or cancelled engagements leave cash and NAV intact.
- [ ] No hidden machine, worker, field or herd dependency is implied.

## Core dependencies (out of scope)

- The full tax code, depreciation rules, lender credit mechanics and how strongly the accountant's accuracy draw degrades a filing are engine-owned (`consultation.ts:527`); the UX translates the outcome, not the code.
- Whether a projection is required versus optional for the lender package is a core credit rule (`finance-credit.ts:599`); the UI reflects it.
- A named accounting firm identity and portrait would be catalog content, not gameplay logic.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - consult reply card
- **Still open** (this report's own Gaps):
  - `Guided Farm`: no Finance -> Professionals entry and no tax desk. The accountant is a specialist line (`action-catalog.ts:1250`) whose records land in `InfoDesk`, while `FinanceDesk` filters only `FINANCE_KIND` (`finance-desk.tsx:41`), which does not match `consultation`, so the engagement is absent from the finance surface entirely. - _likely addressed - verify_ (wave: "consult reply card")
  - No engagement tracker: the five-day lag is only visible as an arrival day in a generic record, with no "requested -> 1 of 5 -> ready" progress, no locked fee line and no reply-day calendar. - still open
  - `set_tax_election` is a raw form over `assetClass`, `expensingLimitCents` and `assetCostCents` (`finance-tax.ts:106`), with no plain-language §179 / bonus / MACRS cards, no immediate-versus-future deduction comparison and no dollar tax effect. - still open
  - `file_tax_return` (`finance-tax.ts:161`) is a form with no filing-window countdown, no "already filed" state and no summary of what will be filed. - still open
  - `file_lender_package` (`finance-credit.ts:599`) demands a verified projection artifact id and rejects a name-only projection, but the UI offers no place to see, copy or attach that artifact; the record's `documentKey` is buried in flattened generic fields. - still open
  - No projection document view: the cash-flow report generated at reply time (`consultation.ts:578`) cannot be inspected as a chart or table, stamped, or marked stale. - _likely addressed - verify_ (wave: "consult reply card")
  - No lender package checklist row (pending / ready / attached / stale), so the player cannot see what the package still lacks. - still open
  - Duplicate dedupe exists in the engine (`consultation.ts:356`) but the composer neither warns about a pending engagement nor passes a `requestKey`, so a student can re-submit and hit an unexplained `DUPLICATE_CONSULT`. - _likely addressed - verify_ (wave: "consult reply card")
  - `AIScreen`: no decision line explaining the timing math (reply day versus day 30); the trace lists `manage_consultation` and `file_lender_package` as tool names. - _likely addressed - verify_ (wave: "consult reply card")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
