# Multi-enterprise pivot farmer

Audit of a seeded mid-season pivot into livestock, bees, machinery and land, checking that active domains grow, the tick-system set stays fixed and the farm plan re-baselines.

## Overall verdict: Partially functional -> Partially functional (unchanged)

Concrete purchases do mutate state and do grow the livestock, bee and machinery domains; `assertSameSystemSet` keeps the tick-system set fixed because systems are assembled from immutable session options, not from state; and `recordFarmPlan` re-baselines cleanly with `amend:true`. The gap: there is no `land` domain in `activeDomains`/`domainCapabilityMap`, so `buy_land` cannot grow the domain set, and `domainCapabilityMap` omits a `bees` entry even though `activeDomains` returns `bees`.

Enhancement pass: confirmed 3, corrected 0, invalidated 0, new 0.

## Technical vs economic result

- **Technical:** domain derivation, capability map, plan revisions and system-set assertion are source-verified.
- **Economic:** a pivot does not block a profitable year; the missing land domain limits visibility, not transactions. Un-probed (runtime not re-probed).

## Index

| Stage | Document | Result |
|---|---|---|
| 1 | [stage-01-orientation.md](stage-01-orientation.md) | Functional |
| 2 | [stage-02-plan-baseline.md](stage-02-plan-baseline.md) | Functional |
| 3 | [stage-03-pivot-via-real-tools.md](stage-03-pivot-via-real-tools.md) | Functional |
| 4 | [stage-04-domain-growth.md](stage-04-domain-growth.md) | Partial — no land domain |
| 5 | [stage-05-system-set-invariance.md](stage-05-system-set-invariance.md) | Functional |
| 6 | [stage-06-state-validity.md](stage-06-state-validity.md) | Functional |
| 7 | [stage-07-re-baselining.md](stage-07-re-baselining.md) | Functional |
| 8 | [stage-08-evidence-settlement.md](stage-08-evidence-settlement.md) | Not verifiable (runtime not re-probed) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Fixed evidence setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days. Runtime **not re-probed**.
