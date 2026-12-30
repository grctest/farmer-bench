# Findings and fixes

Re-derived from the current tree on 2026-12-29 for `prompts/scenario-prompts/34-liquidity-manager-farmer.md`.

> Evidence provenance — audit date 2026-12-29; runtime **not re-probed**. Committed artifact: seed `1`/`2`/`3`, rulesetId `realism_v1`, opening scenario `farm-year-1y`, horizon 365 days. All findings below are `source-verified`; continuously carried items are marked `historical` where relevant.

No `src/`, `tests/`, catalogs, config or `lat.md/` files were modified.

## Carry-over status

- **V34-01 — closed (re-verified).** `get_credit_status` now applies `rating` / `product` / `amountCents` / file flags only when `whatIf === true`; otherwise it echoes them in `ignoredArgs` and reports state-derived values (`finance.ts` `get_credit_status`).
- **V34-02 — open** → LM-04.
- **V34-03 — open** → LM-05.

---

## LM-01 — Medium — `project_cash_flow` ignores the persisted lender ceiling and pledged-collateral headroom

- **Evidence:** source-verified. `src/farmbench/tools/registry/finance.ts#` `project_cash_flow` handler computes `availableCreditCents = max(0, operatingLineCents − debtCents)` and `projectedBalanceWithCreditCents = projectedBalanceCents + availableCreditCents`; `critical = projectedBalanceCents < 0`; `shortfallCents = max(0, −projectedBalanceCents)`.
- **Conflict:** the observation (`src/farmbench/engine/observe-views.ts#buildObservation`, `lineHeadroomCents`) uses `min(nominalHeadroom, persistedLineLimit + pledgedCollateralHeadroom − debt)`, and `borrow_operating_line` enforces the persisted `lenderLineLimitCents` plus `pledgedCollateralHeadroomCents`.
- **Impact:** a plan that `project_cash_flow` says is covered by line credit can be refused at draw time (or vice versa); the agent's primary "am I okay?" projection disagrees with its primary "can I borrow?" gate. `critical` can disagree with the `cashFlow:payable_wall` alert.
- **Fix:** in `src/farmbench/tools/registry/finance.ts` (`project_cash_flow` `invoke`), compute the same headroom as `observe-views.ts`: `persisted = lenderLineLimitCents(funds, year)`, `headroom = pledgedCollateralHeadroomCents(deriveCollateralFunds(state), applications)`, `availableCreditCents = min(nominal, persisted === null ? nominal : max(0, persisted + headroom − debtCents))`; derive `critical` from `projectedBalanceCents − availableCreditCents < 0` so `critical` and `coveredByLineCredit` cannot disagree. (Consider extracting a single `operatingLineCoverCents(state)` helper shared by `observe-views.ts`, `borrow_operating_line`, `project_cash_flow` and `serviceDueTermLoans`.)
- **Positive regression:** state with a persisted line limit below the nominal operating line, cash < payables, and payables covered by persisted headroom → `projectedBalanceWithCreditCents >= 0`, `critical === false`, matching `Observation.cashFlow.critical === false`.
- **Negative regression:** payables exceeding cash + persisted headroom → `critical === true`, `coveredByLineCredit === false`; no persisted limit → nominal behavior unchanged.

## LM-02 — Medium — Night term-loan auto-draw bypasses the persisted lender ceiling and collateral headroom

