# Stage 6 - Observation

Do risk bands, introductions and hygiene alerts surface before losses land?

## What works

- The herd block publishes the model predation band (`observe-views.ts:3658`),
  and `get_herd_status` publishes a band plus historical events
  (`foundation.ts:667-672`).
- `predationAlerts` (`predation.ts:1078+`) feeds the observation alerts and
  includes dead-stock disposal countdowns with an enabling `manage_predation`
  tool and recovery-path step codes.
- `predationRiskView` publishes controls, guardian efficacy, uncollected
  carcasses, protection effect and the recovery path
  (`predation.ts:647-690`).
- Hygiene and pest state are readable through the risk view and barn-hygiene
  status.

## What is broken or missing

1. **Two divergent risk projections.** The observation band comes from the
   engine model while `get_herd_status` uses event counts
   (`observe-views.ts:3658` vs `foundation.ts:667-672`) - the same field name
   means different things. Severity: Medium.
2. **Realized loss is not attributed.** `predationLossCents` and
   `realizedLossCents` are persisted (`livestock-tick.ts:1754-1756`) but not
   published anywhere; the agent gets a transient notice only, and non-Night
   ticks overwrite the fields with zero. Severity: Low.
3. **The risk band is phase-dependent** (stage 2), so the observation does not
   match the Night draw.
4. **No pre-loss alert for rising seasonal risk.** The alert set covers
   carcasses and hygiene work but not "predator peak approaching with an
   exposed herd", so the agent is not prompted before the band turns high.

## Fixes

- Use one band authority in both tools and publish `historicalEvents`
  separately.
- Publish the realized-loss fields and only overwrite them on Night ticks.
- Make the risk draw phase-independent.
- Add an approaching-peak alert with an enabling tool (`assign_guardian`,
  `manage_predation action=install`).
