# Consequence audit - infrastructure and automation

Source-first audit of deferred maintenance and failure across durable
infrastructure assets, sensing/automation controls and on-farm energy.

## Scope

Infrastructure kinds (`infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`):
ditch, culvert, lane, field_entrance, fence, gate, barn, silo, grain_bin, well,
pump, generator, flower_cooler. Opening assets: `grain_bin`, `silo`; the
`water_system` structure and `perimeter_fence` structure carry their own seams.

Automation assets (`automation-profiles.ts#AUTOMATION_ASSET_KINDS`): auto_feeder,
robotic_milker, auto_scraper, ventilation_controller, irrigation_controller,
grain_dryer_controller, egg_collector, generator_auto_transfer, security_camera.

Sensors (`SENSOR_CATALOG`): five devices. Energy sites: solar, wind, digester.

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
| Horizon | 365 days; 730 for year-boundary |

## Evidence classes

source-verified (all), committed-artifact (reference baseline), runtime-probed
(none), historical (none).

## Overall verdict

**Partially functional.**

- Technical support: strong. Per-kind due days and overdue arithmetic on
  absolute days, field/drainage gates, pump-dependent order gating, generator
  infrastructure factor, automation power load and annual maintenance with
  once-per-year stamps, sensor drift and paid recalibration, energy settlement
  with once keys, and decommission liability are all live.
- Gaps: a dryer controller cannot restore a dryer (no service path), and two
  overdue readouts disagree on the year basis.

## Top findings

1. **Medium** - `grain_dryer_controller` is a purchasable automation kind, but the
   dryer's own service function has no caller, so a failed dryer stays failed
   (same root as F-06-01).
2. **Low** - `shop.ts#maintenanceDue` marks an infrastructure inspection overdue
   with the year-blind `asset.dueDay < clock.day`, while
   `infrastructure-service.ts#infrastructureOverdueDays` uses absolute days and
   the last inspection year. The two reads can disagree across a year boundary.
3. **Low** - `powerAvailable` treats an absent power seam as available and a
   live grid as fully available; installed automation load is only compared
   during an outage. That is correct for the grid case but means an oversized
   automation load is invisible until the outage.

## Coverage caveats

Runtime not re-probed.
