# Liquidity-manager farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/34-liquidity-manager-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — a strong treasury read-out, an incomplete treasury workflow.** The Finance desk publishes cash, NAV, debt/NAV and collateral coverage gauges (`src/_astro/src/components/game/finance-desk.tsx:1115-1118`, `855-871`), credit line and emergency credit (`src/_astro/src/components/game/finance-desk.tsx:1176-1232`, `413-482`), NAV breakdown (`src/_astro/src/components/game/finance-desk.tsx:1432-1453`), covenants (`src/_astro/src/components/game/finance-desk.tsx:1951-1980`), obligations and a finance calendar (`src/_astro/src/components/game/finance-desk.tsx:1679`, `1775-1782`), and the catalog offers borrow, repay, refinance and collateral actions (`src/_astro/src/game/action-catalog.ts:1393-1411`, `1370-1390`). Missing are the specifically requested workflow pieces: a payables-only cash projection with an explicit "not included" list, a per-obligation pay action, a covenant remedy with a visible cost, a lender-package gate, and a season solvency verdict. The player can *read* their position precisely; they cannot yet run the tight-week playbook the prompt describes.

## What the prompt asks for

- A Cash room header with cash, debt, NAV in both bases, payable wall, rating, headroom and covenants in one glance.
- A payables-only projection sorted by date with a plain statement of what it does not model (receivables, scheduled income).
- Borrow/repay/refinance with state-derived rates and terms, bounded amounts, headroom shown live, and a "pay full" shortcut.
- A credit card stack: operating line, term loan, emergency micro with limit, drawn, rate, next payment, headroom and a verb.
- Covenant board with threshold, current value, headroom, status and last check; lender packages and collateral pledge/release.
- Alerts inbox where each warning leads to its exact next tool; no high-severity alert truncated.
- In-dialog receipt for every borrow/repay/refinance/payment with cash and debt settling together; deal (rate, fees, cash in, debt after, covenant effect) visible first.
- Season recap stating solvency and bankruptcy classification with both NAV bases.
- Pickers for loans, collateral and payables with state; disabled options say why; "not projected" never reads as zero.
- Keyboard cash room → card → dialog → confirm, non-colour covenant status, tabular money, text chart summaries, reduced motion, 360 px and axe-clean.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic form, a flat fact or a raw slice; **no** = nothing in the dashboard; **n/a** = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cash room header (cash, debt, NAV, rating) | partial | partial | no | Cash/NAV/line chips `src/_astro/src/components/game/finance-desk.tsx:1115-1118`; credit rating note `680-685`; no single "cash room" header. |
| NAV both bases / breakdown | partial | partial | no | `navBreakdown`, buckets and residual line `src/_astro/src/components/game/finance-desk.tsx:1432-1453`; `navBreakdown` `src/_astro/src/game/finance-plan.ts:443`. |
| Debt / NAV and collateral coverage gauges | yes | yes | no | Gauges and tones `src/_astro/src/components/game/finance-desk.tsx:855-871`. |
| Credit line + emergency micro | yes | yes | no | Credit line panel `1176-1232`; `EmergencyCreditCard` `413-482`; `emergencyCredit` `src/_astro/src/game/finance-plan.ts:876`. |
| Borrow / repay / refinance | partial | partial | no | Actions `borrow_operating_line`, `repay_operating_line`, `refinance_loan` `src/_astro/src/game/action-catalog.ts:1393-1411`; generic dialog only. |
| Rate shown as engine-owned, not editable | partial | partial | no | Credit facts rendered as `FieldList`/derived gauges `src/_astro/src/components/game/finance-desk.tsx:1176-1304`; no explicit "set by lender" copy. |
| Payable wall with per-item pay action | partial | partial | no | Obligations panel `1679`; `obligationRows` `src/_astro/src/game/finance-plan.ts:967`; no pay verb. |
| Payables-only cash projection | no | no | no | No `project_cash_flow` action in the client catalog; no projection drawer. |
| Finance calendar / deadlines | yes | yes | no | `CalendarStrip` and "no upcoming…" empty line `src/_astro/src/components/game/finance-desk.tsx:1775-1782`; `financeCalendar` `src/_astro/src/game/finance-plan.ts:744`. |
| Covenant board (threshold/value/headroom/status) | partial | partial | no | `covenantRows` `src/_astro/src/game/finance-plan.ts:322`; rows and empty state `src/_astro/src/components/game/finance-desk.tsx:1951-1980`. |
| Collateral pledge / release | partial | partial | no | `pledge_collateral`, `release_lien`, `pay_off_lien` `src/_astro/src/game/action-catalog.ts:1370-1390`; collateral shelf `src/_astro/src/components/game/finance-desk.tsx:1877`. |
| In-dialog receipt with cash+debt together | partial | partial | no | Shared receipt `src/_astro/src/components/game/action-dialog.tsx:492-506`, `1129`; no credit-specific paired rows. |
| Settlement / insolvency view | partial | partial | no | Priority, recovery, discharge and recap tabs `src/_astro/src/components/game/settlement-desk.tsx:48-50`, `220-223`. |
| Season solvency recap | no | no | no | Generic season recap `src/_astro/src/components/game/season-recap.tsx`; no solvency verdict. |
| AI job view of credit runs | no | no | partial | Decision trace by domain `src/_astro/src/components/game/decision-trace-panel.tsx:122-160`. |
| Keyboard / non-colour / tabular / 360 px | partial | partial | n/a | Native controls and derived gauges; `tabular-nums` on money; reduced motion `src/_astro/src/styles/global.css:216`. |

