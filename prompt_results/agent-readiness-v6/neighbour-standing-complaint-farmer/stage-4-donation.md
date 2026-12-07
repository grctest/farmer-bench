# Stage 4 - Donation

`resolveDonationLot` retires one lot once and changes standing without minting cash.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Donation action on the community tool |
| Reachable | Pass | Food bank/town counterparty and saleable lot |
| Executed | Pass | `resolveDonationLot` (`community.ts:307-326`) resolves the lot; the handler reduces inventory once (`1438-1453`) |
| Idempotent | Pass | `deriveDonationTransferId` keys on year/day/neighbour/lot and `donationPreconditions` rejects a repeat (`266-272`, `1396-1407`) |
| No cash mint | Pass | Product donation posts no cash; cash donation debits `charity` (`1527-1533`) |
| Standing gain | Pass | `commitDonation` awards 8 (product) or 2-12 (cash) and records it (`1454-1472`, `1534-1544`) |
| NAV neutral | Pass | Donated points are neutralized in priced standing (`464-473`, `report` at `549-565`) |
| Capacity | Pass | Daily intake cap enforced (`1408-1421`) |

## Trace

- Engine: `donationOutletDecision` shares the outlet gate (`282-304`).
- Persisted state: `extendedSystems.foodBank.donations`, `donationStandingPoints`, inventory.
- Source symbol: [[src/farmbench/engine/community.ts#resolveDonationLot]]. Evidence class: **source-verified**.

Fully functional, with one Low lot-selection edge (NSC-02).
