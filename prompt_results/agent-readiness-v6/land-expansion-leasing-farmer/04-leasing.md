# Stage 4 - Leasing

Fixed, flex, crop-share and grazing terms must price from the engine, and notices, renewals, Night rent and missed-notice recovery must settle once.

## Trace

- **Exposed.** `create_lease`, `lease_pasture`, `get_lease_status`, `settle_crop_share`, `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation` (+ `negotiate_lease`, `decide_rent_renegotiation`, `renew_leases_on_notice_day` on the Night side).
- **Reachable.** A parcel or pasture field must be free; `leaseIdentityConflict` rejects a duplicate lease id or a second active lease on the same parcel/field; `nextLeaseSequenceId` derives default ids from the highest persisted suffix.
- **Executed.** `createLeaseAgreement` sets notice/renewal day 185 and splits rent into installments. `flexLeaseRentWithTriggerCents` scales flex rent, `cropShareFiftyFiftyCents` splits the share, `grazingLeaseCents` prices AUM grazing. `leaseRentDueToday` drives Night rent; `settleDueCropShare` releases reserved bushels and settles the landlord share; `leaseRenews` decides renewal from notice timing and `missedNoticeRecurrenceDay` rolls a missed notice forward with an uplift.
- **Effective.** Rent and share consume persisted lease and market state, not caller labels. Termination notices are term-scoped and consumed.
- **Observable.** `get_lease_status` publishes every pending crop-share/flex settlement with its quote, plus notice deadlines; termination and renewal are reported.
- **Settled.** Installments post on Night from the same ledger; a shortfall posts an uncovered obligation per installment without suppressing the other.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Create | `create_lease` | leases handler | lease + parcel + field | - | `leases.agreements` | [[src/farmbench/engine/lease-engine.ts#createLeaseAgreement]] | source-verified |
| Flex | - | `flexLeaseRentWithTriggerCents` | - | - | rent | [[src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents]] | source-verified |
| Crop share | `settle_crop_share` | `settleDueCropShare` | reservation release | Night | inventory, lease | [[src/farmbench/engine/lease-engine.ts#settleDueCropShare]] | source-verified |
| Grazing | `lease_pasture` | `grazingLeaseCents` | lease | - | `leases.agreements` | [[src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents]] | source-verified |
| Notice | `give_lease_notice` | handler | notice | renewal Night | notices | [[src/farmbench/engine/leases.ts#leaseNoticeRequiredDay]] | source-verified |
| Missed notice | - | `missedNoticeRecurrenceDay` | roll forward | Night | lease | [[src/farmbench/engine/leases.ts#missedNoticeRecurrenceDay]] | source-verified |
| Rent | Night | `leaseRentNight` | cash/obligations | finance Night | ledger | [[src/farmbench/engine/finance/obligations-night.ts#leaseRentNight]] | source-verified |

## Findings in this stage

- **LAND-01 (Low):** rent renegotiation is registered twice - `negotiate_lease` (community domain, landlord-standing discount) and `request_rent_renegotiation` (leases domain, commodity-cycle pricing plus a caller `proposedRentCents`) - and both append to the same `landAuctions.renegotiations` queue with different id namespaces.
- **LAND-02 (Medium):** the same agent both requests and decides a rent renegotiation. `decide_rent_renegotiation` is owner-invokable, and acceptance applies `renegotiateLeaseRent`'s `newAnnualRentCents`, which is the caller-proposed rent bounded only to 0.9x-1.1x fair. Proposing the floor and accepting it always yields the maximum 10% rent cut plus +1 landlord standing.

## Result

**Partially functional.** Structures, notices and Night rent are real; the renegotiation entry points are duplicated and self-approved.

## Evidence note

`renegotiateLeaseRent` clamps rather than trusts: a request below the floor returns `BELOW_FLOOR` and above the ceiling settles at the ceiling (`src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent`). The residual issue is who decides and the caller-shaped accepted value, not an unbounded mint.
