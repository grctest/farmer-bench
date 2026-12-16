# Consequence audit - combines and headers

Source-first audit of neglected, delayed, misconfigured, contaminated, broken
or unsafe grain harvest equipment.

## Scope

- `combine_class7` - used class 7, T1, `harvest`/`unload_grain`/`transport_machine`,
  4 ac/h, 32 L/h, 350 bu grain tank, 500 L fuel. Opening fleet, condition 60 / 4,100 h.
- `combine_class9` - T2, 7 ac/h, 45 L/h, 420 bu, 700 L, 35-day lead. Not opening.
- `grain_header_20ft` - header, combine mount, 6.1 m, 8 kph, scope soybean,
  winter_wheat, oats, barley, canola, dry_bean. Opening, condition 60.
- `corn_header_8row` - header, combine mount, 6.1 m, 8 kph, scope corn,
  corn_early, sorghum, sunflower. Opening, condition 60.
- Coupling: `grain_truck_25t` (opening), grain storage lots, dryer.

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
| Horizon | 365 days; 730 for stored-lot memory |

## Evidence classes

source-verified (all), committed-artifact (reference baseline), runtime-probed
(none), historical (none).

## Overall verdict

**Partially functional.**

- Technical support: strong for the harvest path itself - header/crop
  compatibility, mismatch override with priced loss, combine settings loss and
  cracked-grain dockage, rock ingestion repair + downtime, stone damage,
  sprout damage, moisture loss, header breakage curve, fire/spill.
- The material gap is the opening combine's missing grain-tank seam.

## Top findings

1. **Medium** - the opening `combine_class7` is built by `scenario.ts` without
   `grainTankCapacityBu`, while purchased combines get it from the catalog.
   `unload_grain` therefore refuses the opening combine ("machine has no grain
   tank") and `GRAIN_TANK_FULL` never gates it - the documented 350 bu tank /
   unload chain is unreachable on the opening fleet.
2. **Low** - rock ingestion charges the same 25,000-cent repair for stone load
   1 and 3 (the binary `rockPresent` ignores magnitude), while stone damage at
   harvest is magnitude-sensitive.
3. **Low** - a header that is grounded pauses an order only when it is the
   explicitly resolved harvest header; a header attached through
   `machine.headerId` is resolved, but a header with no fleet record is skipped
   (catalog row only).

## Coverage caveats

Runtime not re-probed. Class 9 combine is acquisition-gated (35-day lead).
