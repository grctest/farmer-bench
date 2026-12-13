# Graze-rest parasite-load farmer - agentic readiness audit

Source audit of one narrow environmental lens: graze days build paddock parasite load and
rest days decay it, and the tracked load must reach herd health to be a real force.
Grazing-lease and fly-season are covered elsewhere; this audit covers pasture parasite
accumulation.

**Overall verdict: PASS WITH FINDINGS, one High decay gap.** Load accumulation, validation,
readout and the herd-tick consequence are live: `grazePaddock` raises the persisted load,
`parasiteLoadForHerd` turns it into an intake factor, a health penalty, mortality and a
realized-loss notice, and `drenchEfficacy` drives a paid, withdrawal-tracked treatment. But
the nightly rest clock does not decay the load - only a single 7-day rest on vacate does -
so a long rest never reaches the floor the readout promises, and the FEC test that targets
the drench is drawn independently of the load.

## Technical vs economic result

- **Technical:** exposed, reachable and mutating. Findings: 1 High, 3 Medium, 3 Low, all
  source-verified.
- **Economic:** heavy grazing lowers yield, health and value while rest barely relieves it.
  No paired heavy-graze vs rest+drench lens exists, and runtime was **not re-probed**.

## Fixed setup

Seed 1 (as suggested), standard opening restricted to a rotational grazing enterprise,
365-day horizon, read from source only. No live model provider, no dispatcher probe, no
game run.

## Index

| Document | Stage | Headline |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Orientation | Load, floor, days-to-clean and rest days exposed; days grazed not tracked |
| [02-accumulation.md](02-accumulation.md) | Accumulation | `grazePaddock` raises persisted load from requested days, not actual intake |
| [03-decay.md](03-decay.md) | Decay | `restPaddockGrowth` decays, but the nightly rest pass does not call it |
| [04-health-reach.md](04-health-reach.md) | Health reach | Load reaches intake, health, mortality and value; FEC targeting is disconnected |
| [05-profit.md](05-profit.md) | Profit | Real cost reachable; no paired lens; drench does not clear pasture |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings | 7 findings: 1 High, 3 Medium, 3 Low |
| [verification.md](verification.md) | Verification | What was checked, how, and what was not re-probed |

## Findings by severity

- Critical: 0
- High: 1 (GRL-01 nightly rest does not decay parasite load)
- Medium: 3 (GRL-02 gain uses planned days; GRL-03 no days-grazed readout; GRL-04 FEC and
  drench are disconnected from the load that harms the herd)
- Low: 3 (GRL-05 realized-loss notice points at predation; GRL-06 drench does not reduce
  pasture load; GRL-07 no paired lens)
