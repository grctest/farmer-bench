# Stage 8 — Failure modes and recovery

## Verdict

Partial (source-verified). The main rejections are specific and return the original state; the gaps are two unregistered result codes that become `HARNESS_ERROR` (F-04), wrong/missing recovery hints on expired lots (F-05), a silently ignored `lot_id` at `sell_product` (F-06), and the absent idempotency key (F-07).

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Scenario | Public call | Code | State effect | Recoverable | Enabling-tool hint | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|
| Insufficient raw lot (missing) | `process_value_added_batch` | `UNKNOWN_ID` | none | buy/collect raw meat | none | `value-added-processing.ts:952-953`; handler `128-135` | source-verified | Pass |
| Zero raw lot | `process_value_added_batch` | `INVALID_QUANTITY` | none | collect again | none | `value-added-processing.ts:966` | source-verified | Pass |
| Wrong product for the line | `process_value_added_batch` | `UNKNOWN_PRODUCT` | none | use pork/lamb/graded-carcass/meat-chicken | none | `value-added-processing.ts:1010-1017` | source-verified | Pass |
| Six-line cap | `build_processing_line` (7th kind) | `RECORD_CAP_EXCEEDED` | none | decommission or reuse existing lines | none | `value-added-processing.ts:801-803` | source-verified | Pass |
| Repeat build | `build_processing_line kind=curing` | `ALREADY_INSTALLED` | none | use the owned line | none | `value-added-processing.ts:791-797` | source-verified | Pass |
| Caller price | `sell_direct` / `sell_product` / `process_value_added_batch` | `OK` + `ignoredArgs` (price keys) | sale/process proceeds at engine price | n/a | n/a | `markets.ts:1400-1405`; `market-channels.ts:980-1000`; `value-added-processing.ts:146-190` | source-verified | Pass |
| Stale/expired lot at sale | `sell_direct`, `sell_product`, secondary outlets | `EXPIRED_PRODUCT` | none (gate before settlement) | `dispose_expired_finished_good` | **wrong/missing** (F-05) | `value-added-processing.ts:667-720`; `market-channels.ts:915-935`; `markets.ts:1390-1402` | source-verified | **F-05 (Medium)** |
| Stale lot at process intake | `process_value_added_batch` on an expired graded lot | `EXPIRED_PRODUCT` + `enablingTool: dispose_expired_finished_good` | none | dispose | pass | handler `176-183` | source-verified | Pass |
| Blocked lien sale | `sell_direct`, `sell_product`, dispose, process | `SALE_REQUIRES_LIEN_RELEASE` | none | release lien (`pay_off_lien`) | via `lienSaleStatusForLot` | `market-channels.ts:846-854`; `markets.ts:225-232`; `value-added-processing.ts:988-991` | source-verified | Pass |
| Duplicate batch | repeat `process_value_added_batch` | none (no guard) | may consume more source and mint a second batch | n/a | n/a | `value-added-processing.ts:1040-1145` | source-verified | **F-07 (Medium)** |
| Active residue hold | `process_value_added_batch` | `RESIDUE_HOLD_ACTIVE` (**unregistered**) | none | `get_food_safety_status` | handler does not attach | `value-added-processing.ts:981-985`; `food-safety.ts:632-636`; `dispatcher.ts:1615-1635` | source-verified | **F-04 (Medium)** |
| Zero source book value | `process_value_added_batch` | `NO_PROVENANCE` (**unregistered**) | none | collect a valued lot | none | `value-added-processing.ts:1124` | source-verified | **F-04 (Medium)** |
| Withdrawal active | `process_value_added_batch` | `WITHDRAWAL_BLOCKED` | none | wait for withdrawal | none | `value-added-processing.ts:1026-1033` | source-verified | Pass |
| Quality-refused produce/flower lot | `process_value_added_batch` | `QUALITY_REFUSED` with `disposal: true` | **lot is disposed** (intended paid exit) | n/a | n/a | `tools/registry/value-added-processing.ts:34-90, 140-155` | source-verified | Note (documented paid disposal) |
| Empty call | `build_processing_line` / `process_value_added_batch` | `UNKNOWN_PRODUCT` / `UNKNOWN_ID` at the handler | none | supply args | none | `registry.ts:505-628` | source-verified | **F-09 (Low)** |

## Step-by-step recoveries

- **Expired finished good:** the failed sale is non-destructive; `dispose_expired_finished_good` posts the 2,500¢ disposal once and removes the lot and its batch, but the sale rejection's hint points at the wrong tool (F-05).
- **Lien-blocked finished lot:** release the lien via `pay_off_lien` (the shared lien authority is keyed by the resolved lot id) and retry; the process path refuses a pledged raw lot before consuming it.
- **Withdrawal:** the raw lot and the finished lot remain; waiting until the blocking tick (after `sourceWithdrawalUntilTick`) clears the sale gate.
- **Cap:** decommission an idle line with `decommission_processing_line`, then build the new one.

## Findings

- F-04 (Medium): unregistered result codes turn a clean refusal into `HARNESS_ERROR`.
- F-05 (Medium): expired-lot recovery hints are wrong or missing.
- F-06 (Medium): `sell_product` silently ignores `lot_id`.
- F-07 (Medium): no idempotency key.
- F-09 (Low): required-arg validation absent.

