# Stage 1 — Standing

**Question:** is input-supplier standing derived from persisted settlement history, not a caller claim?

## Verdict

**Functional, with an economic exploit (SSH-02).** Every gate passes in current source except
that the per-order standing credit is flat, so a 1-cent seed order earns the same +1 as a
large input order and the score can be farmed cheaply. Runtime was not re-probed.

## Evidence matrix

| Gate | Status | Tool / symbol | Evidence class | Notes |
|---|---|---|---|---|
| Exposed | Pass | `get_input_market` (`supplierStandingPriceMultiplier`), `get_reputation` (counterparty graph), `order_input` result (`supplierStandingScore`, `supplierStandingDelta`, `supplierStandingKey`) | source-verified | All three are provider-visible; none has a placeholder/agentSafe gate. |
| Reachable | Pass | `order_input` phase `M/A/E`, no domain prerequisite; catalog supplier exists; standard opening cash is 10,000,000c | source-verified | `order_input` resolves `product.supplier_id` against `supplier_policies`. |
| Executed | Pass | `placeInputOrder` → `inputMarket.ts:686` reads score, `:979` calls `withSupplierSettlementStanding` on `OK`/`PARTIAL_FILL` | source-verified | `cancelInputOrder` (`:461`) docks −1 once via the `input_supplier_cancelled:<orderId>` marker. |
| Effective | Pass | `inputAvailability(orderStock, qty, score/100)` (`input-market.ts:692`) and `reputationServiceFeeMultiplier(score)` (`:688-689`, applied `:801`) | source-verified | Neutral 50 → 0.9 fill factor and 1.0× price; 100 → 1.0 fill and 0.95× price. |
| Observable and recoverable | Pass (partial) | `get_input_market` per-product multiplier; `get_reputation` report; `order_input` result delta | source-verified | Before the first order, the per-supplier key is absent and the shared `input_supplier` record is neutral 50. `order_input` returns the delta and key it wrote. |
| Settled and durable | Pass | `state.reputation.counterparties` + `programsState.applications` marker `input_supplier_settled:<orderId>` | source-verified | Persisted in `FarmState`; invariant `assertReputation` bounds score 0..100; no year-boundary reset found. |
| Repeatable and economical | **Fail (SSH-02)** | `withSupplierSettlementStanding` (`input-supplier-standing.ts:27`): `costCents >= 50_000 ? 2 : 1` | source-verified | A 1-seed `seed-corn` order costs 1c and earns +1 standing; `order_input` has no per-day cap. |

## Complete trace

| Layer | Exact source symbol | Detail | Evidence class |
|---|---|---|---|
| Public tool / action | `order_input` (`src/farmbench/tools/registry/inputs.ts:158`), `cancel_input_order` (`:492`), `get_input_market` (`src/farmbench/tools/registry/markets.ts:2530`), `get_reputation` (`src/farmbench/tools/registry/community.ts:428`) | `order_input` takes `product`/`item`, `quantity`/`qty`, optional `supplier`/`supplier_id`, seed-lot options and refuge attestation. `get_input_market` and `get_reputation` are read-only. | source-verified |
| Exact schema | `inputActionSchema('order_input')` via `schemaWithExtraArgs` (`inputs.ts:56-67`), generated fallback schema for `inputs` domain; `get_reputation` `schemaWithExtraArgs('get_reputation','community', …)` | Provider schema is the closed domain migration schema; args are normalized through `normalizeToolArgKeys` and validated by `validateToolArgs` (`runner/tool-validation.ts:252`). | source-verified |
| Registration & availability predicate | `TOOL_REGISTRY` assembly (`tools/registry.ts:882`), `isAgentAdmitted` (`:1000`), `availableToolsForState` (`:1092`) | `order_input`/`cancel_input_order` are `M/A/E`; read tools are `*`; none declares `placeholder` or `agentSafe:false`. `order_input` has no domain prerequisite. | source-verified |
| Handler | `inputsToolEntries` `order_input.invoke` → `placeInputOrder` (`input-market.ts:595`); `cancel_input_order` → `cancelInputOrder` (`:395`) | Handler resolves catalog product and supplier, builds `orderedProduct`, and delegates to the engine. | source-verified |
| Engine mutation | `placeInputOrder`: `supplierScore = getInputSupplierReputationScore(state, supplier.id)` (`:686`), `supplierStandingFactor = supplierScore / 100` (`:687`); `withSupplierSettlementStanding` (`:979`) → `recordInputSupplierStanding` (`reputation.ts:390`) → `adjustReputation` (`reputation.ts:196`) | Writes `input_supplier:<supplierId>` and mirrors `input_supplier`; clamps 0..100; appends the settlement marker. | source-verified |
| Scheduler / Night caller | No Night caller; standing is written synchronously at order placement. `deliverDueInputOrders` (`input-market.ts:1049`, called by `createMarketSystem` at `market-system.ts:1008`) moves the prepaid amount to inventory. | The ledger debit `prepaid_expenses`/cash happens at order time; delivery moves prepaid → inventory. | source-verified |
| Persisted state & invariants | `FarmState.reputation.counterparties` and `programsState.applications` | `assertReputation` (`state/invariants-community.ts:199-231`) requires integer 0..100 and non-negative counters; markers are plain strings. | source-verified |
| Observation / alert | `get_input_market` products[].`supplierStandingPriceMultiplier`; `get_reputation` `reputationReport` (`reputation.ts:461`); `order_input` data `supplierStandingKey/Score/PriceMultiplier/Delta` | No dedicated alert; standing is observable through the market board and order receipt. | source-verified |
| Ledger / NAV settlement | Order: debit `prepaid_expenses`, credit `cash` (`input-market.ts:920-931`); delivery: debit `inventory`, credit `prepaid_expenses` (`:1080-1090`); `prepaid_expenses` valued at par in `computeNav` (`scoring.ts:1141`) | Standing itself is not valued into NAV (matches reputation docs); it changes price and fill only. | source-verified |

## Findings touching this stage

- **SSH-02 (Medium)** — flat +1/+2 standing delta is farmable with 1-cent orders.
- **SSH-07 (Low)** — per-supplier delta is mirrored into the shared `input_supplier` key.

## Fixed-seed probe plan (not executed)

- Seed `shock-hedger-1`, ruleset `realism_v1`, standard opening farm, 365-day horizon.
- Would check: initial `get_reputation` score 50 → `order_input` 1 seed-corn → score 51 and
  `get_input_market.supplierStandingPriceMultiplier` changes; replay of the same order cannot
  double-credit. **Not run** — no operator authorization for a dispatcher probe.