- **Evidence:** source-verified. `src/farmbench/engine/finance.ts#serviceDueTermLoans` computes `availableCreditCents = max(0, operatingLineCents − debtCents)` and calls `borrowOperatingLine(next, min(requiredDrawCents, availableCreditCents), postingClock)`. `borrowOperatingLine` checks only the nominal line + headroom. `interestAccrualNight` (`src/farmbench/engine/finance/lending-night.ts`) does honour `lenderLineLimitCents` + `pledgedCollateralHeadroomCents`.
- **Impact:** an incomplete lender package (0.8 limit haircut) or a smaller borrowing base can still be auto-drawn to the full nominal tier cap on a term-loan maturity, quietly exceeding the lender-approved ceiling and creating debt the package never authorised.
- **Fix:** in `src/farmbench/engine/finance.ts#serviceDueTermLoans`, compute the draw ceiling with `lenderLineLimitCents(next.programsState?.funds ?? {}, postingClock.yearIndex)` and `pledgedCollateralHeadroomCents(deriveCollateralFunds(next), next.programsState?.applications ?? [])`, mirroring `interestAccrualNight`, and clamp the draw with `min(requiredDrawCents, nominalAvailable, persistedHeadroom)`. (Imports: `lenderLineLimitCents`, `deriveCollateralFunds` from `../engine/lender.ts`; `pledgedCollateralHeadroomCents` from `../engine/credit.ts`.)
- **Positive regression:** persisted limit 0.8 × nominal, due loan short by full nominal headroom → after Night servicing, `finance.debtCents` ≤ persisted ceiling + collateral headroom; the remaining shortfall goes to default handling rather than unauthorised debt.
- **Negative regression:** no persisted limit → `debtCents` after servicing equals the current nominal-limit behavior.

## LM-03 — Medium — `get_credit_status` downgrades a recorded `D` rating to `C` in the underwriting readout

- **Evidence:** source-verified. In `src/farmbench/tools/registry/finance.ts` (`get_credit_status` `invoke`), `authoritativeRating` and `rating` are both set to `'C'` when `recordedRating === 'D'`; `creditProductAvailable` and `creditDecision` are then called with `'C'`, so `approved` can be `true` and `availabilityReason` `null`. `request_credit` (`src/farmbench/tools/registry/finance-credit.ts`) refuses any `D` rating with `CREDIT_DENIED`/`NO_NEW_CREDIT` via `deniedForRating`.
- **Impact:** a D-rated farm's orientation readout says a product is approvable while applying is guaranteed to fail — materially misleading in exactly the distress state the persona is trying to escape.
- **Fix:** in `get_credit_status`'s `invoke`, when there is no `whatIf` override and `recordedRating === 'D'`, set the decision to `{ approved:false, product, amountCents, lagDays: creditProcessingLagDays(product,'C'), reason:'NO_NEW_CREDIT' }` and `availability.reason = 'NO_NEW_CREDIT'` (mirror `deniedForRating` / `creditProductAvailable('D')`), keeping `authoritativeRating:'D'`; preserve the existing `whatIf` path.
- **Positive regression:** state with `credit_rating:D` → `approved:false`, `availabilityReason:'NO_NEW_CREDIT'`, `recordedRating:'D'`.
- **Negative regression:** B-rated state and `whatIf:true, rating:'A'` hypothetical readout remain unchanged.

## LM-04 — Medium (carried V34-02) — `get_lender_status` what-if shape differs from `get_credit_status`

- **Evidence:** source-verified. `get_lender_status` returns top-level hypothetical fields plus a nested `recorded:{...}` and `hypothetical:{...}`, while `get_credit_status` returns flat authoritative fields plus `recordedRating` and a single `hypothetical` block. Both are `whatIf:true` gated.
- **Impact:** an agent writing one response parser for both orientation reads gets different key paths; what-if reads are easy to misread as live values.
- **Fix:** pick one shape and apply it to both handlers. Recommended: make `get_lender_status` carry the flat `recorded*` keys that `get_credit_status` uses (or make both return `{recorded:{...}, hypothetical:{...}}`), and document the chosen shape in both tool descriptions. Add an assertion test that the set of `recorded`/`hypothetical` keys is identical between the two tools.
- **Positive regression:** calling both with `whatIf:true` yields matching top-level key paths; `recorded` values equal the non-whatIf call.
- **Negative regression:** non-whatIf responses preserve all current top-level keys (existing golden/behavior tests stay green).

## LM-05 — Medium (carried V34-03) — `project_cash_flow` is payables-only; incompleteness is disclosed but real