## Gaps

- **No payables-only projection.** The prompt's most distinctive teaching surface — a dated payable table against cash with an explicit "receivables and scheduled income are not included" — has no counterpart; the finance calendar shows deadlines only (`finance-desk.tsx:1775-1782`).
- **No per-obligation pay action.** `obligationRows` is read-only (`finance-plan.ts:967`); there is no wall row with a pay verb, so "watch the wall shrink" is unavailable.
- **Credit workflow is generic.** Borrow/repay/refinance exist as catalog entries (`action-catalog.ts:1393-1411`) but are opened through the general form (`action-dialog.tsx:117-165`); the prompt's card stack with live headroom, rate source and paired cash/debt receipt is not a purpose-built surface.
- **No covenant remedy or lender-package gate.** Covenants are rendered as rows (`finance-desk.tsx:1951-1980`) with no "cure" action, missing-document checklist, or freeze reason.
- **Rate source is implicit.** The desk shows derived values and gauges (`finance-desk.tsx:1176-1304`) but never states that the rate is set by the lender from rating, so a player could read it as a chosen field.
- **No solvency verdict.** The settlement desk has priority/recovery/discharge tabs (`settlement-desk.tsx:48-50`) but the season recap does not state solvency or bankruptcy classification with both NAV bases.
- **IDs on surfaces.** `finance-desk.tsx` and receipts expose raw ids in monospace.

## Proposed UX

Reuse the Finance desk, Settlement desk, plan tray and shared action dialog; add a **Cash room** view at the top of the Finance desk, not a new desk.

- **Cash room header:** a big cash number, debt, NAV with a basis toggle, debt/NAV and collateral-coverage gauges already computed (`finance-desk.tsx:855-871`), rating chip, covenant light and next payable chip — all with words and units.
- **Payable wall:** turn `obligationRows` into horizon-sorted rows grouped by week, each with amount, date, funding source and a **Pay** verb that opens the action form prefilled; a week total sits under each group.
- **Projection drawer:** a simple table of known payables by date against cash on hand, a highlighted shortfall band, and a fixed note: "This projection lists known payables only; receivables and scheduled income are not included." An unscheduled payable reads "not projected", never 0.
- **Credit card stack:** one card per product (operating line, term, emergency micro) with limit, drawn, **rate shown read-only with "set by your lender from your rating"**, next payment, headroom and a request/repay verb. Amount fields bounded to headroom or balance, `$` chip, "pay full" shortcut, live remaining headroom under the field.
- **Covenant board:** add threshold, current value, headroom, status and last check, plus a **cure** action priced before confirm and a lender-package checklist that names missing documents under a disabled file action.
- **Collateral shelf:** each asset with pledged value, lien holder and release/pay-off action; a blocked sale names the loan and links to release.
- **Receipt:** reuse the shared receipt with cash and debt rows settling together, rate and fees, covenant light after, and "Do another".
- **Season recap:** append cash, debt, NAV both bases, interest/fees, covenants hit/missed and a plain solvency verdict with bankruptcy classification if reached.
- **Mode fit:** Guided Farm at juice 2 (surviving a tight window at 3); Manual at level 1 with precise tables; AI cockpit at 0–1 with a job row of credit request, disbursement, interest accrual, covenant check and rejection code.

## Data and server needs

- Project a payables-only cash table and label the exclusion; keep receivables/scheduled income out rather than estimating them.
- Publish rate source and term as engine state; the UI must not offer an editable rate.
- Publish covenant threshold, value, headroom, last check, remedy cost and lender-package completeness.
- Publish per-obligation pay/prefill and a paired cash+debt posting line; add the solvency verdict to the recap from settlement state.
- `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`) already protects seeds; balances, covenants and ratings are safe to display.

## Accessibility

