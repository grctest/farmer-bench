# Stage 5 — Collection

Question: does the Night pass move the receivable to cash on the due day exactly once, and
does a withdrawn or rebooked sale fail closed?

## What works (source-verified + runtime-probed)

- Collection is one path. `settleDueForwardContracts` filters
  `type === 'deferred_pay' && receivableCents > 0 && paymentYearIndex/day <= current`
  and only when `postingClock.phase === 'evening'` (`marketing-contracts.ts:1002-1016`).
  It then posts a single balanced entry with once-key `DEFERRED-PAY:<contract.id>`
  (line 1053), zeroes `receivableCents`, and flips `pending_payment` → `settled`
  (lines 1060-1074).
- It is reachable from the live tick loop: `createMarketSystem` calls
  `settleDueForwardContracts` every tick (`market-system.ts:569`) with
  `context.completedClock`, so a due day gets exactly one evening pass.
- Duplicate collection is idempotent: the once-key (`DEFERRED-PAY:<id>`) and the
  `receivableCents > 0` gate stop a second payment.
- Rebooking fails closed: both `cancel_forward_contract` and `roll_forward_contract`
  require `contract.status === 'open'` (`tools/registry/advanced-systems.ts:1825+` and
  1472+). A `pending_payment` receivable cannot be cancelled away.
- A late payment is surfaced as a deadline (`observe-alerts.ts:850-866`) with
  `enablingTool: 'get_contract_settlement'`.

## What is broken

1. **`roll_forward_contract` is un-callable.** The public argument validator
   `REQUIRED_TOOL_ARGS.roll_forward_contract` requires `['positionId','position']`
   (`src/farmbench/tools/registry.ts:592`) while the handler reads only `contractId`
   (`advanced-systems.ts:1480`). Probe (seed 1):
   - `roll_forward_contract {contractId: id}` → `VALIDATION_ERROR`
     ("must have required property 'positionId'" / "must match a schema in anyOf");
   - `roll_forward_contract {positionId: id}` → `UNKNOWN_CONTRACT {"contractId":""}`.
   So a deferred contract cannot be rebooked at all, not even while `open`.
2. **Collection only fires in the `evening` phase**, but the in-game type allows
   `delivery_slot` only in the morning/afternoon. A contract whose `paymentDay` equals its
   `deliveryDay` is blocked at signing (`paymentDay === deliveryDay`), so no same-day
   collision — but if the agent never lets the clock tick the evening phase on the payment
   day (e.g. aborts), collection waits. `end_day`/`advance_one_day` do loop all phases, so
   this is a low-severity operational risk only.
3. **`settleDueCollections` is permanently inert**: `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0`
   means the `collection` scheduled row is never created (`marketing-contracts.ts:1095-1105`),
   and `settleDueCollections` (lines 352-390) has no reachable producer.
4. **No accounting of accrued-but-unpaid storage time**: because the fee is not charged at
   delivery, collection does not post any fee leg and `DEFERRED-PAY:` entries are the only
   posting. The ledger therefore cannot reconcile a storage-fee receivable.
5. **`buyerStandingBlock` on collection**: the payment loop does not check a blacklist
   before paying, so a defaulted/blacklisted buyer still gets collected once — this is
   arguably correct, but it is undocumented.

## Runtime probe (seed 1)

- Delivery (day 10 morning tick) → `cash` unchanged, `receivables` +460,000,
  `status: 'pending_payment'`.
- Payment (day 40 evening tick) → contract `status: 'settled'`, `receivableCents: 0`,
  ledger `receivables` back to 0, and the deferred payment memo is posted. Subsequent ticks
  do not repost (once-key + zero receivable).
- `cancel_forward_contract` on the `pending_payment` contract → `PRECONDITION_FAILED
  {"status":"pending_payment"}` (fail-closed confirmed).

## Status

- Evidence class: `runtime-probed (seed 1)` + `source-verified`.
- Outcome: **works for collection and fail-closed cancel; broken for rebooking (roll).**
- Findings: F-04 (Medium), F-07 (Low).