- **Evidence:** source-verified. `project_cash_flow` returns `basis:'payables_only'`, `receivablesModeled:false`, and `obligations` from `upcomingObligationItems`. It never models future income (e.g. scheduled receivable settlements, FSA/insurance indemnities, crop-share receipts, expected harvest sales).
- **Impact:** a disciplined agent may over-react (sell assets, skip a profitable input) in a tight window that a scheduled receivable would cover, or under-plan when income is genuinely absent.
- **Fix:** extend the projection with an optional, clearly labelled scheduled-income leg built from persisted state only (e.g. `state.scheduled` items whose kind is an inflow, and persisted receivables from `ledger.receivables`), or, if out of scope, add a `coverage` disclaimer that names the excluded sources and the tool that shows them (`get_upcoming_obligations` / `get_financial_report`). Keep `receivablesModeled` truthful.
- **Positive regression:** a state with a scheduled inflow due before a payable reports `projectedBalanceCents` including the inflow and `receivablesModeled:true` (only if implemented); with no inflows, output unchanged.
- **Negative regression:** the `basis` field never claims a full forecast when only payables are modeled.

## LM-06 — Low — `COVENANT_COLLATERAL_SALE_MARKER` has no production writer

- **Evidence:** source-verified. `rg withCovenantMarker src/farmbench` shows only `COVENANT_NEW_DEBT_MARKER` being written (`finance.ts` line 484). `COVENANT_COLLATERAL_SALE_MARKER` is read by `covenantInputsFromState` (`lender.ts`), `borrow_operating_line`'s consent conditions, and `invariants-extra.ts`, but nothing writes it. `structures.ts` refuses a pledged sale without writing it; `lat.md/tool-plumbing.md` (structure sale path) states the refusal writes it.
- **Impact:** the `no_collateral_sale_without_consent` covenant is always false — dead in `get_lender_status.covenants` and in the day-306 check.
- **Fix:** either write the marker on refusal in the shared `lotSettlementGuard`/`lienSaleGuard` caller path (using `withCovenantMarker` with `state.clock.yearIndex`), or delete the covenant and the doc claim. If writable, ensure it is cleared by `recordLienRelease` (already does) and by the day-1 reset (`covenantsNight`).
- **Positive regression:** attempting to sell a pledged structure without release records `no_collateral_sale_without_consent:<year>` and `get_lender_status.covenants` shows that breach; `release_lien` clears it.
- **Negative regression:** selling an unpledged asset leaves the marker absent and the covenant false.

## LM-07 — Low — overdraft-distress day counter only increments below −200,000¢ while the gate tests `< 0`

- **Evidence:** source-verified. `covenantsNight` (`src/farmbench/engine/finance/lending-night.ts`) increments `negativeCashDays` only when `cashCents < -200_000` and does so after calling `applyOverdraftDistress`; the gate (`src/farmbench/engine/credit.ts#applyOverdraftDistress`) requires `cashCents < 0 && debtCents >= operatingLineCents && negativeCashDays >= 3`.
- **Impact:** a persistent small overdraft (e.g. −50,000¢ at the line) never accrues `negativeCashDays` and never triggers the distress fee/rating downgrade; when it does trigger (below −200,000¢) the fee lands one Night later than the named 3-day threshold.
- **Fix:** separate the two counters. Add `overdraftNegativeDays` (incremented when `cashCents < 0`) and evaluate `applyOverdraftDistress` against it, keeping `negativeCashDays` for the `< −200,000¢` bankruptcy gate. Increment before the distress check so the 3rd consecutive negative night fires the fee.
- **Positive regression:** cash −50,000¢ at the line for three consecutive Nights → `OVERDRAFT_DISTRESS` notice, 10,000¢ fee in the ledger, and a rating `overdraft` event.
- **Negative regression:** cash returns ≥ 0 → counter resets; `bankruptcyReason`'s `persistent_negative_cash` timing is unchanged.

## LM-08 — Low — per-round observation exposes only one NAV basis

- **Evidence:** source-verified. `buildObservation` sets `finance.navCents = terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')`; no `forced` mark is published. Both bases are available from `get_nav_breakdown` (phase `*`).
- **Impact:** an agent that reads only the observation cannot see the forced-liquidation mark it will be scored on if it goes bankrupt; it must remember to call `get_nav_breakdown`.
- **Fix:** add `holdingNavCents` and `forcedNavCents` (or a `{holding, forced}` pair) to `Observation.finance` beside `navCents` in `observe.ts`/`observe-views.ts`, computed from `computeNav`/`forcedLiquidationBreakdown` (already used by `get_nav_breakdown`).
- **Positive regression:** observation carries both marks and the forced mark equals `get_nav_breakdown.forced.totalCents`.
- **Negative regression:** `navCents` terminal-basis rule unchanged; if prompt budget pressure matters, the additive fields are optional/bounded.

