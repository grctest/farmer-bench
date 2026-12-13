# Stage 2 - Terms and acquisition

Source-only: no probe. Claims **source-verified**.

Tools: `create_lease` (`leases.ts:398`, leases domain, `M/A/E`, order 28), `bid_on_land_auction` (`land-auctions.ts:306`), `get_land_auctions` (`land-auctions.ts:132`).

| Check | Source-verified behaviour |
| --- | --- |
| Schema | Generated keys include `parcelId`, `acres`, `structure`, `leaseId`, `landlordId`; a caller `annualRentCentsPerAcre` is accepted but echoed in `ignoredArgs`. |
| Binding authority | Owner-only: a `managerId` without `hasLeaseBindingAuthority` -> `UNAUTHORIZED_BINDING` with `enablingTool: assign_report`. |
| Parcel eligibility | `parcelId` required and resolved against the catalog -> `UNKNOWN_PARCEL`; an already-held parcel -> `ALREADY_HELD`; acres bounded by `parcel.acres`. |
| Structure | `fixed`, `flex`, `crop_share`, `grazing` (closed set); rent is always the catalog Story County per-acre rate (`catalogLeaseRentPerAcreCents`), never the caller's. |
| Materialization | Appends a `land.parcels` entry (tenure `leased`, annualRentCents) and a plantable field with derived square geometry and soil texture for the parcel class. |
| Duplicate guard | `leaseIdentityConflict` refuses duplicate lease id, an active lease on the same parcel, or the same pasture field. |
| Auction path | `bid_on_land_auction` validates the window, parcel, held parcel, engine reserve (`engineReserveCentsPerAcre`), clamps the caller bid to the engine unit (per-acre for rent, total for sale), rejects below reserve, and settles through the internal `settleLeaseAuction` - no separate tool. |
| Engine-derived reserves/fees | Reserve from soil class/cycle; `clampLeaseRentPerAcreCents` and `clampGrazingRatePerAumCents` bound all negotiated rates. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable pass, Settled pass (parcel and field persist), Repeatable pass.

Notable: `create_lease` accepts a mid-year start (no term-start normalization). That is the root of FL-1 in stage 3.

Stage verdict: **fully functional** for acquisition and terms.
