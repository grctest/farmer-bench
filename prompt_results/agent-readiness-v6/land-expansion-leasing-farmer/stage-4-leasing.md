# Stage 4 — Leasing

Verdict: **Partially functional** (mechanics live; two public names expose the same renegotiation seam).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Partial | `create_lease`, `lease_pasture`, `get_lease_status`, `settle_crop_share`, `give_lease_notice`, `terminate_lease` (`leases.ts`); `request_rent_renegotiation` (`land-auctions.ts`); `negotiate_lease` (`community.ts`) — two names for renegotiation (source-verified) |
| Reachable | Pass | Catalog parcel, structure-specific rent bands, binding authority for renegotiation (source-verified) |
| Executed | Pass | `createLeaseAgreement` (`lease-engine.ts`) and `settleDueCropShare` (`:1022`) live; `leaseRentNight` Night caller (source-verified) |
| Effective | Pass | `flexLeaseRentWithTriggerCents`, `cropShareFiftyFiftyCents`, `grazingLeaseCents` (`parcel-transfers.ts`) and `renegotiateLeaseRent` clamp caller values (source-verified) |
| Observable/recoverable | Pass | `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay`, `leaseRenews` wired into `leases.ts` and `lease-engine.ts` (source-verified) |
| Settled/durable | Pass | `assertLeaseState`/`assertLand` live; one settlement per due date (source-verified) |
| Repeatable/economical | Pass | Notice/renewal recurrence and missed-notice handling have live callers (source-verified) |

## Trace

`lease_pasture` clamps caller per-acre/AUM rates to published bands via `clampLeaseRentPerAcreCents`/`clampGrazingRatePerAumCents` and uses `grazingLeaseCents`. `settle_crop_share` ignores caller `priceCents`, `bushels`, `revenueCents`, `landlordSharePct` etc. and derives revenue from a delivered graded `bu` lot with `cropShareLotPriceCents`. `request_rent_renegotiation` and `negotiate_lease` both append a `RentRenegotiationState` to `state.landAuctions.renegotiations` with different id prefixes; both share `decide_rent_renegotiation` and the Night expiry sweep. Finding **F11-01 (Low)** is recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
