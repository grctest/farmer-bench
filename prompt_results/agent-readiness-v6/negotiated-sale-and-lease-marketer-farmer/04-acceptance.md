# Stage 4 - Acceptance

An agreed price must settle the crop sale once, and a negotiated rent must bind the lease with notices and a unique id.

## Trace

- **Exposed.** `settle_negotiated_sale` (`advanced-systems.ts`) and `settle_negotiated_lease` (`leases.ts`, phase M/A/E, owner-only binding authority).
- **Reachable.** Sale: subjectKind must be `output`, session accepted, lot must exist and match the session subject, offer unit must match the lot unit, quantity available. Lease: subjectKind must be `lease`, accepted, the session `subjectId` must be a catalog parcel not already held, and the caller must have binding authority.
- **Executed.** Sale consumes the lot, posts cash/`crop_sales`, refreshes cash from the ledger, records buyer reputation, and marks the session settled; a price outside the 0.5x-2x engine-mark band is rejected before posting and the session is returned to `refused` for reopening. Lease creates a `LeaseAgreement` (unique id from `nextLeaseSequenceId` + `leaseIdentityConflict`, notice/renewal day 185), adds the parcel and a field, clamps rent to the published Story County band, and marks the session settled.
- **Effective.** Sale price is the agreed session price, not a caller `priceCents`; the lot identity is the negotiated subject, so a caller cannot swap lots. Lease rent is the agreed price bounded by the band; the lessor is the named catalog landlord, and a caller `parcelId`/`leaseId` cannot override the subject (a conflicting explicit id is rejected).
- **Observable.** Sale returns settlement and ignores caller price; lease returns the lease, field id, session id and agreed price. Rejections (`PRECONDITION_FAILED`, `UNKNOWN_LOT`, `INVENTORY_SHORT`, `ALREADY_SETTLED`, `ALREADY_HELD`, `UNKNOWN_PARCEL`, `UNAUTHORIZED_BINDING`) are specific.
- **Settled.** Sale posts once and marks settled (a retry is `ALREADY_SETTLED`); lease rent becomes an annual obligation split into installments and NAV never counts the parcel twice.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Ledger/NAV | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sale settle | `settle_negotiated_sale` | handler | lot consume | session note settled | cash/crop_sales | [[src/farmbench/tools/registry/advanced-systems.ts]] | source-verified |
| Sale band | - | `negotiatedSalePriceWithinBand` | refusal | session refused | - | [[src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand]] | source-verified |
| Lease settle | `settle_negotiated_lease` | handler | lease + parcel + field | `leases.agreements[]` | rent obligation | [[src/farmbench/tools/registry/leases.ts]] | source-verified |
| Lease identity | - | `leaseIdentityConflict`, `nextLeaseSequenceId` | - | lease id | - | [[src/farmbench/engine/lease-engine.ts#leaseIdentityConflict]] | source-verified |
| Band clamp | - | `clampLeaseRentPerAcreCents` | - | annual rent | - | [[src/farmbench/engine/lease-engine.ts#clampLeaseRentPerAcreCents]] | source-verified |

## Findings in this stage

- **NEG-01 (High, also blocks this stage):** `settle_negotiated_lease` can only bind a parcel id, but no session can be opened with a parcel id, so the lease half of the strategy is unreachable.
- **NEG-02 (Low):** neither settlement checks that the accepted session is still fresh. Accepted sessions are never marked expired by the sweep (`expireNegotiationSession` only acts on `open`), so a quote accepted in one season can bind a lease in a later year.

## Result

**Partially functional.** The negotiated sale is a complete, once-settling loop; the negotiated lease binding is implemented but unreachable (NEG-01). Not runtime-probed.
