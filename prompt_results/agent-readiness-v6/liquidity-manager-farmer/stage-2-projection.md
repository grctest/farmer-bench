# Stage 2 - Projection

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tool | `project_cash_flow` (`src/farmbench/tools/registry/finance.ts:1076`) |
| Phase | `*`, `readOnly: true` |
| Schema | hand-written closed object: `horizonDays`/`horizon_days` integer 1-365, `dry_run` (`finance.ts:1085-1105`) |
| Handler | `finance.ts:1106-1138` |
| Engine | `upcomingObligationItems` (`src/farmbench/engine/finance/obligations-night.ts`), `buildCashFlowReport` (`src/farmbench/engine/financial-report.ts`) |
| Mutation | none |
| Output | `basis`, `receivablesModeled: false`, sorted `obligations`, `cashOnHandCents`, `projectedBalanceCents`, `shortfallCents`, `critical`, `historicalLedgerCashFlow` (`finance.ts:1128-1137`) |

## What the projection is

- Horizon-sorted **known payables** from `upcomingObligationItems`, the same
  helper the Night obligation path uses, so the projection cannot invent a
  different payable list from settlement.
- Cash on hand is the persisted `finance.cashCents`.
- Shortfall is `max(0, -(cash - payables))` and `critical` is the sign flag.
- The ledger leg is **historical** (`buildCashFlowReport(state.ledger)`), not
  a forecast.

## What it is not

- It does **not** model receivables or scheduled income: open contracts,
  stored-grain sale proceeds, pending credit disbursements as inflows, or
  incoming payments are absent. The tool says so explicitly
  (`receivablesModeled: false`, `basis`).

## Finding

- **L34-R1 (Medium, V34-03):** the persona's edge is projecting cash flow, but
  the only projection is payables-only. An agent near a payable wall cannot
  see that a contracted sale or a pending disbursement will cover it, and may
  over-borrow. Disclosed but incomplete.

## Stage verdict

**Partially functional.** The payable projection is honest and consistent
with Night; the inflow side is missing.
