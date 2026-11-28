# Stage 6 — Production — chicken farmer

**Verdict: Fully functional. Evidence: source-verified.**

Pullet-to-lay timing, photoperiod/molt multipliers, shell quality, egg-unit accrual, feed/water cover, mortality and housing pressure must consume persisted poultry state and publish alerts.

## Evidence matrix

| Gate | Symbol | Current source | Evidence |
|---|---|---|---|
| Layer factor | `engine/poultry.ts#layerProductionFactor` | :404+ applies photoperiod, molt and age factors; consumer in `livestock-tick-helpers.ts:352` and `species-husbandry.ts:242` | source-verified |
| Night pass | `#advanceLayerProgramNight` | live owner-only Night caller in `engine/labor-system.ts` | source-verified |
| Alerts | `engine/poultry.ts#poultryAlerts` | low light, molt suppression, multi-batch guidance (`:602`, `:634`, `:648`) | source-verified |
| Reserves / mortality | `engine/livestock-reserves.ts#reserveCoverageDays`, `#dailyMortality` | consume persisted inventory and herd state | source-verified |
| Housing | `engine/housing.ts#checkHousingCapacity` | cap enforced; pressure visible | source-verified |
| Egg units | `engine/poultry.ts` + `tools/livestock/registry-livestock-sales.ts:215` | integer egg units accrue per batch | source-verified |

## Trace

- **Exposed / reachable:** production is driven from registered care/setup tools and Night systems.
- **Executed / effective:** live tick multiplies persisted `photoperiodHours`, molt and age; unregistered flocks keep legacy accrual (CHK-04).
- **Observable / recoverable:** alerts name lighting and batch enabling tools; mortality and housing pressure are projected.
- **Settled / durable:** per-night state survives ticks; no caller-supplied yield label is trusted.
- **Repeatable:** second lay cycle works through molt recovery (`MOLT_RECOVERY_DAYS`, `poultry.ts:513`).

## What works
All timing constants and multipliers have live callers; calibrated livestock baselines feed production; alerts are actionable.

## What is broken or missing
No production-stage finding. Registration opacity (CHK-04) originates in setup but affects this stage.

## How to fix
See CHK-04 (expose `registered` in status).
