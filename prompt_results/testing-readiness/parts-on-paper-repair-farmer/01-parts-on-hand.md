# Path 1 - Parts on hand

Claim under test: `openRepairJob` and `completeRepairJob` must refuse until
`onHandParts` covers the job
(`lat.md/machinery-labor.md#Shop, parts and preventive maintenance`).

## Source evidence (source-verified)

- `src/farmbench/engine/shop.ts#onHandParts` (237-244) reads the one shop line
  for a part. If `arrivesDay` is null it returns the quantity; otherwise it
  returns the whole line quantity only once `arrivesYearIndex * 365 + arrivesDay`
  is not in the future, and zero before that.
- `orderParts` (179-234) validates the part and cash, then merges into the
  existing line: `quantity: line.quantity + n`, but
  `arrivesDay: line.arrivesDay ?? arrival.day` and the same for the year. A line
  that already arrived keeps its **old** arrival stamp when more units are
  ordered.
- `openRepairJob` (308-423) refuses `INSUFFICIENT_INVENTORY` when
  `onHandParts < 1` (331), then decrements the line by one, charges the quote,
  and marks the machine `outOfService` with a `readyTick`. It computes
  `partsInStock = onHandParts(...) > 0` only after that refusal, so
  `partsStatus: 'ordered'` is unreachable.
- `completeRepairJob` (426-466) refuses unknown/completed/not-ready jobs, then
  applies `repairMachine`. It does not re-check parts because the part is
  consumed at open.

## Runtime probe (runtime-probed, seed 1)

1. `manage_shop {action:'order', partId:'oil_filter', quantity:1}` - OK.
2. `manage_shop {action:'open', machineId:'row_crop_tractor_150', partId:'oil_filter'}` -
   `INSUFFICIENT_INVENTORY` (arrives day 3).
3. `advance_one_day` twice (day 3), then open - OK (`JOB-0-3-0`), line left at
   quantity 1 with `arrivesDay: 3` (past).
4. `manage_shop {action:'order', partId:'oil_filter', quantity:3}` - OK; status
   shows `{quantity:3, arrivesDay:3}` (still the old stamp).
5. `manage_shop {action:'open', machineId:'combine_class7', partId:'oil_filter'}` -
   **OK** (`JOB-0-3-1`) although the three parts had just been ordered.

## Observed state changes

Open: line quantity -1, a job record, machine `outOfService`/`readyTick`/
`workshopJobId`, and a `repairs`/`cash` posting. Complete: job `complete: true`,
condition raised, machine returned to service.

## Rejection codes

`INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`, `CAPACITY_EXCEEDED`,
`RECORD_CAP_EXCEEDED`, `UNKNOWN_ID`, `NOT_FOUND`, `ALREADY_CONTAINED`,
`NOT_READY`.

## Score effect

Repair cost is cash; condition raises asset value (see path 2).

## Verdict

FAIL on the in-transit accounting (F1). The first-order gate is correct, but
re-orders on an arrived line bypass it.
