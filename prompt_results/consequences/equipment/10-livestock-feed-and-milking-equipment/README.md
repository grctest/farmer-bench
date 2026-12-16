# Consequence audit - livestock feed and milking equipment

Source-first audit of neglected, delayed, misconfigured, contaminated, broken or
unsafely operated TMR mixing, milking parlor and bulk milk tank assets.

## Scope

- `tmr_mixer` - specialist, tractor mount, 75 hp, 5 L/h, 7-day lead,
  3,500,000c / 1,800,000c used / 78,000c lease.
- `milking_parlor` - specialist, self-propelled, 6 stalls, 28-day lead,
  9,000,000c / 4,500,000c / 200,000c.
- `bulk_tank` - specialist, self-propelled, 2,000 L, 14-day lead,
  2,200,000c / 1,100,000c / 50,000c.
- All three are absent from `starting_fleet`. The opening herd `H-001` is a
  layer flock; a dairy herd must be bought (`dairy-operations.ts#dairyBootstrapPath`).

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

- Technical support: strong for tank temperature physics, graded dump share,
  SCC pricing, mastitis pressure, missed milking, TMR mix gates and calibration
  debits, parlor crew hours, lay-up and repair.
- Gaps: the published dairy bootstrap text contradicts the mixer tool, and the
  whole chain is capital-gated.

## Top findings

1. **Medium** - `dairyBootstrapPath` step 4 says "Mix the TMR ration from
   purchased feed; no catalog mixer required", but the `mix_tmr` handler refuses
   without a delivered, serviceable `tmr_mixer` wagon.
2. **Medium** - the three assets plus a dairy herd plus a 150 hp tractor are all
   required before the first milking; the 28-day parlor lead dominates.
3. **Low** - the tank's cooler capacity is ambient-temperature dependent
   (`servicedCoolerCapacityCPerTick(ambientC)`) and the unserviced tank keeps a
   reduced capacity; the dump gate is shown before the loss rather than after.

## Coverage caveats

Runtime not re-probed. Dairy bootstrap was not executed.
