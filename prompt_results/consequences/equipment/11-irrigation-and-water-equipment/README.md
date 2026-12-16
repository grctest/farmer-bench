# Consequence audit - irrigation and water equipment

Source-first audit of omitted, delayed, misconfigured, frozen, broken or
contaminating irrigation and farm water supply.

## Scope

- `irrigation_pivot` - T2, self-propelled, `irrigate_run`/`winterise_irrigation`,
  12 L/h, 100 L tank, 28-day lead, 12,000,000c, no used/lease price. Not opening.
- `water_system` - StructureState, 1 farmstead, condition 70, 500,000c. Opening.
- `well` / `pump` - infrastructure kinds. Opening assets exist in the farm's
  infrastructure inventory.
- Coupling: water rights, fields, livestock/milking, power/generator.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`, `3` specified, not executed |
| Ruleset | `standard` declared; resolves `realism_v1` |
| Opening scenario | canonical `standard` |
| Observability | `full` |
| Livestock detail | `herd` declared; `individual` resolved |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 for carryover |

## Evidence classes

source-verified (all), committed-artifact (reference baseline), runtime-probed
(none), historical (none).

## Overall verdict

**Partially functional.**

- Technical support: strong. Water-right feasibility, annual limits, drought
  capacity discount, stage-weighted windows, winterisation deadline and cost,
  burst-pipe physical gate (65,000c, 21 days), pump-dependent order gating,
  pivot service, stock-water freeze, sensor drift/recalibration and runoff
  stamps are all persisted and coupled.
- The material defect is that water-operations reads raw, regime-blind weather.

## Top findings

1. **Medium** - `waterSystemStatus` and `advanceWaterOpsNight` call
   `dailyWeather(seed, day)` instead of the regime-aware, year-aware
   `weatherForStateRead`, so frost-arm resolution and stock-water freeze can
   disagree with the weather the rest of the tick sees (and repeat year 1
   weather in later years).
2. **Medium** - the only irrigation machine is 12,000,000c with a 28-day lead
   and no used/lease price, so pivot, winterisation and burst chains are all
   capital-gated; the burst chain cannot exist on the opening farm.
3. **Low** - winterisation (6,000c) versus burst (65,000c + 21-day disable) is
   deliberately asymmetric; the penalty is bounded and disclosed.

## Coverage caveats

Runtime not re-probed. The pivot is acquisition-gated.
