# The liquidity-manager farmer

## Verdict
Playable with manual fallback: every treasury, credit, covenant and collateral tool exists in Manual mode, but Guided Farm offers no finance actions, projections, loan list or covenant status, so solvency management is an expert-only exercise.

## Player loop
1. Read the payable wall, NAV breakdown, financial report, credit status, lender status and profit levers each round.
2. Project cash flow over the horizon and identify shortfall windows.
3. Draw or repay the operating line; request term credit or emergency micro credit within caps.
4. Service interest and principal; refinance when terms are better; keep cash from going negative.
5. File lender packages, pledge or release collateral, and keep covenants satisfied.
6. Survive a tight window, repeat it, and verify terminal cash, debt, both NAV bases and bankruptcy classification.

## Required actions
- Orientation: `get_upcoming_obligations`, `get_nav_breakdown`, `get_financial_report`, `get_credit_status`, `get_lender_status`, `get_profit_levers`.
- Projection: `project_cash_flow`.
- Borrowing: `borrow_operating_line`, `request_credit`, `request_emergency_micro`.
- Servicing: `repay_operating_line`, `refinance_loan`, Night interest and term service.
- Covenants: `file_lender_package`, `pledge_collateral`, `release_lien`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| `get_upcoming_obligations` | Partial (Journal deadlines list) | Yes | Job only | Deadline rows show amount/days but no enabling tool in Guided |
| `get_nav_breakdown` | Partial (HUD NAV only) | Yes (inbox) | Job only | No breakdown by asset/liability |
| `get_financial_report` | Missing | Yes | Job only | No cash-flow statement view |
| `get_credit_status` | Missing | Yes | Job only | No products, rates, caps or eligibility |
| `get_lender_status` | Missing | Yes | Job only | No covenant/borrowing-base panel |
| `project_cash_flow` | Missing | Yes (payables-only tool) | Job only | No projection chart or shortfall warning |
| `borrow_operating_line` / `repay_operating_line` | Missing | Yes | Job only | No draw/repay controls |
| `request_credit` / `request_emergency_micro` | Missing | Yes | Job only | No product picker or document checklist |
| `refinance_loan` | Missing | Yes, free-text loan id | Job only | No loan list to pick from |
| `file_lender_package`, `pledge_collateral`, `release_lien` | Missing | Yes, free-text ids | Job only | No covenant workflow |

## Critical gaps
1. **No treasury surface in Guided Farm.** The action catalog (`src/_astro/src/game/action-catalog.ts:41`) has no finance, credit, lender or collateral action; the HUD only prints cash, debt and NAV (`src/_astro/src/game/view-model.ts:156-163`).
2. **The payable wall is a static list.** Guided's deadlines tab shows kind, days and amount but no enabling tool and no projected shortfall (`src/_astro/src/components/game/journal-panel.tsx:261-285`); there is no cash-flow projection.
3. **No loan or covenant inventory.** Loan ids are free text in Manual (`src/_astro/src/islands/PlayScreen.tsx:239-274`), so servicing, refinancing and collateral work require copying ids out of inbox text.
4. **No credit product comparison.** Rates, caps, required documents, down payment and processing lag are only returned by `get_credit_status`, which is buried in the tool browser.
5. **Covenant breach is invisible until it bites.** Nothing in either UI shows headroom, test dates or remedies before a failure.
6. **The AI cockpit cannot be configured for this persona or steered.** It launches a generic run/season job with no stance or prompt (`src/_astro/src/islands/AIScreen.tsx`; `src/_elysia/app/src/jobs/kinds.ts`).

## Recommended UX
1. Add a **Finance cockpit** card to Guided: cash, operating line, total debt, NAV, next 30/90-day payables and projected shortfall, with Draw, Repay, Borrow and Refinance actions.
2. Turn deadlines into actionable rows with the enabling tool and a "pay now / schedule" choice.
3. Add a **Loans & covenants** table: product, principal, rate, due date, covenant headroom, status, with Repay, Refinance, File package and Pledge/Release actions.
4. Show NAV breakdown as expandable asset/liability groups in the HUD.
5. Label `project_cash_flow` explicitly as payables-only in the UI (V34-03) and pair it with a receivables/income note.
6. Expose loan, contract and collateral ids as entity options for Manual forms.
7. Surface credit denials and overdraft distress as alert cards with the next tool.

## Priority
P1 - High. Solvency is the persona's whole edge, the tools all exist, and the current UI gives the player only three numbers in a header.

## Acceptance script
1. Start a fixed-seed 365-day farm.
2. Open Finance cockpit and verify cash, line, debt, NAV, 30/90-day payables and projected shortfall.
3. Draw on the operating line; verify cash and debt both update exactly once after the turn.
4. Repay part of the line; verify the ledger and the header reconcile.
5. Request a term loan; verify eligibility, documents and scheduled disbursement are shown, and the loan appears in the Loans table.
6. Pledge collateral, then try to sell a liened asset and verify the UI explains the block.
7. Trigger a covenant warning and verify the remedy action is offered.
8. Manual: confirm loan ids come from a picker, not a text box.
9. AI: launch a generic run and confirm no liquidity-persona configuration or live steering exists.

## Core dependencies (out of scope)
- V34-02: `get_lender_status` what-if shape differs from `get_credit_status` (Medium).
- V34-03: payables-only projection is disclosed but incomplete (Medium).
- V34-01 (caller overrides on `get_credit_status`) is substantially fixed; do not re-report.
- All required tools exist in `TOOL_REGISTRY`.
