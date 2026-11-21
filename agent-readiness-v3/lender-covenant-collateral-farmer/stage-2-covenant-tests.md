# Stage 2 — Covenant tests

**Question:** are the published covenant tests evaluated and are remedies applied as real state mutations on breach?

## Intended behavior (design docs)

`lat.md/finance.md#Lender covenants and collateral` says `LENDER_COVENANTS`/`COVENANT_THRESHOLDS` define the tests, `checkLenderCovenants` evaluates them and `covenantRemedy` applies the remedy. `lat.md/finance-night.md#Lending and covenants` says `covenantsNight` checks lender terms and can trigger failure finalization. `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` frames covenants as priced, slow-moving obligations.

## What works now (seed 1)

- The engine is live and wired into Night: `covenantsNight` calls `checkLenderCovenants(state, clock, computeNav(state).total)`, then `rolloverOperatingLine` and `applyOverdraftDistress` (`src/farmbench/engine/finance/lending-night.ts:99-107`); the composer also includes it (`src/farmbench/engine/finance-system.ts`).
- All seven tests are implemented with published thresholds: min working capital 500,000c, max debt/NAV 0.6, min current ratio 1.2, capex cap 200,000c, no new debt, insurance maintained, no collateral sale without consent (`src/farmbench/engine/lender.ts:53-72`, `:228-286`).
- `checkLenderCovenants` is gated on a filed document and `day >= 306` (`:582-584`). On breach it posts a balanced 25,000c waiver fee (`professional_fees` debit / `cash` credit, `:605-621`), records `covenant_breach_open:<year>:<name>`, `lender_cure_by:<year>:306` and `covenant_waiver:<year>`, increments `lender_spread_step_up_pts`, and emits a `COVENANT_WAIVER` notice (`:600-656`). Past day 306 an uncured breach writes `covenant_default:<year>` and can set `defaultedLoanId` (`:657-687`).
- **Probe (synthetic day 306, seed 1):** after filing `cash_flow_projection`, the fresh farm breached only `insurance_maintained`; `checkLenderCovenants` reduced cash 10,000,000c → 9,975,000c, added exactly the markers above, set step-up `1`, emitted one `COVENANT_WAIVER`, and passed `assertStateInvariants`. `covenantRemedy(3)` returned `{waiverFeeCents:75000, rateStepUpPts:1, cureByDay:306}`. Full-year probe produced one `COVENANT_WAIVER` followed by one `COVENANT_DEFAULT` after day 306 — the default path is reachable, not just declared.

## What is broken or missing now

- **LC-3 residual (High): the agent never sees the test results.** `covenantResults`/`covenantInputsFromState` have no tool caller (stage 1), so `get_lender_status.covenantBreached` is a single caller-supplied boolean (`src/farmbench/tools/registry/finance.ts:1034-1038`), not the seven-test evaluation. The agent learns of a breach only from the retrospective `COVENANT_WAIVER` notice, after the fee has been posted.
- **LC-11 (Medium): the rate-step-up remedy is a dead seam.** `checkLenderCovenants` writes `programsState.funds['lender_spread_step_up_pts']` (`lender.ts:638-641`), but no code reads that key anywhere in `src/`. `interestAccrualNight` hardcodes `accrueInterest(state, 800, 1, clock)` (`lending-night.ts:52`), so a breach costs a one-time 25,000c waiver but never makes credit more expensive. A covenant keeper has no ongoing price signal for discipline.
- **LC-15b (Medium): covenant notices are not actionable.** `noticeEnablingTool` maps only `AUTOMATION_EXECUTED`, `OVERDUE_ORDER`/`CROP_SETTLEMENT_FAILED`, `MACHINE_BREAKDOWN` and `ELEVATOR_REJECTED` (`src/farmbench/engine/observe.ts:1953-1967`); there is no case for `COVENANT_WAIVER`, `COVENANT_DEFAULT`, `OPERATING_LINE_FROZEN`, `OVERDRAFT_DISTRESS` or `LIEN_RELEASED`. The notice reaches the agent without a tool that can cure it.
- **LC-16a (Low): `min_current_ratio` serializes as `null` at zero liabilities.** With no liabilities the engine returns `Number.POSITIVE_INFINITY` (`lender.ts:232-235`); a JSON observation would show `observed: null`. Harmless inside `covenantResults` today, but a bug once per-test results are surfaced.

## Exact fixes

1. **LC-3 residual:** expose `covenantResults(covenantInputsFromState(state, computeNav(state).total))` in `get_lender_status` (and in `buildObservation.finance`) so the agent sees each test's observed value and threshold before the day-306 check.
2. **LC-11:** in `interestAccrualNight`, compute the operating-line rate from prime + rating spread + `(funds['lender_spread_step_up_pts'] ?? 0) * 100` and pass it to `accrueInterest`; clear or decay the step-up on a clean review. Add a regression asserting a waived breach raises subsequent interest.
3. **LC-15b:** add `COVENANT_WAIVER`/`COVENANT_DEFAULT` → `get_lender_status`, `OPERATING_LINE_FROZEN` → `file_lender_package`, and `OVERDRAFT_DISTRESS` → `borrow_operating_line` cases in `noticeEnablingTool`.
4. **LC-16a:** emit a finite sentinel plus a `capped: true` flag (or a structured `"unbounded"` value) for infinite covenant observations.