Keyboard path: Cash room → card → amount → confirm, focus trapped and restored (`action-dialog.tsx:166`); payable wall navigable by arrows. No colour-only covenant/cash status — light, icon and word ("Watch — 92% of threshold"). Money tabular with currency unit and cents; dates written out with relative days. Cash-over-time and NAV-bucket charts get text summaries and table toggles. Reduced motion turns off counters and warning pulses; values appear final (`global.css:216`; `juice.ts:11-34`). At 360 px the header stacks number over number, wall and cards go one column, no overflow, card verbs and rows are 44 px targets; axe-clean on the Cash room and an open credit dialog, with the amount field named "Amount, dollars".

## Player mental model and learnability

- **Prerequisites:** a loan has a principal, rate and due date; cash on hand differs from wealth; obligations arrive on dates.
- **Likely misconception:** cash equals profit, or a higher line is free money. Put cash, debt and NAV side by side and show debt after every draw.
- **First success:** paying one payable and seeing the wall shrink.
- **Teaching order:** payables → projection → operating line → interest → term credit → covenant → collateral.
- **Safe practice:** practice mode; every borrow/repay/refinance previewed; nothing submitted without confirm.

## Usability risks

- **Projection trusted as a full forecast** - prevention: payables-only label and "not included" list; recovery: financial report shows historical cash flow.
- **NAV assumed to equal cash or resale** - prevention: basis toggle labels contents, cash line stays separate; recovery: bucket breakdown.
- **A lien block looks like a bug** - prevention: name the loan and release tool; recovery: link to release.
- **Trust risk: pending disbursement counted as cash** - prevention: pending credit in its own "coming" lane; recovery: balance updates only when posted.
- **Missing projection value read as zero shortfall** - prevention: "not projected" and list it; recovery: historical cash flow.
- **Rate looks player-chosen** - prevention: read-only engine value with source; recovery: credit status panel explains drivers.
- **Disabled covenant row with no reason** - prevention: "missing: balance sheet" under it; recovery: checklist links the document.

## Emotional experience and pacing

- **Before:** alertness — the farm is a business and the week has a shape.
- **During:** steady care reading a covenant or comparing a draw to repayment; tension at a breach warning.
- **After:** relief when the wall clears; resolve when a month is tight but survived.
- **Peak and ending:** surviving a tight window without breach is the peak; the solvency verdict is the ending. Remove panic: every alert has a next action and a number.

## Juice and feedback moments

- **Payment posts** (level 2): cash and debt rows settle together, wall row folds away; reduced motion: final values; sound: soft ledger click, opt-in.
- **Covenant warning** (level 2): light turns watch with headroom number and cure action; reduced motion: static light; sound: one low note, opt-in.
- **Loan closes** (level 3): collateral chip releases, debt bar empties; reduced motion: static final state; sound: quiet completion, opt-in.
- **Tight window survived** (level 3): week total clears, recap marks green; reduced motion: static mark; sound: quiet exhale, opt-in.

## Open questions

- How much accounting must a student know before the covenant board is meaningful, given covenants are currently raw rows?
- Should the desk lead with cash flow or NAV for a first-time player when both are already on the header?
- Is emergency micro credit a lesson or a crutch — and should it be introduced only after a first tight window?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Expensive actions have preview and confirmation; result in journal/inbox.
- [ ] Projection is labelled payables-only and lists what it does not model.
- [ ] Credit preview shows rate, fees, cash in, debt after and covenant effect from engine values.
- [ ] Every payable row shows date and funding source; no high-severity alert is truncated.
- [ ] Covenant status shows threshold, value, headroom and next remedy.
- [ ] A lien block names the loan and offers release.
- [ ] Cash and debt reconcile to the ledger after each borrow/repay.
- [ ] Recap states solvency and bankruptcy classification with both NAV bases.
- [ ] No raw tool name, engine id or JSON on surfaces; entities are named.
- [ ] Amounts bounded by headroom/balance, unit-labelled, defaulted; over-limit errors at the field.
- [ ] Cash, debt, headroom and covenant state sit beside the choice; scope visible on the drawer.
- [ ] Borrowing ends in an in-dialog receipt; a test names it: drawing the line updates cash and debt together and the covenant headroom after.

## Core dependencies (out of scope)

- Underwriting, credit products, rates, caps, denial reasons, disbursement timing and interest accrual are engine authority.
- Covenant thresholds, tests, remedies, borrowing base, collateral eligibility and lien enforcement are engine rules.
- Night finance order, payable items, overdraft distress and bankruptcy classification are engine authority.
- Ledger postings, NAV computation and invariant checks are engine state the UI reads.
- Any value the engine does not publish (e.g. private approval odds) keeps an honest unavailable state, not a UI estimate.
