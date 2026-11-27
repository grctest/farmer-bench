# Stage 04 — Nightly life and deadlines

**Verdict: Partial (settlement live; cross-year deadline blind spot FWD-03).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Nightly/annual lifecycle: accrual, notice/payment days | `engine/marketing-contracts.ts#settleDueCollections`, `engine/financial-lifecycle.ts#advanceFinancialLifecycles`, `engine/market-system.ts#applyDeliveryWindowMisses` (`market-system.ts:721`) | Collections and delivery penalties run from the market/finance Night systems (CA `finance.md#Lifecycles`) | S/CA |
| Specific deadline and enabling tool | `tools/registry/finance.ts#namedDeadlines` at `219-227` | `contract_delivery:<id>` with `get_contract_terms`; `contract_appeal:<notice>` with `appeal_contract_default` | S |
| Non-destructive missed-deadline path | `engine/marketing-contracts.ts` default haircut + `recordDefaultReputation` (`marketing-contracts.ts:941,1281`) | Default posts haircut and reputation hit; appeal restores relationship after evidence (CA `marketing-channels.md`) | S/CA |

## Complete trace

- **Scheduler / Night caller**: `engine/tick.ts#runTick` → market and finance system slots → `createMarketSystem` / `createFinanceSystem` (CA `finance-night.md`).
- **Engine mutation**: contract status `pending_payment → settled|defaulted`, `receivableCents`, `settlementCents`; ledger post through `postLedgerEntry`.
- **Persisted state / invariants**: `state.market.contracts`, `state.ledger`, `state.reputation`; invariant hub validates status transitions.
- **Observation / alert**: `get_contract_terms`, `get_contract_settlement`, `CONTRACT_DEFAULT` notice, `get_upcoming_obligations` wall.
- **Finding FWD-03**: `finance.ts:220` requires `contract.deliveryYearIndex === state.clock.yearIndex` before publishing the delivery deadline. A contract signed for next year's delivery day (allowed by `markets.ts:927-930` style date rollover for futures and by `signForwardContract` for cross-year delivery) never appears in the current-year wall. Fix: absolute ordinal comparison as in FUT-02.
- **Positive regression**: sign a day-10 next-year delivery contract on day 350; assert the deadline appears by day 360 with `enablingTool:'get_contract_terms'`.
- **Negative regression**: a delivery beyond the 60-day horizon stays absent; settled contracts remain excluded (`finance.ts:221`).
- **Evidence class**: S/CA; no runtime probe.
