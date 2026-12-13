# Processor counterparty audit

Entity: `processor` - the `COUNTERPARTY.processor` reputation key for
welfare/quality standing, plus the catalog processor `prairie_processing`
(`reputation_key: processor:prairie_processing`).

## Overall verdict: Partially functional

- **Technical support: present, with one unwired catalog key.** Processing
  delivery, welfare-driven standing, payout/terms pricing, slot capacity,
  dated receivable and pickup collection, blacklist gating and observation are
  real and wired. The catalog's per-processor `reputation_key` is never seeded
  or written, so reads through it silently fall back to the base `processor`
  key (PR-M1).
- **Economic viability: not verifiable from source alone.** The processor pays
  a welfare- and standing-adjusted livestock payout; whether a seed profits is
  undetermined because no fixed-seed run was executed.

No runtime probe was performed. Claims are **source-verified** or
**committed-artifact**; runtime behaviour is **not re-probed**.

## Fixed evidence setup

Seed 42, current shipped ruleset, opening scenario "standard diversified farm",
horizon 365 days.

## Documents

| Document | Section-3 stages |
|---|---|
| [stage-01-identity-discovery-standing.md](./stage-01-identity-discovery-standing.md) | 1 identity, 2 discovery/interaction, 3 standing/effect |
| [stage-02-spatial-reputation.md](./stage-02-spatial-reputation.md) | 4 spatial/reputation write, 5 reputation consequences |
| [stage-03-observation-failure.md](./stage-03-observation-failure.md) | 6 observation/alerts, 7 failure/recovery |
| [stage-04-profit-invariants.md](./stage-04-profit-invariants.md) | 8 profit, invariants and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | ranked findings with fixes and regressions |
| [verification.md](./verification.md) | evidence classes, setup, limits |

## Interaction loop

`get_market_standing` / `get_reputation('processor')` -> `send_to_processing`
(welfare score -> standing, payout x standing price multiplier, pickup-day
receivable, processor slot capacity) -> Night collection `settleDueProcessing`
-> `get_reputation` again reads the updated score.
