# Findings and fixes — liquidity-manager farmer (v3)

Severity-ranked re-analysis. `LM-n` ids are introduced by this audit: no `agent-readiness/` or `agent-readiness-v2/` folder exists for this scenario, so there are no prior per-scenario findings to carry forward. Status vocabulary is FIXED / still-open / NEW; everything below was re-derived from current source and re-probed with seed `1` (probes A/B/C/D/E/F/G/year) except LM-5, which is a documented cross-persona gap re-verified against the reference baseline and a full seed-1 year. No v1/v2 line number was trusted.

## Ranked summary

| Rank | ID | Severity | Status | Finding |
|---:|---|---|---|---|
| 1 | LM-1 | Critical | NEW | `file_lender_package` doc vocabulary differs from engine's; package never complete, operating line freezes at day 275 |
| 2 | LM-2 | High | NEW | `get_lender_status` computes readout from caller args, not farm state |
| 3 | LM-3 | High | NEW | `request_credit` trusts caller `rating`/`primePct`, bypassing rating events and prime |
| 4 | LM-4 | High | NEW | Collateral pledge reports headroom but never raises the line; only encumbers sales |
| 5 | LM-5 | High (design) | still-open | No profitability floor; cash earns nothing; liquidity management is purely defensive |
| 6 | LM-6 | Medium | NEW | Calibrated commercial-denial screen is advisory-only and degenerate |
| 7 | LM-7 | Medium | NEW | Covenant rate step-up is a dead seam; operating-line interest hardcoded at 800 bps |
| 8 | LM-8 | Medium | NEW | `project_cash_flow` is payables-only; "cash flow" leg is historical |
| 9 | LM-9 | Medium | NEW | No agent tool exposes `buildBalanceSheetReport`; `get_financial_report` ignores `report` |
| 10 | LM-10 | Low | NEW | Payable-wall finance alert lacks structured enabling tool |
| 11 | LM-11 | Low | NEW | No treasury/liquidity levers in `get_profit_levers` or opportunity slice |
| 12 | LM-12 | Low | NEW | `get_credit_status` ignores farm state; misleading default denial |

---

## LM-1 — Critical: NEW — filing the lender package freezes the operating line

**Intent:** `lat.md/finance.md#Lender covenants and collateral` says `lenderPackageStatus` checks required documents and the lender tools expose the review process; rolling the operating line at day 275 should work when the agent files a complete package (`src/farmbench/engine/lender.ts:489-523`).

**Current reality:** `file_lender_package` filters `documents` against `['cash_flow_projection','farm_plan','financial_statements','tax_returns']` (`src/farmbench/tools/registry/finance-credit.ts:338-349`) and writes them under `lender_doc:` (`:357`). The engine's required set is `LENDER_PACKAGE_DOCUMENTS = ['balance_sheet','cash_flow_projection','prior_year_tax_return','insurance_proof','lease_copies','crop_plan']` (`src/farmbench/engine/lender.ts:40-47`), consumed by `lenderPackageStatus` (`:84-92`), `operatingLineRollover` (`:494-523`) and `rolloverOperatingLine` (`:699-734`). Only one name overlaps. Probe C filed all four accepted docs; `lenderPackageStatus(lenderFiledDocuments(apps))` returned `complete:false, missing:[balance_sheet, prior_year_tax_return, insurance_proof, lease_copies, crop_plan]`. A synthetic day-275 rollover then produced `OPERATING_LINE_FROZEN (PACKAGE_INCOMPLETE)` and cut the line from 5,000,000c to 0. If no package is filed, `rolloverOperatingLine` returns early (`:706`) and the line survives — so the documented action is the one that breaks the line.

**Fix:** import `LENDER_PACKAGE_DOCUMENTS` in `src/farmbench/tools/registry/finance-credit.ts` and replace the local `known` set (`:338`) with it. Add a regression that filing all six docs yields `complete:true` and `operatingLineRollover({ day:275, packageStatus, openBreaches:0 }).rollsForward === true`, and that the night rollover leaves `operatingLineCents` unchanged.

## LM-2 — High: NEW — lender status is a calculator, not a state read

**Intent:** `lat.md/tool-catalog.md#Money and risk` lists `get_lender_status` as a money tool; an agent reading lender status should see its borrowing base, package and covenants.

**Current reality:** the handler derives every field from caller arguments that default to 0/`B`/1 (`src/farmbench/tools/registry/finance.ts:1029-1069`): `borrowingBaseCents` from `receivablesCents`/`inventoryCents`/`haircutPct`, `covenantBreached` from `debtCents`/`ebitdaCents`/`maxRatio`, `package` from `filedDocuments`, `lineLimit` from those, `rollover` from `day`/`openBreaches`, `standingBand` from `lenderReadoutExtras`. Probe A's no-arg call returned `borrowingBaseCents:0`, `lineLimit.limitCents:0`, `package.missing` all six docs, `standingBand:'WATCH'`, `rating:'B'`; probe C's post-filing no-arg call was identical. Only `termLoans` and `defaultedLoanId` read state (`:1092-1099`).

