# Gate 9 — Settled and durable

**Verdict: Fully functional.** Seed, fuel, drying, inventory, N-credit state, receivables, liabilities and NAV post once and survive replay/year rollover.

Evidence class: `source-verified`.

## Required trace tuple

| Element | Evidence | Symbol | Evidence |
|---|---|---|---|
| Public tool/action | `plant_field`, `harvest_field`, `manage_storage` (`dry_batch`/`aerate`), `sell_spot`, `settle_elevator`, `settle_specialty_contract` | tool entries | source-verified |
| Handler | order-id-keyed completion; `buildSettlementTicket`; `postLedgerEntry` | `ledger.ts:150` | source-verified |
| Engine mutation | ledger double-entry; inventory/soil/stand updates; `receivables` | `FarmState` | source-verified |
| Scheduler / Night | `runTick` persists state after each call; `assertStateInvariants` validates | `invariants.ts:256` | source-verified |
| Persisted state | `ledger`, `inventory`, `soil`, `fieldHistory`, `receivables`, `workOrders` | `FarmState` | source-verified |
| Observation / alert | `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement` | observability | source-verified |
| Recovery | none needed (idempotent) | — | source-verified |
| Buyer / disposal gate | `assertLotSaleable`, `specialtyIdentityGates` | — | source-verified |
| Ledger / NAV | `computeNav`, `scoreFarmRun` | `scoring.ts:1141`, `scoring.ts:1408` | source-verified |

## Once-only and replay proof

- Harvest completion is keyed by the work-order id and clears `field.cropStand`; a replay throws (`applyHarvestCompletion` guard `field.cropStand?.cropId !== crop.id → TypeError`), so no second lot or N credit is minted.
- The legume N credit is applied inside harvest completion only; clearing the stand prevents double-credit even if the same order were re-invoked.
- Drying uses `dryerBatchOnceKey`/`dryerBatchFeeOnceKey`; replays are no-ops.
- Sale tickets and elevator settlements decrement inventory and post cash once; a second sale cannot exceed the remaining quantity.
- Dispatcher caches idempotency by `callId` + content hash (`dispatcher.ts#invokeTool`), so a reused call with identical args cannot double-apply.
- `assertStateInvariants` (`state/invariants.ts:256`) runs the field-history, ledger-balance, inventory and harvest-summary invariants after state changes; `assertHarvestSummaryState` enforces `netCents = revenueCents − costCents` and the 4-year cap.

## NAV and settlement reconciliation

- `computeNav` values `inventory` at settled basis, `soil`/stand as production state, and `ledger` cash/receivables; a stored damaged lot reflects the lost quantity and grade, so NAV falls as consequence accumulates.
- `scoreFarmRun` produces held and liquidation marks; bankruptcy forces the liquidation basis.
- Harvest, haul, drying, sale and elevator tickets each post exactly once and reconcile to the lot cash.

## Positive / negative checks

- **Positive:** a harvested soybean lot posts one `crop_sales`/cash entry at settlement and one `seed_expense` at planting.
- **Negative:** replaying completion of the same order throws (stands cleared), not double-posts; a second sale of a sold lot returns insufficient inventory.
