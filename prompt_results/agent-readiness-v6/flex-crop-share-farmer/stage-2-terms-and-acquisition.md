# Stage 2: Terms and acquisition — flex and crop-share lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — catalog parcel eligibility, field materialization and state-derived rent are live; explicit leaseId can collide.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Fixed/flex/crop-share terms | `LEASE_STRUCTURES` check `registry/leases.ts:293-301`; `createLeaseAgreement` `lease-engine.ts:158-220` | source-verified | pass |
| Catalog parcel eligibility | parcel lookup `registry/leases.ts:256-261` (`UNKNOWN_PARCEL`), held guard `:262-264` | source-verified | pass |
| Engine-derived rent | `catalogLeaseRentPerAcreCents` `registry/leases.ts:273-276`; caller `annualRentCentsPerAcre` reported in `ignoredArgs` `:353-356` | source-verified | pass |
| Field/parcel materialization | `registry/leases.ts:313-346` | source-verified | pass |
| Auction settlement | `settleLeaseAuction` `lease-engine.ts:809`, called by public bid `land-auctions.ts:367` | source-verified | pass |
| Duplicate-lease guard | held check `:262-264`; explicit `leaseId` accepts caller string `:303-305` | source-verified | partial |

## Complete trace
- **Tool**: `create_lease` (leases, M/A/E), owner-binding authority `:234-247`; `bid_on_land_auction` public (internal `settleLeaseAuction`).
- **Dispatcher**: `REQUIRED_TOOL_ARGS.create_lease=[['parcelId','parcel_id']]` `tools/registry.ts:301`.
- **Engine**: `createLeaseAgreement` computes installments via `splitLeaseRent` `:228-242`.
- **Observation**: returned `fieldId`, `annualRentCentsPerAcre`, ignoredArgs.
