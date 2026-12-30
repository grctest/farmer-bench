# Stage 8 — Failure modes and recovery

Gate result: **Partial** — each named refusal is specific and non-destructive in the
engine/handler, but the six-line cap recovery, duplicate batch and lot-selection gaps leave
recovery paths rough.

## Required failure matrix

| # | Failure | Code (exact symbol) | State mutation on refusal | Recovery | Class |
|---|---|---|---|---|---|
| 1 | Insufficient / missing raw lot | `UNKNOWN_ID` (line or lot not found), `INVALID_QUANTITY` (quantity ≤ 0 or unconvertible unit, e.g. a `bu` grain lot), `UNKNOWN_PRODUCT` (input alias mismatch), `INSUFFICIENT_FUNDS`, `NO_PROVENANCE` | none (all checks precede `consumeInventoryQuantity`) | pick a kg/cwt/lb lot with a booked value; call `get_inventory`; build cash | source-verified |
| 2 | Six-line cap | `RECORD_CAP_EXCEEDED` from `buildProcessingLine` when `lines.length >= 6` (also `MAX_PROCESSING_BATCHES = 24` for active batches) | none — check precedes ledger | `decommission_processing_line` one line (or sell its lots first), then rebuild | source-verified |
| 3 | Caller-supplied price | never read; `priceCents`/`priceCentsPerKg`/`valueCents`/`grade` returned in `ignoredArgs` | n/a (request is accepted, price discarded) | use the engine price and `sell_direct`/`sell_product` | source-verified |
| 4 | Stale / expired lot | `EXPIRED_PRODUCT` (gate on sale; `gradedLotSettlementBlock` at processing intake), `PRECONDITION_FAILED` from `dispose_expired_finished_good` until the Night stamps `spoiled` | none | wait for the Night, then `dispose_expired_finished_good` | source-verified |
| 5 | Blocked lien sale | `SALE_REQUIRES_LIEN_RELEASE` at processing intake, disposal, `sell_direct` and `sell_product` (resolved lot id, not product id) | none | repay/release the lien via the lender tools named by the refusal | source-verified |
| 6 | Duplicate batch | no tool-level idempotency: a second `process_value_added_batch` in a later round consumes the remaining lot and mints another batch (`OK`) | a new batch/lot **is** minted | use a stable `callId`, or process the exact lot once; **FRZ-03** | source-verified |
| 7 | Duplicate build of same kind | `ALREADY_INSTALLED` | none | one line per kind; the existing line is already usable | source-verified |
| 8 | Daily capacity full | `CAPACITY_EXCEEDED` with `capacityKgPerDay` and `remainingKg` | none | wait for next day (`end_day`) | source-verified |
| 9 | Duplicate/impossible batch ident | `assertValueAddedState` rejects duplicate ids and sequence regressions at tick time | state already produced | avoid hand-built state; normal tools are monotonic | source-verified |

## Specific recovery notes

- **Line cap + decommission path**: `decommission_processing_line` refuses with
  `PRECONDITION_FAILED` while live batches reference the line and names `sell_direct`; after
  the lots are sold, decommission removes the line (structure row retained for `sell_structure`).
  The rebuild is then exposed to **FRZ-01** (lost `lineHighWater` → duplicate structure id).
- **Processing a graded, expired post-harvest lot**: refused `EXPIRED_PRODUCT` at intake before
  any mutation (it cannot be laundered into a fresh frozen lot).
- **Residue/withhold/quarantine**: `RESIDUE_HOLD_ACTIVE`, `WITHDRAWAL_BLOCKED`,
  `lotGradeHoldQuarantineBlock(...).code`, `UNSOUND_LOT`, all before mutation.
- **Duplicate batch**: the dispatcher's idempotency key is
  `native:<roundsUsed>:<contentHash>` when `callId` is absent
  (`src/farmbench/runner/dispatcher.ts:939-957`), so identical repeats in a later round are
  not deduplicated. A partial-capacity lot (`300 kg` of `400 kg`) is the common case.

## Rejection quality assessment

- Codes are specific (e.g. `CAPACITY_EXCEEDED`, `ALREADY_INSTALLED`, `UNKNOWN_PRODUCT`,
  `SALE_REQUIRES_LIEN_RELEASE`, `EXPIRED_PRODUCT`) and map to registered tool codes.
- Refusals on the build/process path happen before mutation (non-destructive).
- Two recovery hints are wrong: `EXPIRED_PRODUCT` at `sell_direct` names
  `get_food_safety_status` (FRZ-08) and the zero-day alert names `sell_direct` (FRZ-07).
