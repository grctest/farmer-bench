# 20.7 Profit and repeatability — tenant NAV through day 365
Header: seed `1` (label only, NOT run) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Aspect | Evidence | File:symbol | Class | Gate |
|---|---|---|---|---|
| Tenant NAV | leased parcel carries no marketValue in materialization (leases.ts:442-448: parcelId/acres/soilClass/tenure/annualRent only) — not valued as owned ✓; obligations bucket includes fixed remaining rent | `engine/scoring.ts#contractedLeaseRentCents:1245`, `#computeDetailedNav:1652`, `engine/state/nav.ts#assessNavAcrossStates:48` | source-verified | Settled ✓ for fixed |
| Flex/share liability | `contractedLeaseRentCents` **skips flex & crop_share** (:1248-1253); fixed paid flags = calendar `day<installmentDay` (:1255), not payment records | scoring.ts; `remainingContractedLeaseRentCents:380` lease-engine | source-verified | **F20-04** |
| Repeat cycle | renewal path re-stamps yearIndex+1 (lease-engine:1376-1377) and rent; second lease via create_lease after termination: ALREADY_HELD blocks same parcel forever? Held check `state.land.parcels.some(parcelId)` (leases.ts:380) — since termination never removes the parcel (F20-02), re-leasing same parcel is blocked → second cycle on same land impossible without new parcel | source-verified | **Repeatable ✗ (same-parcel)** |
| Invariants | `runTick` asserts (tick.ts:117); dispatcher rollback in invokeToolCore (prompt19 trace) | source-verified | ✓ |
| Economics | no tenant run; reference driver differs | README.md:3 committed-artifact | **Not verifiable** |

Technical repeatability is further undermined by F20-03 (late leases free) — a tenant *can* repeat, but economics of the repeat are distorted. **Verdict: Partial (technical), Economic Not verifiable.**
