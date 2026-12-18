# Stage 2 — Reachable (discovery and interaction)

**Gate.** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

**Stage result: Pass**, with INS-01 as agent friction (the standing multiplier is visible but the score/band/next-tool view is not assembled).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `order_input` available in M/A/E, no domain prerequisite | `tools/registry.ts#availableToolsForState:1054-1088`; entry `inputs.ts:155-164` phase `M/A/E`; `LIVESTOCK_ONLY_TOOLS` at `registry.ts:1041-1051` does not include it | source-verified |
| `get_input_market`, `get_reputation` available in any phase | `markets.ts:2023-2026`, `community.ts:423-426` phase `*` | source-verified |
| Discovery through a status tool | `get_input_market` returns catalog-derived quotes with `supplierStandingPriceMultiplier` (`market-input-quote.ts:65-223`, `markets.ts:2048-2071`); `get_reputation('input_supplier')` returns score+band (`community.ts:437-475`); `get_observation().reputation` lists all keys (`observe-views.ts:5412-5426`) | source-verified |
| Documented interaction is a public tool | `order_input` (`inputs.ts:155-488`) → `placeInputOrder` | source-verified |
| Cash gate | `input-market.ts:840-849` `INSUFFICIENT_FUNDS` with required/available cents | source-verified |
| COD gate | `inputs.ts:376-394,419-428` → `input-market.ts#supplierRequiresCashOnDelivery:234-242`; `COD_REQUIRED` with enabling tool `borrow_operating_line` indirectly via handler | source-verified |
| Capacity / stock / shocks | `INPUT_STOCK_CAPS` `input-market.ts:274-285`; `inputAvailability` :176-183; `rationedSupplyQuantity` from `supply-shocks.ts` at :735-751 | source-verified |
| No caller-forged standing | Handler resolves supplier id against catalog (`inputs.ts:179-186`) and never reads a score/band argument; `registry-types.ts#normalizeToolArgKeys:354` mirrors id aliases only | source-verified |
| Enabling-tool hints | `REFUGE_ENABLING_TOOL='order_input'` (`input-market.ts:1159`); `INSUFFICIENT_INVENTORY` for seed names `order_input` (`input-market.ts:1468`) | source-verified |
| Standing view gap | No `inputSupplierStandingView`; `get_input_market` publishes only the multiplier (`market-input-quote.ts:192`) → INS-01 | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `order_input` with `product`/`item`, `quantity`/`qty`, `supplier`/`supplier_id`; optional seed-lot, refuge and delivery-day aliases as in stage 1. Read tools: `get_input_market` (no applied filters; non-applied keys echoed via `ignoredMarketReadArgs`, `markets.ts:2033`), `get_reputation({counterpartyId:'input_supplier'})`.
- **Registration and availability predicate.** `TOOL_REGISTRY:844` → `providerVisibleTools:968` → `toolsForPhase` → `availableToolsForState:1054`. `order_input` phase `M/A/E`, no `available`/`prerequisite` predicate; `get_input_market` phase `*`; `get_reputation` phase `*` with required id alternative.
- **Handler.** `inputs.ts:165-486`: catalog product/supplier resolution, variety and seed-lot parsing, refuge gate (`refugeOrderGate`, `input-market.ts:1253-1333`), COD rating from `programsState.applications` `credit_rating:*`, then `placeInputOrder`. Rejections: `UNKNOWN_ID`, `VALIDATION_ERROR`, `STOCK_OUT`, `REFUGE_REQUIRED`, `REFUGE_SHORTFALL`, `COD_REQUIRED`, `INSUFFICIENT_FUNDS`.
- **Engine mutation.** `placeInputOrder:596-1024` — availability/price/rationing computed from state, ledger posting, scheduled item, standing credit.
- **Scheduler/Night caller.** Morning delivery via `market-system.ts:987`; `runTick:83-120` enforces canonical order and re-validates invariants after each tick.
- **Persisted state and invariants.** `state.reputation.counterparties`, `state.scheduled`, `state.ledger`, `programsState.applications` markers; invariants as stage 1.
- **Observation/alert.** `get_input_market`; `get_observation().reputation`; seed-shortage alerts from `input-market.ts#inputMarketObservation:1574+` with `enablingTool: 'order_input'`; ETA-revision notice from `inputs.ts:429-471`.
- **Ledger/NAV settlement.** Prepaid debit/cash credit at placement (`input-market.ts:921-933`); NAV via `computeNav:1032`.
- **Exact source symbols.** `tools/registry.ts#availableToolsForState`, `#REQUIRED_TOOL_ARGS`, `tools/registry/inputs.ts#inputsToolEntries`, `tools/registry/markets.ts#get_input_market`, `tools/registry/community.ts#get_reputation`, `engine/input-market.ts#placeInputOrder`, `#refugeOrderGate`, `#supplierRequiresCashOnDelivery`.
- **Evidence class.** source-verified; runtime not re-probed.

## Assessment

- Reachable: **Pass** — a cash-ready agent in any of M/A/E can call `order_input` for a catalog product and observe the supplier's price effect through `get_input_market`; no hidden state or caller-supplied score is needed.
- Friction: INS-01 (Medium) — the agent must combine two reads to learn the standing band and the actual multiplier; there is no supplier-scoped view with a next enabling tool.
