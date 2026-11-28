# Rent authority

**Docs:** `lat.md/land-water.md#Leases`, `lat.md/community-welfare.md#Counterparty reputation`. **Source:** `engine/lease-engine.ts#renegotiateLeaseRent:900`, `tools/registry/land-auctions.ts#request_rent_renegotiation:582`, `tools/registry/land-auctions.ts#decide_rent_renegotiation:688`. Evidence `S`,`R`.

## Intended behaviour

A caller-supplied rent must be rejected or bounded by the engine-priced fair rent; only an authorised decision may write the new rent.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Renegotiate from scratch | `renegotiateLeaseRent` clamps to `[0.9,1.1]×fair`; `BELOW_FLOOR` returns `accepted:false` and unchanged rent; `ABOVE_FAIR` returns `newAnnualRentCents = max` (runtime probe: request 999,999 → 110,000 with current 100,000) `R` | guarded |
| Unauthorised manager | `request_rent_renegotiation` / `decide_rent_renegotiation` return `UNAUTHORIZED_BINDING` when `hasLeaseBindingAuthority` fails (`land-auctions.ts:591-603,697-709`) `S` | guarded |
| Public reachability | Both tools are registered at `land-auctions.ts:582` and `:688`; request quotes the offer and records a pending deadline; no rent moves until the decision tool applies engine terms — **former ND-3 fixed** `S` | guarded |
| Deadline / re-decision | `rentRenegotiationDeadline` gives a 14-day absolute decision deadline; expired or decided requests are rejected by `decideRentRenegotiationForState` `S` | guarded |

## Verdict

**HELD.** Rent repricing is bounded, owner-authorised, two-phase and publicly reachable. No open finding on this path.
