# Stage 02 - Spatial key resolution and reputation consequences (stages 4-5)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 4 - Spatial and setback interaction (lease -> landlord key)

**Verdict: fully functional.**

- `landlordReputationKey(state, leaseId)` resolves the agreement's
  `landlordId` (`engine/reputation.ts:173-190`), which is `landlord-hansen`
  from the opening scenario (`engine/scenario.ts:576`), not only the generic
  `landlord` key.
- The same resolver is used by NAV (`engine/scoring.ts:691`), rent
  renegotiation (`engine/lease-engine.ts:1947`), renewal (`:1626`), lease
  obligations (`engine/finance/obligations-night.ts:402`), the negotiation
  opener (`registry/advanced-systems.ts:436`), `negotiate_lease`
  (`registry/community.ts:1700`) and land auctions (`registry/land-auctions.ts:731`).
- The named lessor has no neighbour distance/bearing/water flags; those seams
  (drift, water setback, donation) do not apply to a lessor, and no tool
  pretends they do.
- Latent limit: `landlordReputationKey(state)` with no lease id resolves only
  the first active agreement (`engine/reputation.ts:181-186`), so multiple
  lessors would share one standing for NAV and generic reads - LH-M1.

## Stage 5 - Reputation consequences

**Verdict: fully functional.**

- `adjustReputation` writes the resolved lessor key (`landlord-hansen` while a
  lease is active): rent acceptance +1, refusal -2
  (`engine/lease-engine.ts:1971-1985`), renewal standing deltas
  (`:1626-1645`), and lease obligations (`obligations-night.ts:402`).
- A later read (`get_reputation('landlord')` or `'landlord-hansen'`) returns the
  updated score and band (`registry/community.ts:417-475`;
  `engine/reputation.ts:144-155`), and the next renewal/renegotiation prices it.
- The processor/regulator keys do not apply to this entity.

## Evidence matrix

| Stage | Tool | Handler | Engine mutation | Persisted | Invariant | Evidence |
|---|---|---|---|---|---|---|
| 4 | `get_reputation`, `get_lease_status` | `registry/community.ts:417`; `registry/leases.ts:1912` | none (resolve) | `leases.agreements` | landlordId non-empty string (`invariants.ts:1360-1363`) | source-verified |
| 5 | `decide_rent_renegotiation`, renewal Night | `registry/land-auctions.ts:789`; `engine/lease-engine.ts:1626-1645` | `adjustReputation` | reputation graph | score clamp 0..100 | source-verified |
