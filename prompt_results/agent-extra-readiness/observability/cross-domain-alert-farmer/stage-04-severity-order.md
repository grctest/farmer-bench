# Stage 4 — Severity order

**Lens audit stage** of the cross-domain-alert-farmer operational loop. Verdict: FAIL — severity order holds within `allAlerts` but breaks at the tail merge..

## What works
- `allAlerts` is sorted by `alertPriority(left) - alertPriority(right) || byId` (2977–2980); `alertPriority` maps `high=0, medium=1, low=2` (`observe-alerts.ts#alertPriority`, 2354–2359).

## What is broken / missing for an AI agent
- The tail then appends `cashFlowAlerts`, `domainObservationAlerts` and `copperRiskAlerts` **after** the sorted array with no re-sort (`observe.ts` 2762–2767). `cash_flow:payable_wall` and `copper-risk:*` are `high`, and `domainAlert` defaults to `medium` with explicit `high` cases (e.g. `power:outage`).
- Runtime probe: with `--seed 1` at day 360, `farmplan:unfiled` and `power:generator_fuel` (both medium, tail-appended) appeared at positions 29–30, **below** the `low` alerts at positions 27–28.

## How to fix
- Re-sort the final `Observation.alerts` after all four groups are concatenated: `alerts: [...].sort((a,b) => alertPriority(a) - alertPriority(b) || byId(a,b))` in `observe.ts` 2762–2767, or move the three extra feeds into `allAlerts` before the existing sort in `observe-views.ts`.

## Evidence
- source-verified: `engine/observe.ts` (2762–2767) vs `engine/observe-views.ts` (2977–2980), `engine/observe-alerts.ts#alertPriority`.
- runtime-probed: `--seed 1` day-360 alert severity sequence ends `...medium, low, low, medium, medium` (tail feeds below low alerts).

## Stage verdict
FAIL — severity order holds within `allAlerts` but breaks at the tail merge.
