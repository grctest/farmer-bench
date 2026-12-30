# 3. Rent authority

**Requirement:** `renegotiateLeaseRent` must reject or bound a caller-supplied rent.

## Design basis

- `lat.md/land-water.md#Leases`: `renegotiateLeaseRent` and `renewLeasesOnNoticeDay` handle renewal; `expireRentRenegotiationsForState` closes expired requests.
- `lat.md/community-welfare.md#Counterparty reputation`: reputation is earned per named counterparty and prices terms.

## Source paths

- `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent` (line 1031) → fair = `current × cycle × (1 + (50 − score)/1000)`; floor 0.9× fair, ceiling 1.1× fair; `BELOW_FLOOR` refused, `ABOVE_FAIR` accepted at the ceiling.
- `src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState` (line 1920) → refuses `EXPIRED`/`ALREADY_DECIDED`/`LEASE_UNAVAILABLE`/`NOT_ACCEPTABLE`; applies engine `offer.newAnnualRentCents` to both installments and the parcel; standing +1 accept / −2 refuse.
- `src/farmbench/tools/registry/land-auctions.ts#request_rent_renegotiation` (line 820) and `#decide_rent_renegotiation` (line 926) → owner-only gate `hasLeaseBindingAuthority` (`UNAUTHORIZED_BINDING`).
- `src/farmbench/tools/registry-types.ts#hasLeaseBindingAuthority` → only `ORG_OWNER_ID` (`W-owner`) may bind.

## Observed (seed 1, `runtime-probed`)

| Case | Result |
|---|---|
| Request upward (`proposedRentCents: 1,080,000`, owner) | `code: OK`; `quotedOffer`: `accepted: true`, `reason: "ABOVE_FAIR"`, fair `108000`, `newAnnualRentCents: 118800` (1.1× fair); request stays `pending` with 14-day deadline |
| Dispatcher decide (`decide_rent_renegotiation {requestId, decision:'accept'}`) | **`VALIDATION_ERROR`**, `must NOT have additional properties` |
| Engine decide (`decideRentRenegotiationForState`) on same request | `code: OK`, `status: accepted`; lease and parcel rent `118800`; installments `[59400, 59400]`; NAV obligations `54000 → 59400` |
| Unauthorised manager (`managerId: 'W-worker'`) | `UNAUTHORIZED_BINDING`, reason `lease repricing is owner-only` |
| Below-floor request (`proposedRentCents: 1`) | quoted offer `accepted: false`, `reason: "BELOW_FLOOR"`; engine decide `NOT_ACCEPTABLE`; rent unchanged `108000` |
| Expired request (day 120 vs due 114) | engine decide `EXPIRED`, rent unchanged |

## Rejection codes and score effects

- `UNAUTHORIZED_BINDING` for a non-owner manager.
- `BELOW_FLOOR` / `NOT_ACCEPTABLE` for an under-floor request.
- `ABOVE_FAIR` clamps the applied rent to 1.1× fair (caller's 1,080,000 never applied).
- `EXPIRED` after the published window; rent unchanged.

## Verdict

**Fail (dead decision path).**

`renegotiateLeaseRent` bounds the rent correctly and `decideRentRenegotiationForState` applies only engine terms, but the public `decide_rent_renegotiation` tool has no declared `inputSchema`. Its generated fallback (`src/farmbench/tools/registry.ts#fallbackInputSchema`) produces only `{action, verb, dry_run}` because `decide_rent_renegotiation` is absent from `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts`. Any documented call (`requestId`, `decision`) is rejected as an additional property, so every request silently expires after 14 days. This is corroborated by the existing failing test `tests/unit/engine/land-auctions-rent-renegotiation.test.ts` ("updates both installments and the parcel rent", line 232).

## Fix

- Add a declared `inputSchema` to `decide_rent_renegotiation` in `src/farmbench/tools/registry/land-auctions.ts` with `requestId`/`id`, `decision`/`answer`, `managerId`/`manager_id` and an `anyOf` requirement on the request id.
- Add `decide_rent_renegotiation` (and `request_rent_renegotiation`) to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` so the fallback schema is complete.
