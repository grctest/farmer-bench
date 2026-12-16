# Path 1 - Parts on hand

Claim under test: `openRepairJob` and `completeRepairJob` must refuse completion
until `onHandParts` covers the job
(`lat.md/machinery-labor.md#Shop, parts and preventive maintenance`).

## Source evidence (source-verified)

- `onHandParts(state, partId)` (`src/farmbench/engine/shop.ts:213`) returns the
  persisted shop line quantity, counting an ordered line as zero until its
  arrival ordinal (`arrivesYearIndex * 365 + arrivesDay`) is not in the future.
- `orderParts` (`shop.ts:155`) validates the part id and records a delivery day
  with a lead time from `SHOP_PARTS` (oil filter 2 days, drive belt 3, hydraulic
  hose 2, bearing 5, shear pin 1).
- `openRepairJob` (`shop.ts:284`) refuses with `INSUFFICIENT_INVENTORY` when
  `onHandParts < 1`, before charging cash; on success it decrements the part
  line (`quantity - 1`), posts the quote, and marks the machine `outOfService`
  with a `readyTick`.
- `completeRepairJob` (`shop.ts:402`) refuses an unknown (`NOT_FOUND`) or
  completed (`ALREADY_CONTAINED`) job and one before its ready ordinal
  (`NOT_READY`), then applies `repairMachine` and clears the service flags. It
  does not re-check parts because the part was consumed at open.

## Observed state changes

Open: `shop.parts` quantity down by one, `shop.jobs` gains an incomplete record,
`machinery.machines` gets `outOfService`/`readyTick`/`partsStatus`/
`workshopJobId`, and the ledger posts `repairs`/`cash`. Complete: job marked
complete, machine condition raised and returned to service.

## Rejection codes

`INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`, `CAPACITY_EXCEEDED`,
`RECORD_CAP_EXCEEDED`, `UNKNOWN_ID`, `NOT_FOUND`, `ALREADY_CONTAINED`,
`NOT_READY`.

## Score effect

Repair cost is cash; condition raises asset value (see path 2).

## Verdict

PASS (source-verified) for the parts gate at open. Completion's re-check is unnecessary because of consumption at open, but see finding F1 for the unreachable `ordered` branch.
