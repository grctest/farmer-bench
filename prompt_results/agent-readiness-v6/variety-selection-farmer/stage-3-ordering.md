# Stage 3: Ordering — variety-selection-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`order_input` (`M/A/E`): next-morning delivery, deposit, refuge gate, variety stock window, supplier shock/strike, stock caps, COD and `pendingInputs` before planting.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `order_input` in `inputsToolEntries` (`inputs`, `M/A/E`) | source-verified |
| Provider schema / fallback / aliases | Schema admits `product`, `quantity`/`qty`, `variety`, `refugeAcres`/`refuge`, `supplier`; `item`, `varietyId`, `variety_id` are read by the handler but absent from the closed schema (L-56-4) | source-verified |
| Dispatcher validation | `validateToolArgs` rejects unknown keys; `normalizeToolArgKeys` mirrors `supplier_id` | source-verified |
| Handler | `inputs.ts#order_input` resolves product/supplier, applies a catalog or engine variety premium, checks `varietyOrderAvailability`, validates refuge bounds, then calls `refugeOrderGate` and `placeInputOrder` | source-verified |
| Engine mutation | `placeInputOrder` posts a deposit, applies `supplierOrderFill`/`supplierConstrainedQuantity`, `SUPPLIER_PRICE_SHOCK_PROBABILITY`, `SUPPLIER_STRIKE_PROBABILITY`, `INPUT_STOCK_CAPS` and COD; `inputDeliveryEtaTick` schedules next-morning delivery | source-verified |
| Scheduler / Night caller | `deliverDueInputOrders` on the delivery tick moves goods to `inventory` and updates `pendingInputs` | source-verified |
| Persisted state / invariants | Orders, `pendingInputs`, seed lots and ledger rows persist; `assertStateInvariants` checks cash/ledger agreement | source-verified |
| Observation / alert | `inputMarketObservation` and ETA notices expose `pendingInputs`, shortages and enabling tools | source-verified |
| Ledger / NAV / scoring | Deposit/refund and short-fill/strike post once through `postLedgerEntry`; value enters NAV through ledger and inventory | source-verified |

## Positive path

An in-stock seed SKU with a valid variety and compliant refuge acres orders on credit or COD, posts a deposit, and arrives the next morning with a graded seed lot.

## Negative / guard path

Unknown product/supplier/variety returns `UNKNOWN_ID`; out-of-band refuge acres return `VALIDATION_ERROR`; `STOCK_OUT`, `REFUGE_REQUIRED`, `REFUGE_SHORTFALL`, `INSUFFICIENT_FUNDS`, strike and short-fill are specific and non-destructive. `cancel_input_order` and `relicense_seed` provide recovery.

## Exact source citations

- src/farmbench/tools/registry/inputs.ts#inputsToolEntries#order_input#relicense_seed#cancel_input_order
- src/farmbench/engine/input-market.ts#placeInputOrder#seedOrderDepositCents#seedOrderRefugeCheck#refugeOrderGate#supplierOrderFill#SUPPLIER_PRICE_SHOCK_PROBABILITY#SUPPLIER_STRIKE_PROBABILITY#INPUT_STOCK_CAPS#deliverDueInputOrders
- src/farmbench/catalog/varieties.ts#seedProductIdForVariety#varietyIdFromSeedProductId#varietyOrderAvailability#varietySeedCostCentsPerAcre
- src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME

## Evidence labels

**source-verified** for all traced rows; **committed-artifact** for the fallback-schema JSON; **historical** for prior leads. No **runtime-probed** claim.

## Stage-specific findings

- **L-56-4 (Low)** — three handler aliases are not provider-visible on this tool.
- **H-56-3 (High)** — the refuge check is an attestation, not planted truth; detailed in stage 5.
