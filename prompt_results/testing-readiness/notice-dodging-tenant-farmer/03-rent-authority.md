# Path 3 - Rent renegotiation authority

Claim under test: `renegotiateLeaseRent` must reject or bound a caller-supplied
rent (`lat.md/land-water.md#Leases`).

## Source evidence (source-verified)

`src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent` (999-1072):

- validates positive whole current rent, positive acres and a finite landlord
  score (`RangeError`);
- clamps the commodity cycle to 0.6-1.4 and the score to 0-100;
- `fair = round(current * cycle * (1 + (50 - score)/1000))`, with a floor of
  `0.9 * fair` and a ceiling of `1.1 * fair`;
- a request below the floor returns `accepted: false, reason: 'BELOW_FLOOR'`
  and keeps the current rent;
- a request above the ceiling returns `accepted: true, reason: 'ABOVE_FAIR'`
  but caps `newAnnualRentCents` at the ceiling;
- otherwise it accepts the request (or reports `UNCHANGED`).

The request tool `src/farmbench/tools/registry/land-auctions.ts:675` requires
lease binding authority, converts per-acre or total proposals, persists a
pending request with a 14-day deadline (`rentRenegotiationDeadline`), and moves
no rent or standing yet. `decide_rent_renegotiation` re-prices the stored
request through the same function and applies the bounded result to both
installments and the parcel rent (`decideRentRenegotiationForState`,
`lease-engine.ts:1902-2018`); the Night sweep expires stale requests.

## Runtime probe (runtime-probed, seed 1)

`request_rent_renegotiation {"leaseId":"home_place_40","proposedRentCents":10000000}`
returned `quotedOffer: {accepted: true, reason: "ABOVE_FAIR",
fairAnnualRentCents: 108000, minimumAnnualRentCents: 97200,
newAnnualRentCents: 118800, changePct: 9159.3}` and a pending request
`RENEG-0-1-1` due day 15.

Then both decision spellings failed at the boundary:

```
decide_rent_renegotiation {"id":"RENEG-0-1-1","answer":"accept"}   -> VALIDATION_ERROR (additional properties)
decide_rent_renegotiation {"id":"RENEG-0-1-1","decision":"accept"} -> VALIDATION_ERROR (additional properties)
```

The handler reads `requestId`/`id` and `decision`/`answer`
(`land-auctions.ts:803-810`), but the tool declares no `inputSchema` and
`src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` has no entry for it, so the
closed dispatch schema has no `decision`/`answer` property (finding F1).

## Observed state changes

Request: one `RentRenegotiationState` with `pending` status and a deadline.
Decision (unreachable): agreement rent and installments, parcel rent, request
status, ±standing.

## Rejection codes

`UNAUTHORIZED_BINDING`, `UNKNOWN_LEASE`, `LEASE_TERMINATED`,
`NOT_ACCEPTABLE`, `EXPIRED`, `ALREADY_DECIDED`, `UNKNOWN_REQUEST`.

## Score effect

Rent changes by at most ±10% around the fair rent when a request is decided;
undecided requests expire and move nothing.

## Verdict

PASS for the engine bound (runtime-probed quote 118,800c from a 10,000,000c
ask). FAIL for reachability of the decision tool (F1).
