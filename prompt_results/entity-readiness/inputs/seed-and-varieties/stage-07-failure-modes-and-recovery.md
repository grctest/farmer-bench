# Stage 7 — Failure modes and recovery (`seed-*` / variety ids)

Persona: seed `1`, `realism_v1`, canonical opening `standard`, 365-day horizon.
Evidence class: **source-verified**; runtime not re-probed.

**Stage result: Fully functional (source-verified).** Enumerated guard paths
each return a specific code on the unchanged input state, with an enabling tool
where recovery requires another action.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Rejection codes are registered in `tools/tool-codes.ts#TOOL_RESULT_CODES` / `DOMAIN_REJECTION_CODES`; dispatcher classifies agent input as `VALIDATION_ERROR`, not `HARNESS_ERROR`. |
| Reachable | Pass | Guards run at the tool boundary and at work-order activation. |
| Executed | Pass | Handler returns `{ state, code, data }`; dispatcher commits only after guards. |
| Effective | Pass | Rejections post no cash/inventory/seed consumption. |
| Observable/recoverable | Pass | Codes carry `reason`, `enablingTool`, `available` or minimum quantities. |
| Settled/durable | Pass | No state leak on rejection (`registry-work-order-planting.ts` line 1600 returns original `state`). |
| Repeatable/economical | Pass (support) | Retry after the enabling action succeeds; no runtime retry probed. |

## Failure-mode matrix (source-verified)

| # | Scenario | Code / result | Non-destructive evidence | Exact symbol |
|---|---|---|---|---|
| 1 | Unknown seed SKU at order | `UNKNOWN_ID` | `state` returned unchanged | `tools/registry/inputs.ts` lines 173–177 |
| 2 | Insufficient cash at order | `INSUFFICIENT_FUNDS` with required/available | Return before `postLedgerEntry` | `input-market.ts#placeInputOrder` lines 840–849 |
| 3 | Supplier stock cap / strike / shock rationing | `STOCK_OUT` (with `strike`/`rationingPct`) | Return before any posting | `placeInputOrder` 695–751 |
| 4 | Non-integer or non-positive quantity | `VALIDATION_ERROR` | Return at top of handler/engine | `inputs.ts#numberArg`; `placeInputOrder` 617–623 |
| 5 | Variety id unknown at order | `UNKNOWN_ID` | No premium/lot minted | `inputs.ts` 212–214 |
| 6 | Variety crop mismatch at order | `VALIDATION_ERROR` with reason | No order created | `inputs.ts` 218–231 |
| 7 | Variety sold out / past late cutoff | `STOCK_OUT` with note | No order created | `inputs.ts` 236–242 (`varietyOrderAvailability`) |
| 8 | Cancelled seed order | `OK` with `feeCents` = deposit forfeited | Refund minus deposit; no inventory minted | `input-market.ts#cancelInputOrder`, `SEED_ORDER_DEPOSIT_PCT` |
| 9 | Out-of-window / cold seedbed plant | `COLD_SEEDBED_ZERO_YIELD` with `enablingTool: plant_field` | Order not created; no seed consumed | `registry-work-order-planting.ts` 1899–1911 |
| 10 | Wrong-crop named seed lot | `VALIDATION_ERROR` with reason `seed lot is not seed-<crop> seed` | No work order posted | `registry-work-order-planting.ts` 1194–1207 |
| 11 | Unlicensed saved trait seed | `LICENSE_REQUIRED` with fine and `enablingTool: relicense_seed` | Fine posted once, order refused | `registry-work-order-planting.ts` 1164–1175; `relicenseSeedLot` |
| 12 | No seed inventory at plant | `INSUFFICIENT_INVENTORY` with required/available and `order_input` | Proposed order rolled back to original `state` | `input-market.ts#requireSeedInventoryForPlantOrder`; `registry-work-order-planting.ts` 1615–1617 |
| 13 | Duplicate application / second activation | `ALREADY_CONSUMED` | `workOrderIds` seam prevents a second debit | `input-market.ts#consumeSeedInventoryForPlantOrder` 1495–1506 |
| 14 | Caller-forged rate/population | `populationFactor` echoed/ignored, rate from catalog | No caller rate reaches yield | `registry-work-order-planting.ts` 1864–1866; `seedRateSeedsPerAcre` |
| 15 | Below-20% seed rate | `VALIDATION_ERROR` with `minimumSeedUnits` | No work order booked | `registry-work-order-planting.ts#seedPopulationOutcome` |
| 16 | Duplicate delivery replay | `TypeError` (harness-class invariant) | Delivery throws before double-mint | `input-market.ts#deliverDueInputOrders` 1073–1077 |

## Complete trace (common lanes)

| Lane | Source-verified detail | Evidence class |
|---|---|---|
| Public tool/action + schema | `order_input`, `cancel_input_order`, `relicense_seed`, `plant_field`, `activate_work_order`, `get_input_market`; closed schemas admit the ids/amounts needed to recover. | source-verified |
| Registration + availability | Single registrations in `inputs.ts`, `field-work.ts`, `scheduler.ts`; `registry.ts#TOOL_REGISTRY` duplicate name throws at construction via frozen `TOOL_BY_NAME` index. | source-verified |
| Handler / engine mutation | Guard → unchanged state or single posting; `postLedgerEntry` balanced-entry and once-key checks; `assertStateInvariants` on every tick. | source-verified |
| Scheduler/Night caller | Queued plant order consumed at activation (`scheduler/index.ts` 1440–1470); `SEED_INVENTORY_SHORTFALL` notice with `enablingTool: order_input`. | source-verified |
| Persisted state + invariants | No seam written on rejection; once-keys and unique ids prevent duplicate settlement. | source-verified |
| Observation/alert | `inputMarketObservation` shortage alerts, `NOTICE-REFUGE-*`, `COLD_SEEDBED_ZERO_YIELD`, `LICENSE_REQUIRED` enabling tools. | source-verified |
| Ledger/NAV settlement | Rejection posts nothing; accepted paths post exactly once and NAV reads persisted balances. | source-verified |

No findings against this stage. (S-5 is a *success-path* validation gap, traced in
Stages 3 and 5, not a rejection-path defect.)
