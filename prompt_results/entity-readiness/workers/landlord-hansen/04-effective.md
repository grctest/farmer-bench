# Stage 4 — Spatial and setback interaction (Effective gate)

Scope: `landlordReputationKey` must resolve a lease to `landlord-hansen` (not only the
generic `landlord` key); the interaction tool must use the neighbour's `distance_km`,
`bearing`, `sensitive_crop` or `water_body` flags where the documented seam requires them
(drift, water setback, donation or lease notice).

## Verdict

**Effective for key resolution; spatial flags are not applicable to this stakeholder.**

- `landlordReputationKey(state, leaseId)` resolves the opening lease to `landlord-hansen`
  (`source-verified`).
- `landlord-hansen` is a **named lessor**, not a neighbour: the catalog record has no
  `distance_km`, `bearing`, `sensitive_crop` or `water_body` fields, and
  `CommunityLandlordDefinition` admits only `{id, name, acres}` (`catalog/schemas.ts:787-799`).
  No documented seam requires spatial flags for a lease, rent or notice interaction
  (`lat.md/land-water.md#Leases`, `lat.md/community-welfare.md#Counterparty reputation`).
- The similarly named `neighbour-hansen` (Hansen Family Farm, 0.8 km north, corn, standing 50)
  is a **separate** catalog record (`catalog/data/community/neighbours.json`) whose standing is
  keyed `neighbour:neighbour-hansen`; nothing links the two. Drift/water-setback/donation
  seams read only neighbour rows.

## Complete trace

| Trace item | Detail | Class |
|---|---|---|
| Key resolution (with lease) | `agreements.find(a => a.leaseId === leaseId)?.landlordId ?? 'landlord'` — opening lease → `landlord-hansen` | `source-verified` |
| Key resolution (no lease) | first non-terminated agreement's `landlordId`, else `'landlord'` | `source-verified` |
| Setback / drift | `DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM = 1.5` reads `state.neighbours`, never landlords | `source-verified` |
| Water setback | `fieldWaterSetbackCheck` reads field geometry/water, not a lessor | `source-verified` |
| Lease notice | keyed by `lease:<leaseId>:notice`; no spatial input | `source-verified` |
| Notice deadlines | `namedDeadlines` publishes `lease:home_place_40:notice` (`give_lease_notice`) and `:renewal` (`get_lease_status`) (`observe-alerts.ts:990-1010`) | `source-verified` |
| Split-key hazard (grazing) | `lease_pasture` omits `landlordId` → writes/reads fall to the abstract `landlord` key (`registry/leases.ts:1833-1851`) | `source-verified` |

## Per-lease vs. global resolution matrix

| Path | Call | Resolves to | Class |
|---|---|---|---|
| Lease rent / late dock | `landlordReputationKey(next, agreement.leaseId)` | `landlord-hansen` | `source-verified` |
| Day-185 renewal | `landlordReputationKey(next, agreement.leaseId)` | `landlord-hansen` (but skipped for opening lease) | `source-verified` |
| Renegotiation request | `landlordReputationKey(state, leaseId)` | `landlord-hansen` | `source-verified` |
| NAV | `landlordReputationKey(state)` (no lease) | first active lease's lessor | `source-verified` |
| `get_reputation('landlord')` | redirect via `getCounterpartyReputation` | `landlordReputationKey(state)` | `source-verified` |
| `get_reputation()` report | raw map | both `landlord` (50) and `landlord-hansen` | `source-verified` |
| Lease negotiation open | `landlordReputationKey(state, subjectId)` where `subjectId` is a **parcel** id | falls back to first active lease key | `source-verified` |

## Ledger / NAV / invariants

- The spatial checks themselves post nothing for a lessor.
- `assertLeaseRentObligations` validates `landlordId` is a non-empty string when present
  (`invariants.ts:1630-1637`).
- `assertReputation` validates the reputation graph (`invariants-community.ts:199-229`).
- No invariant links a lease's `landlordId` to a catalog row or a reputation record.

## Findings

- **LHS-M1 (Medium)** — `landlordReputationKey(state)` (no lease) resolves only the first
  active lease's lessor (historical `LH-M1`; confirmed in current source).
- **LHS-M2 (Medium)** — `lease_pasture` omits `landlordId` → grazing standing splits to the
  abstract `landlord` key.
- **LHS-M7 (Medium)** — a lease negotiation's `subjectId` is a parcel id, so the reported
  `reputationKey` reads as the abstract key.

