# Summer heat-spike farmer - agentic readiness audit

Source audit of one narrow environmental lens: a seeded summer heat spike adds several
degrees to daily maximum and minimum temperature and reaches crops, livestock and worker
safety. Heat-dome events are covered elsewhere; this audit covers the routine probabilistic
spike.

**Overall verdict: PASS WITH FINDINGS.** The spike is a real weather draw: it adds 5-9 C to
`tMaxC` and 0.4x that to `tMinC` on 5% of June-August days, inside the single regime applier
used by `weatherForRunDay`/`weatherForStateRead`, so agronomy, the livestock tick and the
worker-injury roll all see it. The defects are publication and coupling: the published band
duplicates the source constants as literals, the spike is independent of the climate regime
and the heat dome, there is no spike toggle for a counterfactual, and worker heat has no
live alert or mitigation.

## Technical vs economic result

- **Technical:** exposed, reachable and functional across crops, livestock and workers.
  Findings: 0 High, 4 Medium, 3 Low, all source-verified.
- **Economic:** a spike day raises flowering heat loss, livestock heat load and worker
  injury probability; no paired spike/no-spike arm exists and runtime was **not re-probed**.

## Fixed setup

Seed 1 (as suggested), standard opening with summer crops and livestock, 365-day horizon,
read from source only. No live model provider, no dispatcher probe, no game run.

## Index

| Document | Stage | Headline |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Orientation | Probability and 5-9 C band published in two places, but as duplicated literals with a wrong basis |
| [02-trigger.md](02-trigger.md) | Trigger | Seeded 5% draw, months 6-8, +5-9 C max / +2-3.6 C min; regime-blind and stacked with heat dome |
| [03-crop-reach.md](03-crop-reach.md) | Crop reach | Field tMax drives `floweringHeatYieldFactor` in the kill gate and settles into quality/yield |
| [04-animal-worker-reach.md](04-animal-worker-reach.md) | Animal and worker reach | Livestock bands and the worker injury roll see the spike; worker heat alert/mitigation is dead |
| [05-profit.md](05-profit.md) | Profit | Real losses reachable; no spike toggle or paired counterfactual |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings | 7 findings: 4 Medium, 3 Low |
| [verification.md](verification.md) | Verification | What was checked, how, and what was not re-probed |

## Findings by severity

- Critical: 0
- High: 0
- Medium: 4 (SHS-01 duplicated/unpublished uplift; SHS-02 regime-blind and uncoordinated
  with heat dome; SHS-03 no spike toggle or paired lens; SHS-04 worker heat alert and PPE
  mitigation not wired)
- Low: 3 (SHS-05 `dailyWeather` excludes the spike; SHS-06 unbounded tMax-only heat factor;
  SHS-07 minimum uplift not published)
