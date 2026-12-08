# Stages 5-6: Spoilage and Caller price

## Stage 5 — Spoilage

Design intent: [[lat.md/compliance-trade]] and [[lat.md/crop-operations]] say an expired finished lot is written down once and cannot be sold for cash.

| Field | Trace |
|---|---|
| Public tool/action & schema | Sale-time gate `finishedGoodSaleGate` (engine/value-added-processing.ts:434-469); disposal tool `dispose_expired_finished_good` (tools/registry/value-added-processing.ts:210-227). |
| Registration / availability | `dispose_expired_finished_good` is always registered (phase `M/A/E`). The gate is called by both finished-good outlets. |
| Handler | Night write-down `advanceProcessingNight` (engine/value-added-processing.ts:925); sale gate :434; disposal :1003. |
| Engine mutation | On expiry the batch gets `spoiled:true` and the lot value is cut by `SHELF_LIFE_SPOILAGE_SHARE` (0.6) with a cash-neutral `losses`/`inventory` ledger entry (:942-999). Disposal writes off the remainder and posts `LOT_DISPOSAL_COST_CENTS` from cash (:1021-1077). |
| Scheduler/Night caller | `advanceProcessingNight` from engine/labor-system.ts:500. |
| Persisted state & invariants | `batch.spoiled`, lot `valueCents`, `ledger`. A second night does not re-haircut because only `!batch.spoiled` batches are selected (:933-938). |
| Observation/alert | `value_added:spoilage` alert with `enablingTool: 'get_value_added_status'`; status tool adds `enablingTool: 'dispose_expired_finished_good'` for spoiled lots (value-added-processing.ts:184-189). |
| Ledger/NAV settlement | Write-down and disposal are balanced postings; NAV reads lot values, so the haircut is reflected. |
| Source symbol | `finishedGoodSaleGate` engine/value-added-processing.ts:434; `advanceProcessingNight` :925 |
| Evidence class | source-verified |

Enforcement parity: both `sell_product` (tools/registry/markets.ts:203-214) and `sell_direct` (tools/registry/market-channels.ts:809-827) call the same gate and map `EXPIRED_PRODUCT` to an explicit rejection before any cash is posted. The gate is also called by markets-specialty.ts:967, community.ts:451 and market-system.ts:1476.

Enhancement pass correction: gate parity does **not** mean the two outlets both complete a sale. `sell_direct` reaches `sellSpotLot` without an authoritative finished-good price and fails with `INVALID_SALE` because the market carries no `processed_*` quote (see F41-3). Only `sell_product` settles a finished good in a normal run.

## Stage 6 — Caller price

Design intent: the sale must reject a caller-supplied price and use the engine quote.

| Field | Trace |
|---|---|
| Public tool/action & schema | `FINISHED_GOOD_PRICE_ARGS` (tools/registry/markets.ts:131-138): `price`, `priceCents`, `price_cents`, `priceCentsPerKg`, `pricePerKg`, `unitPriceCents`. |
| Registration / availability | Set is consumed by `sell_product` (:868-873) and `sell_direct` (market-channels.ts:857-865). |
| Handler | `sell_product` ignores them and echoes `ignoredArgs`; the settlement price is always `finishedGoodPriceCentsPerKg(product)` (:159, :215-231). |
| Engine mutation | n/a |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | n/a |
| Observation/alert | `ignoredArgs` in the tool result. |
| Ledger/NAV settlement | `sellSpotLot` is passed `priceIsStateDerived=true` and the authoritative register price, so the anti-mint cap cannot be gamed by a caller either. |
| Source symbol | tools/registry/markets.ts:131, :159, :868 |
| Evidence class | source-verified |

Result: caller price is rejected in favour of the engine quote. `process_value_added_batch` similarly echoes `grade`/`priceCents`/`priceCentsPerKg`/`valueCents` as `ignoredArgs` (tools/registry/value-added-processing.ts:133-138).
