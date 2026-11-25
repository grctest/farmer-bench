# Stage 4 — Tending

## Intent

The agent must scout, respond to pest/disease pressure, obey labels and REI, use suitable weather windows, manage water, choose tillage and maintain rotation/cover-crop practices. Design references: `lat.md/precision-agronomy#Scouting`, `lat.md/compliance-trade#Application label checks`, `lat.md/weather#Work windows`, `lat.md/land-water#Water operations`, and `lat.md/crops#Tillage strategy and field plans`.

## Surface assessment

| Capability | Exposed | Reachable | Functional | Evidence |
|---|---:|---:|---:|---|
| `scout_field` | Yes | Yes | Standard yes; realism no | Standard probe returned weeds/insects/disease, quality and treatment advice. |
| `spray_field` | Yes | Yes | Standard yes | Runtime order completed; source traces label, REI, drift, resistance and residue. |
| `soil_test` | Yes | Yes | Yes | Source-verifiable paid test, delayed result and nitrate credit. |
| Weather/work-window reads | Yes | Yes | Yes | Source gates spray/harvest on smoke, lightning and trafficability. |
| `irrigate_field` | Yes | Yes | Yes, capacity-bounded | Runtime orders completed or returned `WELL_CAPACITY_EXCEEDED` with remaining capacity. |
| `manage_water_ops` | Yes | Yes | Source-verified | Frost arms resolve at Night; pivot/outlet actions mutate state. |
| `set_tillage_system` | Yes | Yes | Yes | Runtime `no_till` mutation; source applies residue/compaction/fuel effects. |
| Cover crops / intercrop / rotation | Yes | Yes | Source-verified | Planting, termination N credit and zone history are wired. |
| Farm/crop plan amendments | Yes | Yes | Source-verified | Prior v3 crash remains fixed. |

## What works in standard

**Runtime-probed.** `scout_field` returned observed weeds, insects, disease, pest quality, expected loss, resistance and irrigation-window advice. A follow-up `spray_field` order completed and consumed crop-protection inventory. `set_tillage_system` recorded `no_till`. A purchased water right was visible through `get_water_status`; irrigation work orders completed when capacity allowed and returned an actionable remaining-capacity rejection when 25 mm exceeded the current well window.

**Source-verified.** `createSprayWorkOrder` validates product/unit, inventory, tank mixes, setup bounds, expiry, label blocks and zone scope (`src/farmbench/tools/registry-work-orders.ts:887`). `applySprayWorkOrder` consumes inventory, updates REI/plant-back/resistance/seedbank, applies drift and stop-rule costs, and records sprayer residue (`src/farmbench/engine/crop-operations.ts:867`). `operatorQualifiedForOperation` enforces hired-hand spray certifications (`src/farmbench/engine/scheduler/index.ts:218`). Work-window gates run before order creation (`src/farmbench/tools/registry-work-orders.ts:213`).

`manage_water_ops` registers frost, trough, heater, pivot, outlet and block actions (`src/farmbench/tools/registry/water-operations.ts:27`). Owner-only farms still run night domains through `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:542`). Tillage policy changes residue, compaction, erosion and fuel behavior (`lat.md/crops#Tillage strategy and field plans`).

## Broken: realism scouting cannot see the crop

### V5-06 — High — NEW — zone stands return `NO_CROP`

`scout_field` reads `field.cropStand` and returns `NO_CROP` when it is absent (`src/farmbench/tools/registry/field-work.ts:410`). Realism stores the stand on `field.zones[].cropStand`; the field-level stand remains null. Both whole-field and zone-scoped scouting therefore fail.

**Runtime-probed.** After a successful realism zone plant, both calls returned:

```json
{"code":"NO_CROP","reason":"nothing to scout on bare ground"}
```

`get_field_status` and `get_zone_detail` also omit stage, so the agent cannot discover maturity or pressure through the normal reads.

**Fix.** Resolve the target zone stand before the no-crop check. For whole-field scouting, aggregate zone pressure with explicit zone rows and uncertainty. Stamp `lastScoutedYearIndex/Day` on the zone and use it in spray efficacy. Add realism scouting/spray tests.

## Economics and calibration limits

Irrigation is not a no-op: settlement writes water use, energy cost and both irrigation date fields. However, capacity is enforced per current well window, so a 25 mm request can be rejected with only a few millimetres remaining. A correct agent must read capacity and split passes; the current tool result supports that recovery.

Pest helpers documented as pure advisory models remain advisory. The live path is field pressure, scouting, completed sprays, resistance and harvest quality. This is sufficient for a crop-only season but is not a complete disease epidemiology simulation.

## Verdict

**Standard tending is functional; realism tending is not discoverable end-to-end.** Label/REI and weather gates are real, not notice-only, but the zone crop must be made visible to scouting and status readers before realism can be considered playable.
