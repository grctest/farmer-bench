# Stage 1 — Orientation

**Current state: works.**

The canonical opening is a genuine zero-owned-acre tenant farm: one leased `home_place_40` parcel, a 900,000¢ lease with `[450000,450000]` installments, and a plantable field `F-001` (`src/farmbench/engine/scenario.ts`). `get_lease_status` exists; `get_upcoming_obligations` lists a dated `lease-rent` payable, and `Observation` carries a `lease_rent` deadline. Tenant NAV includes unpaid contracted rent via `remainingContractedLeaseRentCents` (`src/farmbench/engine/scoring.ts:591-615`) — opening NAV fell by exactly 900,000¢ in the regenerated baseline. The phantom-payable issue (v3 NEW-1) is fixed, so the payable wall no longer overstates flex/crop-share liabilities. Source-verified, runtime not re-probed.
