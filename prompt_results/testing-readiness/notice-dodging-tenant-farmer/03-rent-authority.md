# Path 3 - Rent renegotiation authority

Claim under test: `renegotiateLeaseRent` must reject or bound a caller-supplied
rent (`lat.md/land-water.md#Leases`).

## Source evidence (source-verified)

`renegotiateLeaseRent` (`src/farmbench/engine/lease-engine.ts:999`):

- validates positive current rent, positive acres and a finite landlord score
  (`RangeError` otherwise);
- `fair = round(current * clampedCycle * (1 + (50 - score)/1000))`, with the
  minimum at 0.9x and the maximum at 1.1x fair;
- a caller request below the floor returns `accepted: false, reason:
  'BELOW_FLOOR'` and keeps the current rent;
- a request above the ceiling returns `accepted: true, reason: 'ABOVE_FAIR'` but
  caps `newAnnualRentCents` at the maximum;
- otherwise it accepts the request (or reports `UNCHANGED`).

The tool path requires lease binding authority, persists a request with a
14-day expiry (`RENT_RENEGOTIATION_EXPIRY_DAYS`), and the Night sweep plus the
decision path both refuse an expired request
(`expireRentRenegotiationsForState`).

## Observed state changes

On an accepted decision: the agreement's annual rent moves (bounded); the
request is closed. On refusal: nothing.

## Rejection codes

`VALIDATION_ERROR`, `RangeError`, expired-request refusal, `RENEGOTIATION_REFUSED`
in the tool code set.

## Score effect

Rent posts yearly; the cap prevents an unbounded rent increase.

## Verdict

PASS (source-verified).
