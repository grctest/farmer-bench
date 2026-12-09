# Farm lender - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-17-farm-lender.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Credit tools, lien tools and the deadline list exist, but there is no lender desk, package checklist, covenant dashboard or standing badge, so the six-document window and the day-306 check are invisible until they fail.

## What the prompt asks for

- Build a credit relationship: request credit, file a complete six-document package inside the day 1-30 window and keep the operating line healthy.
- Make the day-306 covenant check a real, legible event with seven covenants and five thresholds as gauges.
- Teach the cost of gaps: incomplete package means a lower limit and higher spread; breach means a waiver fee and step-up.
- Protect the borrower: a pledged asset blocks its sale until the lien is released.
- Show the four standing bands and how real behaviour moves terms.
- Provide a lender desk header, package checklist, review-window timeline, covenant dashboard, collateral ledger, guarantee quote and action cards.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Credit health metrics versus thresholds | partial | partial | no | `Hud` shows cash/debt/NAV; no working capital, D/NAV or current ratio |
| Request credit | no | partial | partial | `request_credit` is a generic tool; Guided only via "More tools" |
| File a six-document package | no | partial | no | `file_lender_package` form; no checklist of documents or sources |
| Review-window timeline | no | no | no | `DeadlineList` shows individual deadlines, not the day 1-30 / 275 / 306 season bar |
| Covenant dashboard | no | no | no | No covenant projection |
| Pledge collateral / lien guard | no | partial | no | `pledge_collateral`, `release_lien`, `pay_off_lien` forms; a blocked sale is a tool error |
| Standing badge | no | no | no | `reputation` is skipped by `records.ts` |
| Guarantee quote | no | partial | no | Underlying tool exists only as a generic form; no fee/discount/break-even card |
| Denial / returned payment / supplier hold cards | partial | partial | no | `record_credit_denial`, `record_returned_payment`, `clear_supplier_hold` are generic tools |

## Gaps

- `Guided Farm`: no Finance -> Lender desk, no credit health header and no package checklist. Credit actions are buried in "More tools".
- No package checklist with six rows, sources and statuses, and no deep links to where each document is produced (including the accountant projection).
- No season timeline marking day 1-30 review, day 275 operating-line due and day 306 covenant check with today's marker.
- No covenant dashboard with seven rows, thresholds, pass/fail and plain-language explanations.
- `filing receipt`: the 80% limit and +1 point spread are returned by the tool but only as raw details.
- `Sale of pledged asset`: blocked by the engine but the UI does not show a lien banner or a release path.
- `AIScreen`: no decision line recording terms before and after; transcript lists tool names.

## Proposed UX

Add a **Finance -> Lender desk** in the Guided Farm.

- **Header:** standing badge (STRONG / STABLE / WATCH / RESTRICTED), current line limit, spread, next deadline, and four metric chips (working capital, D/NAV, current ratio, capex headroom) with threshold markers.
- **Package checklist:** six rows with document name, source, status (missing / ready / attached / stale) and a deep link; a progress ring ("4 of 6").
- **Review-window timeline:** season bar with day 1-30 review, day 275 due and day 306 covenant check; today's marker moves.
- **Covenant dashboard:** seven rows with name, threshold, current value, pass/fail and a plain-language explanation; five key thresholds summarised on top.
- **Collateral ledger:** pledged assets, lien holder, value, release conditions and a sale-blocked badge.
- **Guarantee quote:** "Pay $X to reduce your rate by 2.00%" with a break-even in months.
- **Action cards:** denial, returned payment and supplier hold each explain what happened and the next valid move.

Primary flow: cash-flow warning -> assess metrics -> prepare six documents -> file in window -> manage collateral -> day 306 review -> plan next year.

## Data and server needs

- Add a `lender` projection to `TurnContext`: credit metrics with thresholds, line limit, spread, standing band, package rows with sources/status, season deadlines, covenants with values, collateral liens and guarantee quote.
- Add `counterparties` standing (from `state.reputation`, currently skipped by `records.ts`).
- Expose the filing receipt fields (`limitPct`, spread delta) as typed data and render them before and after filing.
- Add a `lien` field per asset so sale outlets can show a banner instead of a generic error.
- Add `CreditDeskView`, `CovenantView` and `PackageRowView` to `protocol.ts`; persist package state so a stale projection is visible.

## Accessibility

- Covenant gauges pair a number, a threshold and a word; red/amber/green is never the only signal.
- The season timeline has a text list of deadlines beside the bar.
- Money is dollars; ratios read "0.6 (limit 0.6)" with a hint; percentages are labelled as spread.
- The package checklist is a real list with statuses read by screen readers.
- Dialogs trap focus and return it; the filing receipt is announced.
- Reduced motion removes sliding timeline markers; the date text remains.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can file a lender package inside the window and see their terms change.
- [ ] The six documents and their sources are visible, with missing items clearly marked.
- [ ] An incomplete package shows the 80% limit and +1 point spread before and after filing.
- [ ] The day-306 check lists each covenant's result and any waiver fee.
- [ ] A pledged asset cannot be sold until the lien is released, and the path is clear.
- [ ] The guarantee quote shows both the fee and the rate discount with a break-even.
- [ ] Standing bands move on real events and are visible.

## Core dependencies (out of scope)

- Credit pricing, covenant math, collateral valuation and the guarantee economics are engine-owned; the UX presents them faithfully.
- The lender catalog is a stub with no named lender; a named provider identity would be catalog/content work.
- Full tax and accounting depth belongs to the accountant engagement; the lender desk only consumes the projection it produces.
