# Stage 1 — Orientation

Intended behavior: from a cold start the agent must be able to see that it owns zero acres, understand a finite tenant NAV, and discover the lease/payable/deadline tool surface before acting. The design docs frame land as the least liquid asset feeding NAV and obligations (`lat.md/land-water#Parcels and ownership`), describe the canonical zero-owned-acre opening (`lat.md/state-model#Opening scenarios`), require the payable wall to aggregate scheduled items, term loans, premiums, **lease rent** and property tax (`lat.md/finance#Obligations, tax, and bankruptcy`), and require `buildObservation` to publish compact truth including deadlines (`lat.md/tools#Observations`). NAV is always dual-basis and bankruptcy-gated (`lat.md/scoring#NAV and outcomes`).

## What works now (verified, seed 1)

- The canonical opening is genuinely a zero-owned-acre tenant farm: `state.land.parcels` is exactly one `home_place_40` parcel with `tenure:'leased'`, `annualRentCents:900000`; `state.leases.agreements` is one agreement with `installments:[450000,450000]`, `noticeDay:185`, `renewalDay:185`; `state.fields` is one plantable `F-001` on that parcel (P1; `src/farmbench/engine/scenario.ts:296-310`, `:364-374`).
- `get_run_config` → `OK {configId:'standard', ...}` (P1).
- `get_lease_status` now exists and returns each agreement with `structure`, `annualRentCents`, `installments`, `noticeDay`, `renewalDay`, `terminated`, `noticeFiledDay` and a per-installment `upcomingRent` schedule (P1; `src/farmbench/tools/registry/leases.ts:669-710`). This closes v1/v2 F7's read-tool half.
- `get_upcoming_obligations` returns a real, dated `lease_rent` payable (`lease-rent-home_place_40-0-1`, 450,000¢, day 1) via `upcomingObligationItems` (P1; `src/farmbench/engine/finance/obligations-night.ts:55-76`, `:181-200`).
- `get_observation.deadlines` now contains a `lease_rent` deadline for day 1 with `enablingTool:'get_upcoming_obligations'`, plus `lease_notice` and `lease_renewal` deadlines on the named horizon (P1; `src/farmbench/engine/observe.ts:1705-1733`). This closes v1/v2 F7's deadline half.
- Tenant NAV is finite and now **includes unpaid contracted rent**: `outstandingObligationsCents` folds in `remainingContractedLeaseRentCents` for fixed/grazing leases (P1; `src/farmbench/engine/scoring.ts:580-617`, `:591-615`). The regenerated baseline's opening NAV dropped by exactly the 900,000¢ annual rent, confirming the fix.
- Tool discovery is broad: `listTools()` exposes `create_lease`, `lease_pasture`, `settle_crop_share`, `get_lease_status`, `give_lease_notice`, `terminate_lease`, `enroll_crp`, `unenroll_crp`, `file_acreage_report`, plus the `request_rent_renegotiation` / `bid_on_land_auction` / `negotiate_lease` renegotiation-auction surface.

## Broken / missing now

- There is no `get_nav` tool (`UNKNOWN_TOOL` in P1). NAV is reachable through `get_financial_report` / `get_run_summary`-style reads and the observable cash/payable wall, but an agent cannot request a single "current NAV" number by name. Low impact; not a lease defect.
- `upcomingObligationItems` emits `lease_rent` payables (and therefore `Observation.deadlines`) for **flex and crop-share leases too**, using base installments that `leaseRentNight` never charges (NEW-1; `obligations-night.ts:181-200` vs `lease-engine.ts:216-226`). At orientation with such leases, the payable wall and cash-flow projection overstate liabilities.
- The `tenant_farmer` driver is present in the registry but only calls `get_financial_report` daily — a read-only coverage probe, not a tenant strategy an agent can copy (`src/farmbench/runner/lifecycle-drivers.ts:144-148`, `:671-679`).

## Exact fixes

- NEW-1: in `upcomingObligationItems` (`obligations-night.ts:181-200`), skip agreements whose `(agreement.structure ?? 'fixed')` is `'flex'` or `'crop_share'`, mirroring `payableLeaseInstallmentCents` (`lease-engine.ts:216-226`) and `outstandingObligationsCents` (`scoring.ts:591-615`); optionally emit one dated share-settlement placeholder instead. Add a regression test that a flex/crop-share tenant's payable wall contains no base-rent line.
- Add a `get_nav` read alias to the observation tool group if a one-call NAV view is wanted; otherwise document `get_financial_report` as the canonical NAV read.
- If a real tenant strategy driver is wanted, extend the `tenant_farmer` case at `lifecycle-drivers.ts:671-679` to call `create_lease`, `plant_field`, `settle_crop_share` and rent tools, rather than only `get_financial_report`.
