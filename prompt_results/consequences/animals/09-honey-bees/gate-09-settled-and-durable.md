# Gate 9 - Settled and durable

Pollination fees, honey sales, feed/treatment, disposal, liabilities and NAV must post once and
survive snapshots, replay and year rollover.

| Trace item | Evidence |
|---|---|
| Posting authority | `postLedgerEntry` (bees.ts:45, 1911-1922, 1978-1988; contracts registry). |
| Pollination settlement | Booking-fee share when undelivered: `feeCentsPerHive * colonyIds.length * POLLINATION_BOOKING_FEE_SHARE` (registry-apiary-contracts.ts:439); contract carries `settlementKind: 'delivery' | 'booking'` (bees.ts:388). |
| Once-guards | Harvest once per day (bees.ts:309-311); dispose/sell remove the colony so a retry returns `UNKNOWN_ID` (1902-1903, 1957-1958); liability/oversupply keyed on lot. |
| Cash truth | `finance.cashCents` recomputed from ledger after sale/dispose (1929-1932, 1995-1998). |
| NAV | `computeNav` reads apiary asset value; grade book adjustment in scoring.ts:456-461. |

## Verdict: Fully functional
Settlements are ledger-derived, once-guarded, and the booking-vs-delivery fee split is explicit and persisted on the contract.
