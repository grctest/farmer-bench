# Stage 5: Covenant check

**Agent goal:** understand whether a breach is detected on live state and NAV during the season, not just in a hypothetical.

## The check family

All in `src/farmbench/engine/lender.ts`:

| Symbol | Line | Role |
| --- | --- | --- |
| `LENDER_COVENANTS` | 83-91 | Seven names: working capital, debt-to-NAV, current ratio, capex, new debt, insurance, collateral sale. |
| `COVENANT_THRESHOLDS` | 97-102 | 500,000c working capital; 0.6 debt/NAV; 1.2 current ratio; 200,000c capex. |
| `COVENANT_CHECK_DAY` | 105 | 306. |
| `CURE_WINDOW_DAYS` | 108 | 7. |
| `covenantResults(inputs)` | 475-532 | Evaluates all seven tests. |
| `covenantInputsFromState(state, nav, cropId?)` | 1018-1068 | Builds inputs from ledger, debt, loans, NAV, funds and markers. |
| `checkLenderCovenants(state, clock, navCents)` | 1076-1256 | Night check: records at 275, prices from 306, cures, defaults. |

## Live caller chain (verified)

`src/farmbench/engine/finance-system.ts#createFinanceSystem` registers `covenantsNight` (import 20, call 192) in the Night composer → `src/farmbench/engine/finance/lending-night.ts#covenantsNight` (149-195) calls `checkLenderCovenants(checked, clock, computeNav(checked).total)` at 165, then `rolloverOperatingLine` (166). `runTick` validates invariants at night close (`tick.ts` 116-118). The check is therefore on live state and live NAV, once per Night.

## What works

- **Live and unconditional from day 306.** `checkLenderCovenants` returns early only when `clock.day < COVENANT_CHECK_DAY` and the day is not 275 (1081-1084). Filing a package does not enable the check; skipping filing does not skip it.
- **All seven covenants are evaluated** with state-derived inputs: ledger current assets/liabilities (1035-1044), term-loan balances (1025-1028), NAV (1050), capex funds (1053), new-debt marker (1054-1058), insurance policy activity (`cropPolicyActiveFor`, 1061), collateral-sale marker (1062-1066).
- **Day-275 recording is real.** At rollover the check writes breach markers for the current year (1085-1097), and `rolloverOperatingLine` reads them through `openCovenantBreaches` (1274) to refuse rollover and freeze the line (1277-1298).
- **Thresholds and names are published constants**, not per-call inputs.

## Gaps

- **`no_collateral_sale_without_consent` can never breach (M1).** `COVENANT_COLLATERAL_SALE_MARKER` (`covenant-markers.ts` 31) has no writer in `src/`. `lat.md/tool-plumbing.md` line 133 says `sell_structure` writes it via `withCovenantMarker` on a lien refusal, but `structures.ts` 230-244 only returns the refusal. `checkLenderCovenants` reads it (1062-1066), `borrow_operating_line` reads it (finance.ts 444-448), `recordLienRelease` clears it (lender.ts 807-814), and the invariant knows its shape (invariants-extra.ts 1966) - but nothing ever sets it.
- **Debt double-counts accrued operating interest (M6).** `accrueInterest` adds interest to `finance.debtCents` *and* posts it to the `accrued_interest` account (finance.ts 404-431). `covenantInputsFromState` then computes `debtCents + termLoanDebtCents + accruedInterestCents` (1029-1034), so operating interest is counted twice, inflating debt-to-NAV, current liabilities and reducing working capital.
- **The no-breach marker clearing is dead (L1).** In the no-breach branch (1109-1127) `withoutCovenantMarker` clears new-debt/collateral markers, but `withApplications(cured, kept...)` re-applies `kept` from the original applications (1106-1108), restoring them. The branch is unreachable while those markers exist (they force a breach), so this only matters in a multi-year run.
- **Insurance covenant is any-policy.** `checkLenderCovenants` passes no `cropId` (1088, 1100), so `cropPolicyActiveFor` returns true if any active policy exists (insurance-engine.ts 48). A single ornamental or unrelated policy satisfies the covenant.
- **No pricing before day 306 (L9).** A breach in days 1-274 has no fee, no rate step-up and no default until the day-275 markers (which only freeze rollover) or day 306. This is documented (`lat.md/finance.md` line 49), but it means the first ~10 months of the season have no cash-moving covenant remedy.
- **Late breaches get an expired cure window (M5).** `covenantRemedy` always returns `cureByDay = 306 + 7 = 313` (546-564); a breach first charged after day 313 defaults the next night.

## Verdict

The covenant check is exposed, reachable and evaluates live state and NAV nightly from day 306, with a real day-275 rollover pass. It is weakened by a covenant that can never breach, a debt double count and a fixed cure deadline. Findings: M1, M5, M6, L1, L9.
