# Verification - debt-spiral / bankruptcy farmer

## Runtime-probed

`/tmp/opencode/rerun/p03-finance.ts` (in-process dispatcher on seed 1, no provider):

- opening `get_credit_status`, `get_insolvency_status`, `get_upcoming_obligations`,
  `project_cash_flow` all returned `OK` and consistent numbers;
- emergency micro without distress refused (`NO_DISTRESS`); under distress drawn
  500,000c cap from an oversized request; second draw refused (`OPEN_EMERGENCY_LOAN`);
- `borrow_operating_line` 100,000c moved cash and debt exactly; `repay_operating_line`
  reversed it;
- `request_credit` refused out-of-set products with a redirect reason;
- `bankruptcyReason` = `insolvent` for `insolventDays: 3`; dispatcher returned
  `BANKRUPT`; `get_insolvency_status` published the same reason with liquidation order,
  recovery, discharge and zero remaining debt;
- clearing the reason returned `bankruptcyReason` to `null` and calls worked again.

`/tmp/opencode/rerun/p03-parity.ts`: `get_upcoming_obligations` and
`project_cash_flow` publish the same lease-rent item; the observation's `cashFlow`
aggregate covers the same horizon.

## Source-verified only

- Night composer order and once-only interest (`finance-system.ts`,
  `lending-night.ts`).
- Covenant day 306, cure window, breach markers, line rollover and default
  (`lender.ts`).
- Emergency micro interest period and once-open rule (`finance.ts`, `credit.ts`).
- Liquidation priority and discharge arithmetic (`fsa.ts`).
- Overdraft-distress ordering (DEB-03).

## Not verified

- A full-year leveraged run to actually provoke covenant breaches, line freeze,
  overdraft distress and terminal bankruptcy through natural play. The brief forbids
  full scored runs and the shared environment was heavily loaded; the terminal
  authorities were probed by injected finance counters instead.
- `bun test`/the check chain (forbidden).

## Commands

```sh
bun /tmp/opencode/rerun/p03-finance.ts
bun /tmp/opencode/rerun/p03-parity.ts
```
