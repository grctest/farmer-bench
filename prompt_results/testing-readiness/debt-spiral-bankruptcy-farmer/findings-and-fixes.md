# Findings and fixes - debt-spiral / bankruptcy farmer

Ranked by severity. Evidence classes: `source-verified (file:symbol)`,
`runtime-probed`, `historical`. No scoring, threshold, source, test or doc was changed.

Summary: **1 Medium, 2 Low, 3 Info** (no Critical/High).

---

## DEB-01 - MEDIUM - The terminal readout publishes no cure path or enabling remedy

- **Evidence:** `source-verified` - `src/farmbench/tools/registry/finance.ts`
  `get_insolvency_status` (lines 1778-1819) returns `insolvent`, `reason`, `navCents`,
  `liquidationOrder`, `recoveredCents`, `dischargedCents`, `remainingDebtCents`,
  `payoutCents` and `advisoryOnly`, with no field naming what clears the reason.
  `bankruptcyReason` (`src/farmbench/engine/scoring.ts:1788-1806`) is the authority, and
  the counters reset in `src/farmbench/engine/finance/lending-night.ts:176-181`.
  `runtime-probed`: clearing `insolventDays` made a mutating call succeed again, so the
  cure is real but undisclosed.
- **Why it matters:** an agent one Night from termination sees the failure but not the
  remedy (repay the line, refinance/pay off the defaulted loan, restore positive NAV,
  sell unpledged assets).
- **Fix:** add `curePath`/`enablingTool` to the `get_insolvency_status` payload derived
  from the active reason (e.g. `repay_operating_line` for the line and negative cash,
  `refinance_loan`/`pay_off_lien` for loan default, `sell_spot`/`repay_term_loan` for
  insolvency), and surface it in the observation alert when a reason is active.
- **Positive regression:** with `reason: 'insolvent'`, the tool names a reachable
  enabling tool; following it clears the reason.
- **Negative regression:** while solvent the field is absent/null.

## DEB-02 - LOW - The phase guard can mask the terminal `BANKRUPT` reason

- **Evidence:** `runtime-probed` - with `insolventDays: 3` in the reflection window, a
  mutation returned `PHASE_NOT_ALLOWED` (with `enablingTool: advance_one_day`), while the
  same call in an interactive phase returned `BANKRUPT` with `reason: "insolvent"`.
  `source-verified`: `src/farmbench/runner/dispatcher.ts` checks the declared-phase gate
  (`:1178`), night gate (`:1242`) and prerequisite (`:1264`) before
  `bankruptcyReason` (`:1285`), although
  `src/farmbench/runner/invoke-guards.ts:1-7` documents `BANKRUPT` before
  `PHASE_NOT_ALLOWED`.
- **Why it matters:** on a bankrupt run the clock is frozen, so telling the agent to
  `advance_one_day` sends it after an impossible action.
- **Fix:** check the terminal reason before phase gates (or report `BANKRUPT` for any
  terminated run regardless of phase) and align the documented guard order.
- **Positive regression:** in reflection on a bankrupt run, a mutation returns
  `BANKRUPT`; reads and `reflect` remain callable.
- **Negative regression:** a non-bankrupt run in reflection still returns
  `PHASE_NOT_ALLOWED`.

## DEB-03 - LOW - Overdraft-distress fee fires one Night after the documented 3-day counter

- **Evidence:** `source-verified` - `src/farmbench/engine/finance/lending-night.ts`
  calls `applyOverdraftDistress` at `:167` and only then computes
  `negativeCashDays = cash < -200_000 ? previous + 1 : 0` at `:176-179`.
  `applyOverdraftDistress` (`src/farmbench/engine/credit.ts:706-720`) refuses while
  `negativeCashDays < OVERDRAFT_DISTRESS_DAYS` (3). With the counter starting at 0 the
  fee can post on the fourth consecutive negative night.
- **Why it matters:** a 10,000c fee and a rating downgrade land a day later than the
  published rule; the once-per-year marker means the farm cannot be charged twice, so
  the impact is bounded.
- **Fix:** increment the counter before the distress check (or move
  `applyOverdraftDistress` after the counter block).
- **Positive regression:** three consecutive nights with cash < 0 at the line posts
  exactly one fee on the third Night.
- **Negative regression:** a fourth Night posts no second fee (year marker holds).

## DEB-04 - INFO - Two different "insolvent" definitions without qualification

- **Evidence:** `source-verified` - `src/farmbench/engine/fsa.ts#isInsolvent`
  (lines 189-208) uses a 20% debt-to-asset threshold, while
  `src/farmbench/engine/scoring.ts#bankruptcyReason` (line 1795) means three
  negative-NAV days. `isInsolvent` is only consumed by
  `src/farmbench/engine/fsa.ts#insolvencyRecovery` inside the terminal settlement.
- **Why it matters:** a report that says "insolvent" without naming the test is
  ambiguous; the two can disagree.
- **Fix:** qualify the readout fields (`fsaInsolvent` vs `terminalInsolventDays`) and
  document both in `lat.md/finance.md#Obligations, tax, and bankruptcy`.
- **Positive regression:** a state with debt 30% of assets and positive NAV reports
  `fsaInsolvent: true`, `reason: null`.
- **Negative regression:** a three-negative-NAV-day state reports `reason: 'insolvent'`
  regardless of the FSA ratio.

## DEB-05 - INFO - Solvent `get_insolvency_status` publishes a non-zero hypothetical payout

- **Evidence:** `runtime-probed` - while solvent the tool returned
  `insolvent: false, reason: null` but `payoutCents: 17,592,600`. The handler calls
  `terminalSettlementPayout` unconditionally (`tools/registry/finance.ts:1787-1796`)
  and only gates the payout on `settlement.settled`
  (`scoring.ts:1714-1715`, `:1746-1748`). The tool description says "neutral while
  solvent".
- **Why it matters:** a large number beside `insolvent: false` can be misread as money
  the agent would receive.
- **Fix:** return `payoutCents: 0` (or a `hypotheticalPayoutCents` field) while
  `reason === null`, and keep the real figure for the terminal state.
- **Positive regression:** solvent -> payout 0 or explicitly hypothetical; bankrupt ->
  the real payout.
- **Negative regression:** the bankrupt readout keeps liquidation order, recovery and
  discharge.

## DEB-06 - INFO - Two-step payoff-then-release lien order is only discoverable from a refusal

- **Evidence:** `source-verified` - `src/farmbench/engine/lender.ts#lienSaleStatusForLot`
  reports `enablingTool` as `pay_off_lien` until a payoff posts, then `release_lien`;
  `src/farmbench/tools/registry/finance-credit.ts` registers `pay_off_lien` and
  `release_lien` separately. `historical`: the prior report recorded a release-first
  refusal.
- **Why it matters:** an agent that tries `release_lien` first is refused and must
  retry.
- **Fix:** mention both steps in the refusal (or in `get_credit_status`), not one
  enabling tool at a time.
- **Positive regression:** the refusal names `pay_off_lien` then `release_lien`.
- **Negative regression:** the successful two-step path is unchanged.
