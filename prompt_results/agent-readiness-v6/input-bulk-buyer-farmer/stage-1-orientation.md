# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are current quotes, macro signals, stock, tank reserves, incoming deliveries and shock warnings visible before buying?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_input_market` (`markets.ts:2026`), `get_observation`, `get_machinery_status` (`machinery.ts:646`), `get_supply_shocks` (`advanced-systems.ts:340`) |
| Registration | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` |
| Handler/read | `src/farmbench/tools/registry/market-input-quote.ts` builds quote rows with `supplierQuotedUnitPriceCents`, `bulkDiscountCents`, `macroCouplingReadout`; `src/farmbench/engine/input-market.ts#inputMarketObservation` returns in-transit cents, pending order count and seed-shortage alerts |
| Persisted state | `state.market` prices/profiles, `state.supplyShocks.records`, `state.scheduled` input deliveries, machinery fuel tanks |
| Observation/alert | input quote rows, `marketStatus.rhythm`, seed-shortage alerts |
| Ledger/NAV | read-only |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass (pure reads); Effective pass; Observable pass; Settled n/a; Repeatable pass.

## Note
The macro readout is visible (`betaCommodity`, `betaEnergy`, `energyMovePct`, `commodityMovePct`) even though the energy move is always zero (stage 2).