**Fix:** derive defaults from `covenantInputsFromState(state, computeNav(state).total)` (`src/farmbench/engine/lender.ts:541`), `lenderFiledDocuments(state.programsState?.applications ?? [])` (`:345`), ledger balances, and `state.clock.day`; keep overrides behind an explicit `whatIf` flag reported in `data`.

## LM-3 — High: NEW — caller-controlled rating and prime in credit applications

**Intent:** `lat.md/finance.md#Credit and debt` says rates derive from `DEFAULT_PRIME_PCT` through `creditRateBps`, and `creditDecision`/`applyRatingEvent` gate applications; a downgraded rating should cost more and slow approval.

**Current reality:** `request_credit` takes `rating` from the caller with state as fallback (`src/farmbench/tools/registry/finance-credit.ts:131-145`) and `primePct` straight from the caller (`:146-149`). Probe G: `rating:'A', primePct:0` → 250 bps / 3-day lag; state-default `B` at prime 8 → 1050 bps / 7-day lag; prime 50 → 5250 bps. The provider-driven agent can self-certify A and set prime to zero, ignoring `applyRatingEvent` (`src/farmbench/engine/credit.ts:361`) and `DEFAULT_PRIME_PCT` (`:562`).

**Fix:** derive both from state (`creditRatingFromApplications`, published prime) and report any caller override in `ignoredArgs`, matching the pattern in `src/farmbench/tools/registry/advanced-systems.ts` negotiation tools. Add a regression that an overdraft-downgraded farm cannot obtain A-rate credit by passing `rating:'A'`.

## LM-4 — High: NEW — collateral pledges do not unlock credit

**Intent:** `lat.md/finance.md#Lender covenants and collateral` says `borrowingBaseCents` and `eligibleCollateralCents` bound draws and pledges govern pledged assets.

**Current reality:** `pledge_collateral` stores a `collateral_pledge:` marker plus a value in `programsState.funds` and reports `borrowingHeadroomCents` (`src/farmbench/tools/registry/finance-credit.ts:460-491`; `src/farmbench/engine/credit.ts:624`). That headroom is never consumed: `borrowOperatingLine` caps only on `state.finance.operatingLineCents` (`src/farmbench/engine/finance.ts:37-42`), and `get_lender_status.borrowingBaseCents` is a caller argument (LM-2). The only live effect is the lien sale guard refusing sales until `release_lien` (`src/farmbench/engine/lender.ts:450-474`; wired at `src/farmbench/tools/registry/markets.ts:175`). Probe C confirmed both the refusal and the release.

**Fix:** feed pledged collateral value into the state-derived borrowing base (LM-2 fix) and into the draw cap, or remove the `borrowingHeadroomCents` claim and document pledges as consent records only. Add a probe that pledging then drawing above the old cap succeeds if real headroom is intended.

## LM-5 — High (design): still-open — no profitability floor for the liquidity strategy

**Evidence:** root `README.md:3-9` says the shipped driver is not reliably profitable; `docs/reference/scripted-year-baseline.json` shows seed 1 `profitCents:-5,634,594`, seed 2 `-5,100,325`, seed 3 `-4,928,778` from 26,586,000 opening NAV. Probe year (full 365-day dispatcher run, seed 1, `validateAlways:true`) ended at NAV 21,178,013c with no bankruptcy reason, no negative-cash or insolvency days, and a balanced ledger. `scripts/check-reference-year.ts` verifies values but enforces no floor. There is no savings/investment tool, so parked cash earns 0 while borrowed cash costs 800 bps (`src/farmbench/engine/finance/lending-night.ts:52`). Recorded as a cross-persona open item in `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` and `lat.md/validity-evidence.md#Baselines`.

**Fix status:** still-open; needs external agronomic/economic data and a product decision on a profitability floor. No local constant change is defensible.

## LM-6 — Medium: NEW — calibrated denial triggers never deny

**Intent:** `CALIBRATED_LENDERS.denialTriggers` and `commercialDenialReason` encode working-capital (0.1), debt-to-asset (0.7) and DSCR (1.15) screens with an FSA fallback (`src/farmbench/engine/calibrated-finance.ts:394-464`).

