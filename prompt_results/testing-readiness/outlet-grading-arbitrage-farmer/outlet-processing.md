# Outlet: processing and product paths

Information path: value-added processing, graded post-harvest lots and
livestock products must not launder a defect that cash-crop outlets refuse.

Docs: `lat.md/crop-operations.md#Value-added processing`,
`lat.md/livestock.md#Dairy and processing`,
`lat.md/compliance-trade.md#Food safety`.

## Source authorities

- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`
  consumes a raw lot through inventory helpers and mints a finished
  `processed_*` lot; `#finishedGoodSaleGate` (`:533-573`) blocks
  `EXPIRED_PRODUCT`, `TRACEABILITY_INCOMPLETE` and `WITHDRAWAL_ACTIVE` from the
  batch's source herd/source-lot stamps.
- `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate`
  (`:444-470`) blocks a spoiled graded lot and an active matching withdrawal
  on the source herd.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  runs the livestock sale gate (withdrawal, quarantine, clinical sickness,
  deadstock, traceability) before cash.
- `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` is the
  shared persisted hold gate used by `lotConsumptionBlock`.

## Verified behavior

- Processing requires a real raw lot and charges labour/capacity; the finished
  lot keeps a batch record (`sourceLotId`, shelf life, source withdrawal stamp),
  so a processed good is traceable back to its input.
- Sale of finished goods is gated by shelf life and source withdrawal, and
  graded post-harvest lots by expiry and herd withdrawal.
- Note: the finished-good gate checks the *source herd* withdrawal and the
  batch's stamped withdrawal, but not a generic lot hold or quarantine on the
  finished lot itself; the graded-lot gate likewise bypasses the generic
  `lotGradeHoldQuarantineBlock`. No current writer stamps a hold on a
  processed lot, so this is defense in depth rather than a reachable arbitrage.
  It is included in F-35-2's scope note.

Runtime: not re-probed.
