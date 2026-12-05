# Stage 1 — Standing

Gate: input-supplier standing derived from persisted settlement history, not a caller
claim. Verdict: **PARTIAL** (live writers/readers; credited at order placement, not
settlement, and place/cancel can net positive — SUP-03; cross-supplier inheritance — SUP-04).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | `order_input` (`tools/registry/inputs.ts:158`, schema via `inputActionSchema`); standing surfaces in its result (`supplierStandingScore/PriceMultiplier/Delta`) and in `get_input_market` quotes |
| Registration / availability | `inputsToolEntries` in `TOOL_REGISTRY` (`tools/registry.ts:195`); availability phase M/A/E + handler cash/product checks |
| Handler | `inputs.ts:395` → `placeInputOrder(state, product, supplier, quantity, {seed, …})` |
| Engine mutation | `getInputSupplierReputationScore(state, supplier.id)` (`reputation.ts:353`) → factor `score/100`, price via `reputationServiceFeeMultiplier` (`:127`); credit via `withSupplierSettlementStanding` (`input-supplier-standing.ts:24`) **inside `placeInputOrder` at placement** (`input-market.ts:960`), delta +1 (<50k¢) / +2 (≥50k¢), once per `input_supplier_settled:<orderId>` marker |
| Scheduler / Night caller | None for standing writes; delivery settles later (`deliverDueInputOrders`, `market-system.ts:853`) with no standing write |
| Persisted state / invariants | Reputation counterparties (per-supplier key `input_supplier:<id>` **and** generic `COUNTERPARTY.inputSupplier`, dual-written by `recordInputSupplierStanding:394`); settlement marker in `programsState.applications` |
| Observation | Order result fields; `inputMarketObservation` in-transit/se shortage views (`input-market.ts:1496`) |
| Ledger / NAV | Order cost prepaid (`prepaid_expenses`/`cash`, `input-market.ts:903`); delivery moves prepaid→inventory (`:1057`); standing affects future price/quantity, hence NAV indirectly |
| Exact symbols | `withSupplierSettlementStanding`, `recordInputSupplierStanding`, `getInputSupplierReputationScore`, `inputAvailability` (`input-market.ts:159`: `round(min(stock,req)*(0.8+0.2*reputation))`, reputation = score/100) |

**Reality:** standing is state-derived and caller-proof, but it is credited when the
prepaid order is *placed*, before delivery/settlement, and cancellation docks only
−1 — a cancelled ≥50,000¢ order nets +1 standing, repeatable for grind (SUP-03).
A supplier with no per-id record inherits the generic score earned with other
suppliers (SUP-04).
