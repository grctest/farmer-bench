# Transplant-chill establishment farmer - agentic readiness audit

Source audit of one narrow environmental lens: cold nights at nursery-to-field hand-off,
and whether the establishment credit banked by a plug batch reaches population, yield,
grade and NAV. The protected greenhouse phase is covered elsewhere; this audit starts at
the outdoor hand-off.

**Overall verdict: PASS WITH FINDINGS.** The loop is live end to end:
`transplantWeatherFactor` derives chill from the seeded night minimum,
`useTransplantBatch` applies it to both the establishment bonus and the population/health
factor, the bound planting order consumes the batch once, and the credit reaches
`yieldPotential` and NAV. The defects are visibility and unit-consistency gaps, including a
zoned-settlement unit mismatch that nearly nullifies the positive bonus on the default
zoned fields.

## Technical vs economic result

- **Technical:** exposed, reachable and functional. No Critical/High blocker. Findings:
  3 Medium, 4 Low, all source-verified.
- **Economic:** a cold hand-off night lowers establishment and therefore yield and cash
  value, but the harness has no cold-vs-warm arm and runtime was **not re-probed**, so the
  loss is source-grounded but unmeasured.

## Fixed setup

Seed 1 (as suggested by the prompt), current ruleset, standard opening, 365-day horizon,
read from source only. No live model provider, no dispatcher probe, no game run.

## Index

| Document | Stage | Headline |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Orientation | Readiness window and health exposed; night temperature and projected chill factor are not |
| [02-weather-factor.md](02-weather-factor.md) | Weather factor | Derived from seeded `tMinC`, but through a resolver that ignores the run's persisted regime |
| [03-hand-off.md](03-hand-off.md) | Hand-off | Batch consumed once by the bound order; markers persist to settlement |
| [04-stage-consequence.md](04-stage-consequence.md) | Stage consequence | Health reaches population and yield; the bonus is diluted 100x on zoned fields |
| [05-profit.md](05-profit.md) | Profit | Cold-night loss is reachable; no counterfactual and batches are not valued in NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings | 7 findings: 3 Medium, 4 Low |
| [verification.md](verification.md) | Verification | What was checked, how, and what was not re-probed |

## Findings by severity

- Critical: 0
- High: 0
- Medium: 3 (TCE-01 regime-blind chill resolver; TCE-02 factor disclosed only after
  commitment; TCE-03 zoned bonus unit mismatch)
- Low: 4 (TCE-04 regional not field microclimate; TCE-05 stepwise `tMinC`-only factor;
  TCE-06 no explicit one-consumption guard in the engine; TCE-07 no counterfactual / no
  batch value in NAV)
