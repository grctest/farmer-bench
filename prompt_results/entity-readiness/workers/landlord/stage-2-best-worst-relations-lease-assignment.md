# Stage 2 — Best/worst relations and lease assignment

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `landlordStandingDelta` -1/0/+1 | `src/farmbench/engine/lease-shared.ts:33-40` | source-verified |
| Renewal terms from persisted landlord score | `src/farmbench/engine/lease-engine.ts:1221-1224` | source-verified |
| `negotiate_lease` standing discount at score>=65 | `src/farmbench/tools/registry/community.ts:1468-1474` | source-verified |
| `recordSaleReputation` bounded writer | `src/farmbench/engine/reputation.ts:245-252` | source-verified |

## Complete trace

- `negotiate_lease` validates lease id, termination and owner binding authority before a pending `RentRenegotiationState` (`community.ts:1439-1509`).
- `renewLeasesOnNoticeDay` applies `leaseRenewalTerms(agreement, landlordScore, timely)` and `landlordStandingDelta` once (`lease-engine.ts:1221-1231`).
- `get_lease_status` publishes notice/renewal/upcoming rent (`tools/registry/leases.ts:1413-1457`).
- Offer accept/counter/refuse: `negotiation.ts:421-469`.

## §3 specific checks

- High standing yields a discount and +1 renewal delta; poor payment/obligation conduct yields -1 and worse terms.
- A poor relationship changes terms rather than serving the same deal (`negotiate_lease:1470-1474`).
- Negotiation session still reads the generic key (LD-01).

## Findings raised here

- LD-01 (High)
