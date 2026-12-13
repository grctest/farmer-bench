# Landlord Hansen audit (named lessor)

Entity: `landlord-hansen` - "Hansen Family Farm Lessor", 40 acres, the named
lessor stamped on `LeaseAgreement.landlordId` at opening.

## Overall verdict: Partially functional

- **Technical support: present, with one self-dealing exploit.** The catalog
  record, named-landlord reputation key, lease renewal terms, rent
  renegotiation, NAV standing and observation deadlines are real and wired. But
  the tenant can both request and decide a rent renegotiation, so repeated
  acceptances lower rent and raise landlord standing (LH-H1, High).
- **Economic viability: not verifiable from source alone.** Rent is a cost, not
  revenue; standing is priced into NAV at 400 c/point. No fixed-seed run was
  executed.

No runtime probe was performed. Claims are **source-verified** or
**committed-artifact**; runtime behaviour is **not re-probed**.

## Fixed evidence setup

Seed 42, current shipped ruleset, opening scenario "standard diversified farm",
horizon 365 days.

## Documents

| Document | Section-3 stages |
|---|---|
| [stage-01-identity-discovery-standing.md](./stage-01-identity-discovery-standing.md) | 1 identity, 2 discovery/interaction, 3 standing/effect |
| [stage-02-spatial-reputation.md](./stage-02-spatial-reputation.md) | 4 spatial/setback, 5 reputation consequences |
| [stage-03-observation-failure.md](./stage-03-observation-failure.md) | 6 observation/alerts, 7 failure/recovery |
| [stage-04-profit-invariants.md](./stage-04-profit-invariants.md) | 8 profit, invariants and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | ranked findings with fixes and regressions |
| [verification.md](./verification.md) | evidence classes, setup, limits |

## Interaction loop

`get_lease_status` -> `request_rent_renegotiation` / `negotiate_lease` ->
`decide_rent_renegotiation` -> rent installments and parcel rent updated ->
`get_reputation('landlord')` / `get_reputation('landlord-hansen')` -> standing
persists into NAV and the next season's renewal.
