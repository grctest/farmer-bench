# Cooperative representative audit (Prairie Growers Co-op)

Entity: `neighbour-coop` ("Prairie Growers Co-op", kind `coop`, 4.2 km north, standing 50) plus the
`coop_contract` marketing channel. Scope is the one co-op relationship as a working counterparty.

## Overall verdict: Partially functional -> Partially functional (re-confirmed in the enhancement pass)

Enhancement pass: 3 confirmed, 0 corrected, 1 invalidated (COOP-L2), 2 new (NEW-01 High,
NEW-02 Low). No runtime probe was authorized; every disposition is source-verified.

- Technical support: membership, grain delivery, patronage split, capital calls, default, failure
  write-down and settlement all exist and are wired through Night. Two mechanics are weaker than the
  tool descriptions claim (delivery booking is not required; the settlement receipt id is not
  persisted), so the loop is real but not fully gated.
- Economic viability: **Not verifiable from source alone.** Membership is 100,000 c ($1,000), patronage
  is 5 c/bu split 50/50, equity is NAV-haircut 15%, the `coop_contract` headline premium is 2 %. No
  fixed-seed run was executed (not authorized), so relationship profitability is not established.

## Documents

- [stage-identity-relations.md](./stage-identity-relations.md) - stages 1-3 (identity, best/worst, standing credential).
- [stage-capital-equity.md](./stage-capital-equity.md) - stages 4, 6, 13 (calls, patronage/equity, durability).
- [stage-delivery-settlement.md](./stage-delivery-settlement.md) - stages 5, 7, 9, 10 (delivery, safety gates, premium/default, elevator parity).
- [stage-behaviour-failure-economics.md](./stage-behaviour-failure-economics.md) - stages 8, 11, 12 (autonomy, failure modes, economics).
- [findings-and-fixes.md](./findings-and-fixes.md) - ranked findings with fixes and regression scenarios.
- [verification.md](./verification.md) - evidence classes, fixed setup, what was and was not verified.

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime
behaviour is **not re-probed**; every claim below is source-verified or committed-artifact.
