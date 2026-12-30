# Stage 9 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for `operating line` through all cash flows, fees and
the final settlement, repeat a second year to prove the position and standing persist, and
report technical support and economics separately. Seed `1`, ruleset `realism_v1`, opening
`standard`, horizon 365 days (+ second year). Evidence class: `source-verified` only — no
run was executed.

## Accounting reconciliation (source)

| Event | Ledger posting | Cash | Debt | NAV |
|---|---|---|---|---|
| Draw | debit `cash`, credit `operating_loan` | +amount | +amount | zero delta (asset +cash, liability +debt) |
| Night interest | debit `interest`, credit `accrued_interest` | 0 | +interest | NAV −interest |
| Repayment | debit `accrued_interest`/`operating_loan`, credit `cash` | −payment | −payment | zero delta (both sides) |
| Covenant waiver fee | debit `professional_fees`, credit `cash` | −25,000¢/breach | 0 | NAV −fee |
| Overdraft distress | debit `fines`, credit `cash` | −10,000¢ (once/year) | 0 | NAV −fee |
| Collateral payoff | debit `operating_loan`, credit `cash` | −principal | −principal | zero delta |
| Full line payoff | none | 0 | 0 | reputation +3 (not NAV) |

`postLedgerEntry` asserts debits == credits and monotonic `POST-` ids; `applyEffects`
validates `assertStateInvariants` after every effect. Invariants relevant to the line:

- `cashCents === accountBalanceCents(ledger, 'cash')` (`assertSummaryInvariants`)
- `debtCents === operating_loan + accrued_interest` once any line posting exists
  (`assertLedger`, `src/farmbench/engine/state/invariants.ts`)
- `termLoans` ledger equality, non-negative `debtCents`/`operatingLineCents`
  (`assertNonNegative`, `assertFinance`)
- year-scoped markers (`assertProgramsState`)

## 365-day and second-year path

- Day 1: facility 5,000,000¢ already present; draw and pay flow via tools; Night accrues
  one day's interest at 875 bps (constant — `OL-11`).
- Day 1–30: review window for `file_lender_package`; persisted limit/spread.
- Day 275: `rolloverOperatingLine`; restores or freezes; a freeze saves
  `operating_line_pre_freeze:<year>` and a new-year rollover restores it.
- Day 306→313: covenant check, waiver fee, cure window, default marker.
- Day 365: last Night accrual; `financialLifecyclesNight`; no forced payoff of the line.
- Year boundary: `advancePhase` rolls to year 1 day 1; debt, line (unless frozen),
  reputation, markers persist; `covenantsNight` day-1 clears only
  `lender_consent:new_debt` and `capex_cents`; `lender_line_limit:<year>` is year-scoped so
  a new package is required; `lender_spread_step_up_pts` remains until a clean day-306
  check. Thus a second year runs on the same facility and standing.

## Source-derived economics

- On a 1,000,000¢ draw held for 365 nights, `accrueInterest` accrues `240¢`/night =
  `87,600¢` for the year (exact annual 8.75% = 87,500¢). The rate is constant across
  rating/standing, so the differential price that rating and reputation are supposed to
  signal cannot be observed (`OL-11`).
- The line is economically viable as a liquidity backstop with no fee; the absence of an
  origination fee or commitment fee is not a defect, only a modelling choice.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | tools/observation exist |
| Reachable | pass | opening line; all phases for reads |
| Executed | pass (source) | Night/lending path wired into `createFinanceSystem` |
| Effective | **fail (rate)** | constant rate; rating/standing inert (`OL-11`) |
| Observable | partial | deadlines/notices; due-day fields absent from the `lender` block for a plain borrower (`OL-16`); headroom in `cashFlow` |
| Settled / durable | pass | balanced ledger; invariants; year-scope markers; snapshot hashing |
| Repeatable | pass | deterministic; second-year path defined; no RNG |
| Economical | **not re-probed** | no 365-day run; seed-1 evidence absent (`OL-05` caveat) |

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `borrow_operating_line`, `repay_operating_line`, `get_credit_status`, sale outlets |
| Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` → `interestAccrualNight`, `covenantsNight` |
| Tick | `src/farmbench/engine/tick.ts#runTick` → systems → invariants |
| Persisted state | `finance`, `ledger`, `programsState`, `reputation` |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Scoring | `src/farmbench/engine/scoring.ts#computeNav` (`debt = finance.debtCents + termLoanDebt`) |
| Persistence | `lat.md/persistence.md` — `state_hash` content-addressed snapshots; `parsePersistedState` |
| Evidence class | `source-verified` |

## Verdict split

- **Technical support: partially functional.** End-to-end mechanics are wired and
  invariant-checked in source; two High defects (`OL-11`, `OL-12`) and several Medium
  observation/eligibility gaps remain. No runtime probe was executed.
- **Economic result: not re-probed.** No fixed-seed 365-day or second-year run was made;
  `OL-05` (no entity-specific seed-1 interest evidence) remains open.

## What this stage cannot claim

Profitability, terminal NAV, and a 365-day hash are not claimed. The reconciliation is an
accounting identity proof from source, not a run result.
