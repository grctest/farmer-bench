# Terminal path and recovery

Docs: `lat.md/finance.md#Obligations, tax, and bankruptcy`,
`lat.md/information-programs.md#Insolvency and support`,
`lat.md/scoring.md#NAV and outcomes`.
Source: `src/farmbench/engine/scoring.ts`, `fsa.ts`, `runner/dispatcher.ts`,
`tools/registry/finance.ts`.

## One terminal authority

`bankruptcyReason` (`scoring.ts:1788-1806`) returns the first applicable reason in a
fixed order:

1. `loan_default` (`finance.defaultedLoanId`),
2. `payment_failure_cascade` (`finance.mandatoryPaymentFailure`),
3. `insolvent` (`insolventDays >= 3`),
4. `persistent_negative_cash` (cash < -200,000c, debt at the operating line, 5 days).

`isBankrupt` (`scoring.ts:1041-1043`) is its boolean view, and the dispatcher gate
(`dispatcher.ts:1285-1295`) returns `BANKRUPT` with that reason. `covenantsNight`
(`lending-night.ts:148-195`) is the only writer of the day counters:
`negativeCashDays` increments while cash < -200,000c and resets otherwise;
`insolventDays` increments while NAV < 0 and resets to 0 on recovery
(`lending-night.ts:176-181`). Because the counter resets, repayment really can clear
the terminal state.

**Runtime-probed (seed 1):**

```
bankruptcyReason (injected insolventDays 3) -> "insolvent"
dispatcher hire_worker                     -> BANKRUPT, reason "insolvent"
get_finance                                -> OK (reads stay callable)
bankruptcyReason after clearing            -> null
hire_worker after clearing                 -> OK
```

The dispatcher, the scoring helper and the settlement readout all read the same reason.

## Liquidation priority and debt discharge

`liquidationPriority` (`fsa.ts:212-224`) orders cash 1, equipment 2, land 3,
livestock 4, inventory 5, unknown 99. `debtDischarge` (`fsa.ts:227-242`) clamps the
discharge to the smaller of owed and recovered and never returns negative remaining
debt. `insolvencyRecovery` (`fsa.ts:257-286`) walks the recoveries in priority order,
discharging debt asset by asset, and `terminalSettlementPayout`
(`scoring.ts:1702-1759`) feeds it the forced-liquidation NAV buckets and applies the
deferred-sale clawback and accrued liabilities before computing the payout.

**Runtime-probed:**

```
liquidationPriority sample -> cash 1, equipment 2, land 3, livestock 4, inventory 5, unknown 99
debtDischarge(1,000,000, 400,000) -> {remainingCents: 600000, dischargedCents: 400000}
get_insolvency_status (bankrupt)  -> reason "insolvent",
  liquidationOrder [cash, equipment, land, livestock, inventory],
  recoveredCents 608000, dischargedCents 608000, remainingDebtCents 0,
  payoutCents 17,593,569, advisoryOnly true
```

No asset was counted twice: `recovered + remaining == debt` by construction in
`debtDischarge`, and the payout is bounded by residual assets
(`scoring.ts:1741-1748`).

## Solvent readout

**Runtime-probed:** while solvent, `get_insolvency_status` returns
`insolvent: false, reason: null, liquidationOrder: [], recovered 0, discharged 0,
remainingDebt 0` but a **non-zero `payoutCents` (17,592,600)** - the hypothetical
forced-basis payout. The tool description says it is "neutral while solvent". See
finding DEB-05.

## Recovery / cure

The engine cures by clearing the underlying condition (repay the line, close the
defaulted loan, restore positive NAV). The runtime probe shows the gate clears as soon
as `insolventDays` resets. However, `get_insolvency_status` publishes no cure path or
enabling tool for the active reason (finding DEB-01).
