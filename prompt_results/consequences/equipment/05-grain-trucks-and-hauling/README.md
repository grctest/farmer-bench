# Consequence audit - grain trucks and hauling

Source-first audit of delayed, overloaded, contaminated, broken or unsafe grain
hauling.

## Scope

- `grain_truck_25t` - truck, T1, `haul`/`unload_grain`/`transport_machine`,
  25 short tons, 0.35 L/km, 300 L, 80 kph. Opening fleet, condition 60 / 6,500 h.
- `grain_truck_second` - same capabilities/payload/fuel, 7-day lead, 4,500,000c.
  Not opening.
- Coupling: combine, grain bins, elevator receiving capacities, road/entrance
  infrastructure, CDL/crew.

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
| Horizon | 365 days; 730 for receivables |

## Evidence classes

source-verified (all), committed-artifact (reference baseline), runtime-probed
(none), historical (none).

## Overall verdict

**Partially functional.**

- Technical support: strong. Load gate (payload/GVW/spring axle), booking requirement
  for `haul_load`, per-destination receiving caps, deterministic
  `L-<order.id>-ELEV` receipt with a no-repost guard, truck double-booking
  refusal, road-distance fuel, wear, breakdown, fire/spill and CDL gating are
  all live and persisted.
- Economic result: hauling is a cost; handling fees and freight are real.

## Top findings

1. **Medium** - the payload and spring-axle maths always use 56 lb/bu
   (`elevator.ts#DEFAULT_BUSHEL_WEIGHT_LB`) instead of the crop's published test
   weight (`core/units.ts#BUSHEL_WEIGHT_POUNDS`). A truck of wheat (60 lb/bu)
   loaded to the corn-derived bushel cap is physically ~7% over payload/axle.
2. **Low** - the "GVW" check compares the grain load alone with the 80,000 lb
   limit; the truck's own tare is not modelled, so the label overstates what is
   checked.

## Coverage caveats

Second truck is acquisition-gated (7-day lead); audited through the same seams.
Runtime not re-probed.
