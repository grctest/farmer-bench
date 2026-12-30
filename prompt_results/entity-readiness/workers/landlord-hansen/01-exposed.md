# Stage 1 — Identity and catalog (Exposed gate)

Scope: `landlord-hansen` (landlord Hansen, named lessor of 40 acres) must be a real catalog
id / counterparty key behind `LeaseAgreement.landlordId`, exposed by the catalog and the
`counterparty` reputation graph, with persisted state — not a hard-coded display name.

## Verdict

**Fully functional (source-verified)** for identity. The id is a real catalog row, a named
constant, the opening lease's `landlordId`, and a pre-seeded reputation key. One Low-grade
drift: the catalog `acres: 40` is never read or validated against lease acreage (LHS-L2).

## Complete trace

| Trace item | Evidence |
|---|---|
| Public record | `src/farmbench/catalog/data/community/landlords.json` → `{ id: "landlord-hansen", name: "Hansen Family Farm Lessor", acres: 40 }` (`source-verified`) |
| Catalog schema | `CommunityCatalogSchema.landlords` (`src/farmbench/catalog/schemas.ts:782-799`, fields `id`, `name`, `acres` only; `additionalProperties: false`) (`source-verified`) |
| Catalog loader | `loadCommunityCatalog` (`src/farmbench/catalog/community.ts:12-23`) loads `landlords.json`, validates unique ids/non-empty names (`community.ts:58-67`) (`source-verified`) |
| Constant | `NAMED_LANDLORD_ID = 'landlord-hansen'` (`src/farmbench/engine/lease-shared.ts:9`) (`source-verified`) |
| Binding at opening | `buildStartingState` → `createLeaseAgreement({ leaseId: 'home_place_40', acres: 40, landlordId: NAMED_LANDLORD_ID })` (`src/farmbench/engine/scenario.ts:549-557`) (`source-verified`) |
| Reputation seed | `createReputationState([...Object.values(COUNTERPARTY), NAMED_LANDLORD_ID, ...neighbours])` (`scenario.ts:805-810`) — `landlord-hansen` exists at `score: 50` before any tool call (`source-verified`) |
| Counterparty classification | `counterpartyKind('landlord-hansen')` → `'landlord'` (`src/farmbench/engine/negotiation.ts:53-58`) (`source-verified`) |
| Reputation key resolution | `landlordReputationKey(state, leaseId)` returns the lease's `landlordId`, else `COUNTERPARTY.landlord` (`src/farmbench/engine/reputation.ts:161-177`) (`source-verified`) |
| Persistence | `state.reputation.counterparties['landlord-hansen']` is a plain `CounterpartyReputationState` written by `adjustReputation` (`reputation.ts:196-243`); validated by `assertReputation` (`src/farmbench/engine/state/invariants-community.ts:199-229`) (`source-verified`) |
| Committed artifact | `tests/unit/entity-readiness/workers-landlord.test.ts` `LAND-01` asserts the catalog row exists and `create_lease` binds `landlordId: 'landlord-hansen'` (`committed-artifact`, dated 2026; not re-run) |

## Evidence matrix

| Gate check | Result | Class |
|---|---|---|
| Exactly one registry/catalog entry for `landlord-hansen` | yes (one row) | `source-verified` |
| Correct domain (`community.landlords`) | yes | `source-verified` |
| Provider-visible? (identity is data, not a tool) | n/a — exposed via `get_reputation`, `get_lease_status`, observation | `source-verified` |
| Opening lease carries `landlordId` | yes (`buildStartingState`) | `source-verified` |
| Reputation state pre-seeded, persisted (not a display name) | yes | `source-verified` |
| `acres: 40` tied to the lease relationship | no — never read | `source-verified` |

## Observation / alert path

`buildObservation` projects the whole reputation graph into `observation.reputation[]`
(`src/farmbench/engine/observe-views.ts:8097-8112`, attached at
`src/farmbench/engine/observe.ts:6442`). `landlord-hansen` therefore appears with
`{ counterpartyId, score, band, defaults, violations, lastReason, lastUpdateYearIndex, lastUpdateDay }`
(`source-verified`; the declared interface only names `counterpartyId/score/band`).

`get_reputation` (`src/farmbench/tools/registry/community.ts:427-500`, phase `*`, order 83)
addresses `landlord-hansen` directly and `landlord` via the redirect in
`getCounterpartyReputation` (`reputation.ts:136-148`) (`source-verified`).

## Ledger / NAV settlement

`environmentalQualityBreakdown` prices `landlordStandingCents = (score − 50) × 400`
(`src/farmbench/engine/scoring.ts:441, 684-686`), included in the signed quality total and
the two NAV bases (`scoring.ts:760-777, 1025`). No ledger entry is created by identity itself.

## Findings

- **LHS-L2 (Low)** — `landlords[].acres` is unused; see [findings-and-fixes.md](findings-and-fixes.md).

