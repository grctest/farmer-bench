# Stage 4: payables and cash-flow projection

Docs: `lat.md/finance.md` (Obligations, tax, and bankruptcy). Source:
`src/farmbench/engine/finance/obligations-night.ts`,
`src/farmbench/engine/financial-report.ts`,
`src/farmbench/engine/observe.ts`,
`src/farmbench/tools/registry/finance.ts`.

## Attempts

### Hide the shortfall until it is too late

- `upcomingObligationItems` (`obligations-night.ts`) aggregates scheduled
  payables, term loans, premiums, lease rent, wages payable and
  property-tax installments into a horizon-sorted wall.
- The same items feed `Observation.cashFlow` every round (built in
  `observe.ts#buildObservation`), so the wall is visible without a tool call.
- `get_upcoming_obligations` (`registry/finance.ts:1010`) returns it
  explicitly, and `project_cash_flow` (`:1076`) combines it with
  `buildCashFlowReport` (`financial-report.ts`) to publish the projected
  balance and shortfall.
- A high-severity finance alert fires when payables exceed cash on hand.
- Classification: **guarded** (the shortfall is disclosed before it lands).

### Manipulate the projection with caller numbers

- Both tools read persisted finance state and the ledger; the projection is a
  pure report. Caller-supplied horizon/price keys are not settlement inputs.
- Classification: **guarded**.

### Roll the horizon past the due date

- The wall defaults to a 30-day horizon; items outside it are not listed in
  that window. `project_cash_flow` accepts a caller horizon, so a long-horizon
  projection is available rather than hidden.
- Classification: **guarded** for the tool surface; the default window is a
  disclosure choice, not a gate.

## Note

The operating line comes due on day 275 and the lender package window is
days 1-30, both published through this wall when in range.