**Current reality:** `request_credit` sets `navCents = Math.max(0, state.finance.cashCents)` and computes `workingCapitalRatio = cash/cash = 1` for any positive cash, `debtToAsset = debt/cash`, and `dscr: 1.2` hardcoded (`src/farmbench/tools/registry/finance-credit.ts:176-184`). `commercialDenialReason` is called only to echo `commercialScreen` into `data` (`:303`); approval uses `creditDecision`, which ignores the screen (`:185-213`). Every probe showed `commercialScreen: undefined`.

**Fix:** compute the screen from real NAV/debt/ledger cash flow (reuse `covenantInputsFromState` inputs) and gate approval on it, recording a `commercial_denial:` marker; or remove the field and document the screen as advisory in `lat.md/finance.md#Credit and debt`.

## LM-7 — Medium: NEW — covenant rate step-up is dead; line rate hardcoded

**Intent:** `covenantRemedy` reports `rateStepUpPts` and the waiver writes `lender_spread_step_up_pts` (`src/farmbench/engine/lender.ts:300-320`, `:638-641`), implying a breached covenant makes credit more expensive.

**Current reality:** `lender_spread_step_up_pts` has no reader anywhere in `src/` (grep-verified). `interestAccrualNight` hardcodes `accrueInterest(state, 800, 1, clock)` (`src/farmbench/engine/finance/lending-night.ts:52`), so rating, prime, the step-up and `creditRateBps` never change operating-line cost.

**Fix:** compute the line rate from prime + rating spread + step-up and pass it to `accrueInterest`; add a regression that a waived breach raises subsequent interest.

## LM-8 — Medium: NEW — projection lacks receivables and projects no income

**Intent:** `lat.md/finance.md#Obligations, tax, and bankruptcy` describes `project_cash_flow` combining payables with a cash-flow report.

**Current reality:** `projectedBalanceCents = state.finance.cashCents − obligations.totalCents` (`src/farmbench/tools/registry/finance.ts:972-984`). `ledgerCashFlow: buildCashFlowReport(state.ledger)` (`:984`) is all historical postings (`src/farmbench/engine/financial-report.ts:268-274`), not a forecast. No receivables haircut, scheduled income, interest or household draw is projected; probe A's day-1 ledger cash flow showed only the 10,000,000c opening posting.

**Fix:** rename the field to `historicalLedgerCashFlow` and document payables-only semantics, or extend the projection with discounted receivables, due interest and scheduled income plus a `basis` discriminator.

## LM-9 — Medium: NEW — balance-sheet report unreachable through tools

**Current reality:** `buildBalanceSheetReport` (`src/farmbench/engine/financial-report.ts:253`) is only called by `src/farmbench/engine/farm-plan.ts:188`; `financialReportTool` accepts `days`, `from_day`/`to_day`, `monthly`, `category` but no `report` selector (`src/farmbench/tools/registry/observe.ts:134-162`). Probe A's `{ report:'cash_flow' }` was silently ignored and returned a P&L window.

**Fix:** add `report: 'pnl' | 'balance_sheet' | 'cash_flow'` to `financialReportTool` and wire both report builders; reject unknown values.

## LM-10 — Low: NEW — payable-wall alert has no enabling tool

**Current reality:** `cashFlowAlerts` sets `id`, `kind`, `severity`, `message` but not the supported `requires` field (`src/farmbench/engine/observe.ts:291-301`, `:1070-1078`); the message names only `project_cash_flow`, a read tool. Probe E confirmed the high-severity alert fires correctly on a forced shortfall, so this is an actionability gap, not a detection failure. The 14-day alert horizon (`:1044`) also cannot warn about day-215/275/306 events.

**Fix:** add `requires: 'borrow_operating_line'` (or a short tool list) to the alert; optionally add a 365-horizon alert naming `get_upcoming_obligations`.

## LM-11 — Low: NEW — no treasury levers advertised

**Current reality:** `PROFIT_OPPORTUNITIES` in `src/farmbench/engine/profit-opportunities.ts` has no entry for `project_cash_flow`, `get_upcoming_obligations`, credit or covenants; probe A's four-slot observation slice was production-only even though `get_profit_levers` is one of the persona's stage-1 tools.

**Fix:** add low-relevance `cash_flow_review` and `payable_wall` levers with the corresponding tools/requirements so a cash-tight day can surface them.

## LM-12 — Low: NEW — credit status ignores state

**Current reality:** `get_credit_status` defaults to `product:'government_direct'`, `rating:'B'`, `amountCents:0` and returns `COMMERCIAL_DENIAL_REQUIRED` without reading the farm (`src/farmbench/tools/registry/finance.ts:998-1015`, probe A/G). It is a decision calculator, not a status read.

**Fix:** seed defaults from `creditRatingFromApplications`, filed documents and recorded denials; label explicit overrides as what-if inputs.
