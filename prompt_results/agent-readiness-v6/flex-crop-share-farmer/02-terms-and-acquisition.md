# Stage 2 — Terms and acquisition (80)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | `create_lease` (`leases.ts:341-479`): `parcelId/parcel_id` REQUIRED (`registry.ts:307`), optional `acres`, `structure`, `leaseId`, `landlordId`; caller `annualRentCentsPerAcre` **ignored** (echoed `ignoredArgs:471-474`) and rent derived from catalog band (`catalogLeaseRentPerAcreCents:132-161`, clamped Story County band `lease-engine.ts:95-115`). `bid_on_land_auction` REQUIRED groups (`registry.ts:317-320`) |
| Registration | one each; `settleLeaseAuction` is internal helper called by bid handler (`lease-engine.ts:819-884`, caller `land-auctions.ts:367-373`) — verified, not a tool |
| Availability | owner-binding authority or `UNAUTHORIZED_BINDING` (`leases.ts:352-365`); catalog parcel must exist (`:374-379`); already-held parcel `ALREADY_HELD` (`:380-382`); acres ≤ parcel acres (`:383-390`); structure ∈ fixed/flex/crop_share/grazing (`:411-419`) |
| Handler/mutation | `createLeaseAgreement` (`lease-engine.ts:168-230`: annual = acres×perAcre or precomputed override, split installments, noticeDay=185 `:199-200`); materializes leased parcel + plantable field with next monotonic field id (`leases.ts:431-465`). Auction win (rent kind): lease id `LEASE-<definition.id>`, rent = caller bid **per acre** (`land-auctions.ts:429-438`), reserve engine-derived (`:298-307`), below-reserve/outbid rejected with suggested bid (`:344-419`) |
| Night caller | rent via stage 3 |
| State/invariants | unique leaseId/parcel/pastureField asserted (`invariants.ts:1311-1328`) — but **no handler duplicate-checks caller `leaseId`** (Critical F-LEASE-1). Default id `LEASE-(agreements.length+1)` (`leases.ts:422-423`) can collide with a caller-supplied id |
| Observation | returns lease + fieldId + ignoredArgs |
| Ledger/NAV | no cash at creation; liability via contracted rent (fixed/grazing only) |
| File:symbol | `engine/lease-engine.ts#createLeaseAgreement`, `#LEASE_TERM_*` (`:278-284`); `tools/registry/leases.ts#create_lease`; `tools/registry/land-auctions.ts#bid_on_land_auction` |
| Verdict | Partially functional: anti-mint rent derivation is sound; duplicate-id hole is Critical. Note bid-unit ambiguity (Low): `bidCents` and `bidCentsPerAcre` are interchangeable alternatives (`registry.ts:319`) yet rent lots treat the value per-acre (`land-auctions.ts:433`) — a total-cents bid mints a per-acre rent the agent must then pay. |

Acreage identity (prompt §4): `acreageReportKey` = `acreage_report:<year>:<crop>:<acres>[:<filedDay>]` (`programs.ts:895-906`, parsed `:909-944`) — no parcel/lease binding ✔. CRP enrollment accepts any timely same-year report regardless of crop/acres vs parcel (`leases.ts:1928-1936`) — Low, noted.
