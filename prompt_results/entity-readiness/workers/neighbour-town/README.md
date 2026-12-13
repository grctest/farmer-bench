# Neighbour town audit (Milltown)

Entity: `neighbour-town` - "Milltown", kind `town`, 2.5 km south, standing 50,
a `DONATION_COUNTERPARTY_KINDS` member (donation outlet).

## Overall verdict: Partially functional

- **Technical support: present, with a reachable money mint and thin economics.**
  Catalog identity, discovery, donation safety/intake, standing persistence,
  drift exposure and observation are real. But `share_equipment` (available with
  every neighbour, including the town) mints unbounded cash and standing through
  lend/return repeats (TWN-C1), and town standing has no priced consumer
  (TWN-M1).
- **Economic viability: not verifiable from source alone.** The town pays no
  revenue; donations are one-way and their standing is NAV-neutral. No
  fixed-seed run was executed.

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

`get_community` -> `donate` (product or cash, explicit `actingAs`) to
`neighbour-town` -> safety gate + daily intake cap -> persisted receipt and
bounded standing -> `get_reputation('neighbour:neighbour-town')` /
`get_community`. `trade_with_neighbour` refuses the town by kind; `spray_field`
can file drift complaints against it within 3 km.
