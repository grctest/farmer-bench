# Landlord standing

**Docs:** `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/community-welfare.md#Succession`. **Source:** `engine/reputation.ts#landlordReputationKey:167`, `tools/registry/land-auctions.ts:630-642`. Evidence `S`.

## Intended behaviour

Underpayment and renegotiation must be recorded against the named landlord and persist across rent, crop-share and NAV readers.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Named agreement | `landlordReputationKey(state, leaseId)` returns `agreement.landlordId`, validated against the catalog (`reputation.ts:167-179`) `S` | guarded |
| Generic NAV reader with no lease id | Resolves the first agreement's named lessor so the priced bucket cannot silently read the abstract fallback; generic `landlord` key is the last resort only for legacy states — **former ND-5 documented/closed** `S` | guarded (design note) |
| Rent renegotiation standing input | The tool reads `counterparties[landlordReputationKey(state, leaseId)].score` before quoting (`land-auctions.ts:630-632`) `S` | guarded |

## Verdict

**HELD.** Standing is named and persistent. The prior silent-fallback finding is resolved by an explicit first-agreement resolution; the residual generic key is a documented legacy fallback, not a silent degradation for normal agreements.
