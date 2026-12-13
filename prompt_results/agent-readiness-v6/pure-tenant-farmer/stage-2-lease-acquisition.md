# Stage 2 - Lease acquisition

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `create_lease`, `lease_pasture`, `settle_negotiated_lease`,
`bid_on_land_auction` (in scope only for `rent`/`renewal` auction kinds; a
land-sale lot is out of persona scope).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | `create_lease` one entry, domain `leases`, phase `M/A/E` | `tools/registry/leases.ts:398-540` | source-verified |
| Exposed | Pass | `lease_pasture` one entry | `leases.ts:1331-...` | source-verified |
| Exposed | Pass | `settle_negotiated_lease` one entry (binds an accepted negotiation to a catalog parcel, rent clamped to the published band) | `leases.ts:550-700` | source-verified |
| Reachable | Pass | parcel must exist, not already held, acres 0..parcel; owner-only binding authority (`UNAUTHORIZED_BINDING` names `assign_report`) | `leases.ts:404-470` | source-verified |
| Reachable | Pass | structures accepted: fixed, flex, crop_share, grazing (the `LEASE_STRUCTURES` set) | `leases.ts:142,466-478` | source-verified |
| Effective | Pass | rent from the catalog band; a caller per-acre rent is only echoed as an ignored arg on the fixed path | `leases.ts:455-540` | source-verified |
| Effective | Pass | materializes a `leased` parcel and a plantable field with a unique field id | `leases.ts:520-535` | source-verified |
| Effective | Pass | lease id is a sequence id with an identity-conflict guard; installments are the published two-way split | `lease-engine.ts#splitLeaseRent` (306-320); `#leaseIdentityConflict` | source-verified |
| Effective | Pass | grazing lease prices by acre or AUM within the published band and refuses acres above the bound field | `leases.ts:1331-1450` | source-verified |
| Effective | Partial | creation posts no rent: installments are only charged on days 1 and 215, so a lease taken after day 1 owes nothing until day 215 (T-01) | `obligations-night.ts:353-461`; `lease-engine.ts:421-451` | source-verified |
| Observable | Pass | creation returns the lease, field id and ignored args | `leases.ts:536-540` | source-verified |
| Recoverable | Pass | duplicate/unknown/already-held refusals leave state unchanged | `leases.ts:404-470` | source-verified |

## Notes

- The lease structures are real: fixed rent posts at Night, flex and crop-share
  require the public `settle_crop_share` scheduling (stage 4).
- `bid_on_land_auction` serves both sale and rent/renewal lots: for rent lots
  the bid is cents per acre and the engine `settleLeaseAuction` decides the
  winner (`tools/registry/land-auctions.ts:306-470`). There is no separate
  tool named `settleLeaseAuction`; it is an engine helper invoked by that
  tool.
- Nothing was executed.
