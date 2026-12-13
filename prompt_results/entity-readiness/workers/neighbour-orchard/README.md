# Neighbour orchard audit (Orchard Ridge)

Entity: `neighbour-orchard` - "Orchard Ridge", kind `farm`, 45 acres of pumpkin,
1.2 km east, `sensitive_crop: true`, standing 50.

## Overall verdict: Partially functional

- **Technical support: present, with one money-mint loop.** The catalog identity,
  discovery, standing, drift/setback interaction, reputation mirror, observation
  and persistence are real. But `share_equipment` is exploitable: lending a
  machine pays cash while the machine stays usable, and returning it the same
  day pays standing, so lend/return repeats for unbounded income (NO-M1,
  Critical). The borrow direction charges cash but delivers no machine (NO-M2,
  High).
- **Economic viability: not verifiable from source alone.** The neighbour has no
  revenue of its own; interactions are small fixed cash movements and standing
  multipliers. No fixed-seed run was executed, so whether the orchard
  relationship is economically meaningful in one seed is undetermined.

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

`get_community` -> `trade_with_neighbour` / `share_equipment` / `spray_field`
(which can file `SPRAY_DRIFT_COMPLAINT` against the orchard) ->
`get_reputation('neighbour:neighbour-orchard')` / `get_community` -> standing
persists into the next season.