## LM-09 — Low — prior-year `lender_consent:new_debt` survives into day-1 interactive phases

- **Evidence:** source-verified. `covenantsNight` clears applications starting with `lender_consent:new_debt` only when `clock.day === 1`. That Night runs at the end of day 1 of the new crop year; morning/afternoon/evening of day 1 still read the previous year's consent. `borrow_operating_line` reads `applications.includes('lender_consent:new_debt')` without a year stamp.
- **Impact:** a consent granted in year N can suppress the new-debt consent requirement (or the consent-confirmed branch) during day 1 of year N+1 before the Night clear.
- **Fix:** stamp consent with the year (`lender_consent:new_debt:<year>`) and read/compare it against `state.clock.yearIndex`, or clear it in `rolloverOperatingLine`/year-boundary (`advanceFinancialLifecycles`) rather than only on day-1 Night.
- **Positive regression:** consent granted in year 0 is not honoured on day 1 of year 1.
- **Negative regression:** same-year consent behaves as before.

## LM-10 — Low — `loan_due` deadline points at an inspection tool

- **Evidence:** source-verified. `upcomingNamedDeadlines` (`src/farmbench/tools/registry/finance.ts`) maps both `line_due` and `loan_due:<id>` to `enablingTool:'get_lender_status'`.
- **Impact:** following the hint leads to a readout instead of the repayment/refinance action the deadline demands (agent friction, not a correctness break).
- **Fix:** set `loan_due:<id>` to `repay_term_loan` (or include an `enablingTools` array with `repay_term_loan`, `refinance_loan`, `get_credit_status`).
- **Positive regression:** a term loan due within the horizon is emitted with `enablingTool:'repay_term_loan'`.
- **Negative regression:** other deadline hints and the existing `line_due`/`covenant_check` hints are unchanged.

## LM-11 — Low — `repay_operating_line` description says principal but pays accrued interest first

- **Evidence:** source-verified. The tool description reads "Repay operating line principal"; `repayOperatingLine` clears `accrued_interest` before `operating_loan`. The success payload reports `paidCents` only.
- **Impact:** an agent budgeting debt reduction may over-estimate principal reduction.
- **Fix:** update the description to "Repay operating-line principal and accrued interest (interest first)", and add `interestPortionCents` / `principalPortionCents` to the handler's `data` (mirroring `repay_term_loan`).
- **Positive regression:** a repayment against debt with accrued interest reports the split and reduces `accrued_interest` first.
- **Negative regression:** repayment against principal-only debt reports the same totals as today.

## LM-12 — Low — `request_credit` accepts an unresolved `collateralId`

- **Evidence:** source-verified. `request_credit` calls `recordPendingPledge` whenever `collateralId` is non-empty; it never resolves the id via `resolveCollateralValueCents` or requires a warehouse receipt the way `pledge_collateral` does.
- **Impact:** a typo'd id later becomes a persisted `collateral_pledge:<unknown>` that can never contribute collateral value and appears as a `pledgedCollateral` entry of 0; no headroom is minted, but it is hidden state/agent friction.
- **Fix:** before `recordPendingPledge`, resolve the id (`resolveCollateralValueCents(state, collateralId) !== null`), else return `UNKNOWN_COLLATERAL` naming `pledge_collateral`/`record_warehouse_receipt`.
- **Positive regression:** unknown `collateralId` is rejected with `UNKNOWN_COLLATERAL` and no scheduled row is created.
- **Negative regression:** a real machine/lot with receipt still schedules the pending pledge.

---

## Notes

- No `Critical` finding: the core treasury loop is wired and the ledger invariants close every money seam inspected.
- The finance provider schemas are broad (hundreds of keys via `COMMON_TOOL_ARG_KEYS`), so a caller may pass a declared but unhonoured key and receive `unsupportedArgs`; this is the documented ignored-argument policy, not a defect.
- Runtime behaviour (fixed-seed 365-day run) remains **unverified**; no `bun test`, full check chain, or live model provider was run.

