# Stage 3 - Ordering

Goal: `order_input` with seed product, quantity, optional variety and refuge arguments; verify next-morning delivery, deposit, refuge gate, variety stock window, supplier shock/strike, stock caps, COD and `pendingInputs` before planting.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` order 51, phase `M/A/E` (`:154-164`) | source-verified |
| Product/quantity | catalog product required (`:167-178`); `placeInputOrder` requires a positive safe-integer quantity (`src/farmbench/engine/input-market.ts:626-632`) | source-verified |
| Variety resolution | catalog or engine variety must exist (`inputs.ts:206-214`), crop must match the seed product (`:215-231`, with the `corn_early` allowance) | source-verified |
| Variety stock window | `varietyOrderAvailability` (`inputs.ts:232-242`); called with defaults, so demand 0.5 and unlimited units make `STOCK_OUT` unreachable (F-VS-03) | source-verified |
| Variety price | premium from catalog `seed_cost_premium_pct` or engine `seedCostCentsPerAcre`, minus the early-order discount (`inputs.ts:243-262`) | source-verified |
| Encoded seed id | `seedProductIdForVariety(product.id, varietyId)` (`inputs.ts:250`; `src/farmbench/catalog/varieties.ts:80-86`) | source-verified |
| Delivery | next-morning lead time by supplier policy; forward `deliveryDay` rolls into the next year when not in the future (`input-market.ts:885-910`); `pendingInputs` observation lists paid-but-undelivered orders | source-verified |
| Deposit | `seedOrderDepositCents` = 10% for seed (`input-market.ts:311-321`), reported in result data (`:1010`), not separately posted - the full order cost is prepaid | source-verified |
| Refuge gate | `refugeOrderGate` before the order settles (`input-market.ts:635-651`), also re-run inside `placeInputOrder` (`:633-651`) | source-verified |
| Refuge basis | persisted identity if present, else caller attestation (`input-market.ts:1265-1280`); the attestation is then persisted on the lot (`:868-873`, `:933-939`) - F-VS-02 | source-verified |
| Supplier shock/strike | seeded on the `markets` stream only when a seed is supplied (`input-market.ts:718-760`); `SUPPLIER_STRIKE_PROBABILITY` can return `STOCK_OUT strike:true` | source-verified |
| Stock caps | `INPUT_STOCK_CAPS[category]` bounds the order (`input-market.ts:671-687`); `supplierStockUnits` is ignored and echoed (`:685-687`) | source-verified |
| Persisted stock read | `state.extendedSystems?.inputMarket?.stock` is read (`:676`) but no writer exists in `src/` (F-VS-04) | source-verified |
| COD | supplier COD policy + farm credit rating from `programsState.applications` (`inputs.ts:376-394`), mapped to `COD_REQUIRED` on insufficient funds (`:419-428`) | source-verified |
| Partial fill | rationing/short fill returns `PARTIAL_FILL` and posts an `INPUT_ETA_REVISED` notice (`inputs.ts:429-471`) | source-verified |
| Prepaid settlement | full cost debited to `prepaid_expenses`, credited cash; delivery consumes the scheduled item (`input-market.ts:930-1017`) | source-verified |
| Cancel/refund | `cancel_input_order` -> `cancelInputOrder` (`input-market.ts:395-...`): seed refunds less a restocking fee, other categories in full, supplier standing -1 once (`:453-520`) | source-verified |
| Supplier fill helper | `supplierOrderFill` has no production caller in `src/` (F-VS-05) | source-verified |

## Trace

`order_input` -> variety resolution/price -> `refugeOrderGate` -> `placeInputOrder` -> caps/shock/strike/rationing -> prepaid ledger + scheduled `input_delivery` (seed lot with `specialtyIdentity`) -> morning delivery tick -> inventory lot -> `pendingInputs`/seed-shortage alerts -> plant. Caller stock units never create supply; caller refuge numbers are used only when no persisted identity exists and then become persisted.

## Verdict

Functional with dead stock paths (source-verified). Ordering, pricing, delivery, caps, COD and cancellation settle; the variety stock-out and supplier-stock mechanics are not reachable.
