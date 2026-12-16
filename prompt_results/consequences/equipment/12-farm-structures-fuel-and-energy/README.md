# Consequence audit - farm structures, fuel and energy

Source-first audit of decayed, storm-damaged, flooded, leaking, unfueled or
powerless fixed farm assets.

## Scope

Opening `scenario.ts#STRUCTURES`: `barn` (2,000 sq ft, condition 70, 2,500,000c),
`machine_shed` (3,000 sq ft, 70, 2,000,000c), `grain_bin_hopper` (1,000 bu, 70,
800,000c), `fuel_tank` (2,000 L, 80, 300,000c), `water_system` (1 farmstead, 70,
500,000c), `perimeter_fence` (40 ac, 60, 400,000c). Protected cultivation kinds
`greenhouse`/`high_tunnel`/`nursery`/`cold_frame` (`PROTECTED_STRUCTURES`);
energy assets solar/wind/digester/generator.

Opening diesel lot `L-001` is summer grade, zero contamination, clean
(`scenario.ts#OPENING_DIESEL_LOT`).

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

- Technical support: strong. Structures carry condition/resale, weather and
  flood damage with caps, sandbag protection, 30-day wear, failed-barn capacity
  loss, failed-bin spoilage and NAV write-downs; fuel lots carry grade and
  contamination through a seven-way outlet gate; tank leaks and incidents price
  containment/cleanup once; power outages stop automation with generator
  backup, reserve alerts and load shedding.
- The material defect is a split authority for yard-tank leak litres.

## Top findings

1. **Medium** - the yard-tank Night draw uses `machinery.ts#fuelTankLeakLitres`
   (`(100-cond)/100 x 2 L`, floored) while the cash settlement uses
   `fuel-pricing.ts#tankLeakLossLitres` (`(40-cond) x 2 L`). At condition 20 the
   tank loses 1 L but the farm is billed containment+cleanup for 40 L
   (82,000c); above condition 40 the draw continues while the bill is zero.
2. **Medium** - one flood `sandbag` playbook action (2,500c) sets
   `floodProtected` on every structure at once; protection is not per asset.
3. **Low** - the leak draw floors fractional litres, so at high condition a
   real (sub-litre) weep silently disappears with no notice.

## Coverage caveats

Runtime not re-probed.
