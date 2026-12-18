# Stage 9 - Settlement and ledger/NAV

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour **not re-probed**.

## Verdict

**Pass, with the BAL-06 caveat.** Each baling hire posts exactly one balanced `contractor_expense`/`cash` entry - immediately for an instant hire, at Night for a booked window - with no second charge at any work-order step. A live booking is carried as a NAV liability from hire time, so NAV is neutral across the eventual settlement. `scoreFarmRun` prices the same cash and the same obligation, and any real feed inventory remains in the inventory bucket. The one durability defect is outside the posting itself: a land sale can make the retained field-bound order/booking invalid and crash the Night invariant (BAL-01), and reused booking ids can suppress or duplicate settlement (BAL-06).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `hire_contractor`, `cancel_contractor_booking` | orders 72 / 72.5 | handlers | - | - | - | - | - | `src/farmbench/tools/registry/machinery/hire-contractor.ts` | source-verified |
| Reachable | baling hire | `M/A/E`, cash | - | - | - | - | - | - | same | source-verified |
| Executed | immediate | cash >= cost | lines 777-788, 1211-1223 | posting + order | - | ledger + completed order | - | debit `contractor_expense`, credit `cash` | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Executed | booked | - | lines 641-673 | scheduled item | `settleDueContractorBookings` | notice-keyed once | `CONTRACTOR_BOOKING_SETTLED` | debit `contractor_expense`, credit `cash` | `src/farmbench/engine/coop-system.ts` lines 1414-1454 | source-verified |
| Effective | - | - | - | cash and standing change; no feed | - | - | - | NAV falls by the cost | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| Observable | - | - | - | - | - | - | booking rows + alerts | - | `src/farmbench/engine/observe-views.ts` lines 5431-5505 | source-verified |
| Settled | - | - | - | - | - | booking liability in `outstandingObligationsCents` | - | NAV: -locked at hire, 0 at settlement | `src/farmbench/engine/scoring.ts#outstandingObligationsCents` | source-verified |
| Durable | - | - | - | - | - | ledger append-only, reputation persisted, `dueYearIndex` supports next-year settlement | - | survives tick/year | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |

## Trace

### 1. One balanced posting per hire

- `postLedgerEntry` validates entries, requires debits == credits, appends a monotonic `POST-` id and re-checks the ledger (`ledger.ts` lines 150-266).
- Immediate baling: `contractor_expense` debit / `cash` credit for `round(ratePerAcre * acres)` (`hire-contractor.ts` lines 1211-1223); `finance.cashCents` is then reset from the ledger (`1266-1270`).
- Booked baling: nothing posts at booking; at Night the item is charged once, keyed by `NOTICE-CONTRACTOR-BOOKING-<id>` (`coop-system.ts` lines 1148-1155), posting `contractor_expense`/`cash` (`1414-1426`) and resetting cash from the ledger (`1431-1434`).
- No second charge at the work-order step: the immediate order is already `complete`, has no machine binding and no `lastProgressHours`, so the machinery pass skips it (`machinery-system.ts` lines 1227-1254); the booked baling path creates no work order at all (`coop-system.ts` lines 994-1000).

### 2. NAV carries the booking, then transfers it to cash

`outstandingObligationsCents` adds every unsettled `contractor_booking.amountCents` to liabilities (`scoring.ts` lines 1565-1575), and `computeNav` subtracts obligations from assets (`assembleNav` lines 949-971; cash at line 839). Consequences:

- At booking: NAV falls by the locked cost (new liability, no cash movement).
- At settlement: cash falls by the cost and the liability disappears - net NAV change 0.
- At cancellation: the liability disappears and the 25% penalty reduces cash - net NAV change +75% of the locked cost relative to the booked state (which is why cancelling is cheaper than honouring a no-op service; see Stage 12 economics).

`scoreFarmRun` scores opening vs terminal through the same `computeNav`/`forcedLiquidationBreakdown` fold (`scoring.ts` lines 1291-1367), so the expense reaches profit through cash and the booking through obligations. Real forage inventory would be priced in the inventory bucket (`collectRawSums`), but the baling hire creates none.

### 3. Standing once

- Immediate: one `adjustReputation(..., +2)` per invocation (`hire-contractor.ts` lines 1261-1276).
- Booked: +2 at settlement, after the item is removed and the notice written (`coop-system.ts` lines 1427-1454). A second Night pass finds no item; the notice guard prevents replay. The committed regression `tests/unit/entity-readiness/contractors-custom-baling.test.ts` CB-02 (lines 167-183) pins 50 -> 52 once.

### 4. Durability across tick and year boundary

- Ledger postings are append-only and never reset by the clock.
- Reputation lives on `state.reputation.counterparties` and is carried by every state spread; no year-boundary pass clears it.
- A booking with `dueYearIndex` = next year stays in `scheduled` and settles on its absolute due day (`coop-system.ts` lines 1144-1151).

### 5. Durability failures

- **BAL-01:** `sell_land` removes fields (`leases.ts` lines 1262-1267) while `assertWorkOrders` requires every order's field to exist (`invariants.ts` lines 928-932) and `assertScheduledItems` requires every booking's field to exist (`invariants-extra.ts` lines 767-769). After a buyout of the starting lease (or another owned parcel) and any baling hire on that field, a legal `sell_land` leaves dangling references and the next Night close throws a `TypeError` (a harness fault, not a domain rejection).
- **BAL-06:** reused booking ids can duplicate the forfeiture notice id (unique-notice invariant, `invariants.ts` lines 1394-1397) or hit the settlement notice guard and never settle.

## Findings

- BAL-01 (Critical) - land sale leaves dangling field references (crash).
- BAL-06 (High) - booking-id reuse corrupts notices/settlement.

## Not re-probed

Ledger and NAV claims are read from source. No run was executed to observe a posting; the committed CB tests are treated as committed-artifact evidence for the intended arithmetic, not as proof of current runtime.
