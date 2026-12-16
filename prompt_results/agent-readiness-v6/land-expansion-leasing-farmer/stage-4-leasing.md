# Stage 4 - Leasing

Goal: fixed/flex/crop-share/grazing terms, rent due dates, notices, renewals, renegotiation, Night rent, missed-notice recovery - with no caller-shaped rent.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `create_lease`, `lease_pasture`, `get_lease_status`, `settle_crop_share`, `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`, `decide_rent_renegotiation` (plus `negotiate_lease` in the community group) | source-verified (two registrations) |
| Reachable | pass | needs a parcel/pasture field and cash; identity gate rejects duplicates | committed-artifact |
| Executed | pass | `createLeaseAgreement` builds terms; `leaseRentDueToday` and `cropShareSettlement` settle; `expireRentRenegotiationsForState` closes expired requests | committed-artifact |
| Effective | **partial** | `renegotiateLeaseRent` accepts `requestedAnnualRentCents` from the caller and returns `accepted: true` for any value up to `maximumAnnualRentCents` (1.1x fair) - the landlord has no independent refusal; `request_rent_renegotiation` computes `proposedRentCents` from a caller `discountPct` (`src/farmbench/tools/registry/land-auctions.ts`) | source-verified (`src/farmbench/engine/lease-engine.ts:999-1072`; `community.ts` handler) |
| Observable / recoverable | pass | `get_lease_status` publishes pending settlements with due day and quoted cents; term-scoped notices | committed-artifact |
| Settled / durable | pass | rent installments paid at Night under application keys; shortfall neither suppresses the other installment | committed-artifact |

## Trace

- Tools: the lease group above.
- Owner symbols: `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `#renegotiateLeaseRent` (999), `#settleDueCropShare`, `#leaseIdentityConflict`, `#nextLeaseSequenceId`; `src/farmbench/engine/lease-shared.ts#leaseInstallments`, `#leaseNoticeRequiredDay`, `#missedNoticeRecurrenceDay`.
- Night caller: `leaseRentNight` (days 1 and 215).
- Invariants: one active lease per parcel, unique lease id.
- Ledger/NAV: rent expense, crop-share payable.

## Findings

- **LAND-02 (Medium)** rent renegotiation is self-approved with a caller-shaped rent. See `findings-and-fixes.md`.
- **LAND-03 (Low)** two registrations expose rent renegotiation (`negotiate_lease`, `request_rent_renegotiation`). See `findings-and-fixes.md`.
