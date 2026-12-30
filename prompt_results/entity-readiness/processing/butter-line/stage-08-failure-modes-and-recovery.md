# Stage 8 — Failure modes and recovery

## Question

Enumerate insufficient raw lot, the six-line cap, a caller-supplied price, a stale
lot, a blocked lien sale and a duplicate batch. Verify each rejection is specific,
non-destructive and recoverable without minting cash or lots.

## Evidence matrix

| Failure | Tool / source symbol | Code | State effect | Recovery / enabling tool |
|---|---|---|---|---|
| Missing/empty raw lot | `processValueAddedBatch` (`value-added-processing.ts:953`, `:959`) | `UNKNOWN_ID`, `INVALID_QUANTITY` | none (returns before mutation) | supply a real raw kg lot (`manage_livestock action=collect unit=kg`) |
| Raw lot unbooked | `:1123` | `NO_PROVENANCE` | none | use a lot with a persisted value |
| Wrong product | `:1008-1018` | `UNKNOWN_PRODUCT` | none | feed `milk` only |
| Six-line cap | `buildProcessingLine` (`:799`) | `RECORD_CAP_EXCEEDED` | none (before ledger) | decommission a line (`decommission_processing_line`) |
| Repeat build | `:795` | `ALREADY_INSTALLED` | none | decommission the existing line first |
| Cash shortfall | `:802`, `:1116` | `INSUFFICIENT_FUNDS` | none | raise cash (`borrow_operating_line`, sell assets) |
| Caller price | `process_value_added_batch` invoke (`:171-182`); `sell_direct` (`market-channels.ts:976-990`); `sell_product` (`markets.ts:1390-1402`) | none — ignored | none; caller keys echoed in `ignoredArgs` | sell price always comes from the engine |
| Caller quantity | handler reads only `lineId`/`lotId`/`packaged` (`:121-180`) | n/a | none | quantity derives from lot + capacity |
| Daily capacity full | `:1047-1056` | `CAPACITY_EXCEEDED` (`remainingKg: 0`) | none | wait for next day (`end_day`) |
| Batch cap (24 live) | `:1059` | `RECORD_CAP_EXCEEDED` | none | sell or dispose a finished lot to free a slot |
| Stale/expired lot at intake | `:961-968` (graded) | `EXPIRED_PRODUCT` | none | `dispose_expired_finished_good` |
| Stale/expired lot at sale | `finishedGoodSaleGate` (`:667`) → `sell_direct` (`:916`), `sell_product` (`markets.ts:255`), specialty (`markets-specialty.ts:1007`), community (`community.ts:432`), Night settlement (`market-system.ts:1793`) | `EXPIRED_PRODUCT` | none; `settlementCents: 0` | `dispose_expired_finished_good` (see M-02 for the wrong hints) |
| Blocked lien (process) | `:988-990` | `SALE_REQUIRES_LIEN_RELEASE` | none | `pay_off_lien` / `release_lien` |
| Blocked lien (sale) | `sell_direct` (`pledgedLotRefusal` → `lien.code`), `sell_product` (`markets.ts:244-250`), `disposeExpiredFinishedGood` (`:1419`) | `SALE_REQUIRES_LIEN_RELEASE` | none | `pay_off_lien` / `release_lien` |
| Active withdrawal / hold / quarantine / residue | `:971-1006` | `WITHDRAWAL_BLOCKED`, hold/quarantine code, `RESIDUE_HOLD_ACTIVE` | none | wait out the withdrawal / `get_food_safety_status` |
| Unsound grade | `:991-995` | `UNSOUND_LOT` | none | dispose |
| Duplicate batch (retry) | no idempotency key on `processValueAddedBatch` | **not rejected** | **second batch minted, labour+energy charged again, raw quantity drawn again** | none — see M-01 / CL-05 |

## Trace

- **Process failure path**: every refusal in `processValueAddedBatch` returns before
  `consumeInventoryQuantity` and before the ledger call; the tool wrapper returns the
  original state with the engine code (`{ lineId, lotId }`, plus `enablingTool` only
  for `EXPIRED_PRODUCT`).
- **Sale failure path**: `sell_direct` / `sell_product` return the block code and a
  zero settlement value; state is untouched. `sell_direct` resolves free-standing
  guards (buyer standing, contract review, channel type, grade, unit, capacity, lien)
  before the finished-good gate.
- **Build failure path**: `buildProcessingLine` returns before the ledger, so a failed
  build never posts cash or a structure.
- **Disposal**: `disposeExpiredFinishedGood` requires `batch.spoiled === true` and a
  lien-free lot; it writes `losses` debit / `inventory` credit and a 2,500¢ cash
  disposal credit, keyed once by `value-added-expired-disposal:<lotId>` so a retry
  returns `PRECONDITION_FAILED` and cannot double-charge.
- **Non-destructive check**: no rejection path observed writes cash, inventory,
  ledger, batch or structure state.

## Status

- **Outcome: mostly recoverable (source-verified)**.
- Evidence class: `source-verified` only; runtime unprobed.
- **Gap M-01 (CL-05)**: a retried `process_value_added_batch` is not idempotent; it
  mints a second batch and re-charges cost. This is the one required duplicate-batch
  case that is not refused.
- **Gap M-02**: the expiry recovery hint is wrong at three outlets (`sell_direct`,
  specialty/Night, `sell_product` omits it).
