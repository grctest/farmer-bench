# Stage 1 - Identity and terms

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Type | `ForwardMarketingContract` with types `forward|deferred_pay|hta|basis|min_price` | `engine/markets.ts:171-184`, `:194-225` | source-verified |
| Statuses | `open|pending_payment|settled|defaulted` | `engine/markets.ts:187-191` | source-verified |
| Terms readout | `get_contract_terms` spreads the contract + live spot + offer + fee bands | `tools/registry/quotes.ts:703-757` | source-verified |
| Settlement readout | `get_contract_settlement` lines | `quotes.ts:759-794` | source-verified |
| Spot row | resolves `marketPrice(market, contract.cropId)` per row | `quotes.ts:723-730` | source-verified |
| Force-majeure claim | from state `forceMajeure`, filed/safety inspection/weather record | `quotes.ts:735-744` | source-verified |

## Trace

The contract is a persisted state record with an id, crop, buyer, quantity, unit, price, absolute delivery date, optional payment date/slot, status, delivered and shortfall quantities, and settlement fields. The readout is state-derived. The earlier prompt caveats FWD-01 (corn-quote row pricing) and FWD-02 (caller-labelled force majeure) do not reproduce in current source: each row uses its own `contract.cropId`, and the claim is read from state.

## Stage verdict

**Fully functional.** Statuses, terms and readouts are state-derived; no caller rate, price, premium or deadline is accepted by the readout.
