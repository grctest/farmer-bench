# Stage 1 - Identity, role and reachability

Stage verdict: **Fully functional** technically.

The `landlord` reputation key exists, `get_reputation` exposes it, `counterpartyKind` classifies it, and a named lessor **does** exist in the catalog (contrary to the prompt's premise). Negotiation and rent tools are exposed without a forged counterparty.

## Trace

| Step | Evidence (source-verified) |
|---|---|
| Reputation key | `landlord: 'landlord'` in [[src/farmbench/engine/reputation.ts#COUNTERPARTY]] (18-42). |
| Named lessor | `landlord-hansen` ("Hansen Family Farm Lessor", 40 acres) in catalog/data/community/landlords.json:3-8; loaded and validated by [[src/farmbench/catalog/community.ts#loadCommunityCatalog]] (9-66). |
| Default binding | `create_lease` defaults `landlordId` to the first named landlord (`landlord-hansen`) and refuses an unknown one with `UNKNOWN_LANDLORD` (registry/leases.ts:452-465). |
| Key resolution | [[src/farmbench/engine/reputation.ts#landlordReputationKey]] (165-189) resolves the lease's `landlordId` (named) or `COUNTERPARTY.landlord` when no active lease exists. |
| Classification | [[src/farmbench/engine/negotiation.ts#counterpartyKind]] (31-66) returns `landlord` for `COUNTERPARTY.landlord` and `NAMED_LANDLORD_ID`. |
| Exposure | `get_reputation` (registry/community.ts:417-485); negotiation tools in advanced-systems (`negotiationToolEntries`, 2919-2921); `negotiate_lease`/`decide_rent_renegotiation` in community.ts:1663/land-auctions.ts:789. |
| No forged id | `open_negotiation` ignores caller `relationshipScore`/`fairPriceCents` and derives standing from `landlordReputationKey` (advanced-systems.ts:370-490). |

## Findings

- **LL-01 (Low)** - the prompt's "no named landlord ID exists in the catalog" is stale: one does.
- **LL-05 (Low)** - the named lessor row is only id/name/acres; every landlord shares the global profile and terms.
