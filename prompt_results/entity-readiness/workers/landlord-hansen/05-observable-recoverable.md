# Stage 5 — Reputation consequences (Observable and recoverable gate)

Scope: `recordCommunityReputation` (`neighbour:<id>`), `recordWelfareReputation` (processor),
`recordViolationReputation` (regulator) or `landlordReputationKey` (lease → `landlordId`) must
record the right key, and a later interaction must read the updated standing.

## Verdict

**Partially functional (source-verified).** The landlord writers record on
`landlord-hansen` through `landlordReputationKey` and a later read observes the change.
Two writer/reader defects remain: the grazing-lease writer targets the wrong key
(LHS-M2) and the generic reader only resolves the first active lease (LHS-M1).

## Writer → key map (landlord-hansen only)

| Writer | Key used | Caller | Class |
|---|---|---|---|
| Late rent (−4, once per lease/day) | `landlordReputationKey(next, agreement.leaseId)` → `landlord-hansen` | `leaseRentNight` (`obligations-night.ts:441-447`) | `source-verified` |
| Day-185 lease standing (±1) | `landlordReputationKey(next, agreement.leaseId)` | `renewLeasesOnNoticeDay` (`lease-engine.ts:1658-1673`) | `source-verified` |
| Renegotiation decision (+1 / −2) | `landlordReputationKey(state, request.leaseId)` | `decideRentRenegotiationForState` (`lease-engine.ts:1977-2019`) | `source-verified` |
| (neighbour complaints) | `neighbour:<id>` — never reaches a lessor | `recordCommunityReputation` (`reputation.ts:444-458`) | `source-verified` |

`recordCommunityReputation` always prefixes `neighbour:`; it never writes a landlord key.
`recordWelfareReputation` and `recordViolationReputation` write the processor/regulator
keys and are out of scope for this stakeholder.

## Reader → key map

| Reader | Path | Observes update? | Class |
|---|---|---|---|
| `get_reputation('landlord-hansen')` | direct lookup | yes | `source-verified` |
| `get_reputation('landlord')` | `getCounterpartyReputation` redirect → `landlordReputationKey(state)` | yes (single active lease) | `source-verified` |
| `get_reputation()` | `reputationReport` raw map | shows both keys | `source-verified` |
| `buildObservation` | `observe-views.ts:8097` raw map | yes (both keys) | `source-verified` |
| `leaseRentNight` next cycle | `landlordReputationKey(next, leaseId)` | yes | `source-verified` |
| NAV | `landlordReputationKey(state)` | yes, first active lease only | `source-verified` |
| `open_negotiation` (lease) | `landlordReputationKey(state, subjectId)` | number right, key name misleading | `source-verified` |

## Recovery / idempotency

- Late-rent dock is once per `(leaseId, year, day)` via `lease:<leaseId>:late:<year>:<day>`
  application key (`obligations-night.ts:433-448`) — a replayed Night cannot double-dock.
- Lease rent posting is once per `settlement:lease-rent:<leaseId>:<year>:<day>` ledger key.
- Renegotiation expiry runs on the Night sweep and at decision time
  (`expireRentRenegotiationsForState`, called from `leaseRentNight`/`leaseRentNight:401`
  and `decideRentRenegotiationForState:1954-1969`).

## Failure / recovery defects

- **LHS-C1** — the only recovery route from a pending request is `decide_rent_renegotiation`,
  which cannot be dispatched; the request necessarily expires. Not recoverable by the agent.
- **LHS-H3** — a hostile tenant (score < 15) causes `leaseRenewalTerms.renews = false`, but
  the lease is not terminated and its notice still says `refused`; the relationship cannot be
  resolved by the agent.
- **LHS-H2** — with the opening lease, no notice means no standing movement at all, so the
  agent cannot earn a positive relationship increment by paying on time.

