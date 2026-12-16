# Consequence audit - root and specialty harvest

Source-first audit of misconfigured, delayed, weather-exposed, contaminated or
broken root and specialty harvest equipment.

## Scope

- `potato_harvester_2row` - specialist, tractor mount, 150 hp, 1.8 m, 2 ac/h,
  scope `potato`, 35-day lead, 6,800,000c. Not opening.
- `beet_defoliator_lifter` - specialist, tractor mount, 200 hp, 3 m, 2.5 ac/h,
  scope `sugar_beet`, 42-day lead, 8,500,000c. Not opening.
- `flower_cutter` - mower, tractor mount, 55 hp, 2.4 m, 2.5 ac/h,
  `harvest` + `cut_flowers`, scope `cut_flowers`/`sunflower_flowers`, 7-day lead,
  850,000c. Not opening.
- Coupling: tractors (opening max 150 hp), root cellar/cooler, florist demand,
  `potato_planter_4row` (audited in prompt 02).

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
| Horizon | 365 days; 730 for cellar/cooler carryover |

## Evidence classes

source-verified (all), committed-artifact (reference baseline), runtime-probed
(none), historical (none).

## Overall verdict

**Partially functional.**

- Technical support: strong for scope refusal (flower cutter required for
  ornamental cuts, grain header refused), root quality (cure, blight, sugar
  grade, clamp condition, frost exposure cap, holding-window alerts), flower
  cold chain (cooler required, capacity gate, vase-life decay), stone/bruise
  dockage and long lead-time repair debt.
- Economic result: specialist capital is heavy; the beet chain is doubly gated.

## Top findings

1. **Medium** - the beet lifter requires 200 hp, but no opening tractor exceeds
   150 hp. Reaching beet harvest requires both the 42-day lifter and the
   21-day 300 hp tractor (16,000,000c), so the chain is gated twice and the
   specialist can sit idle without a capable power unit.
2. **Medium** - all three specialists are non-opening, and the 35/42-day
   acquisition leads mean a mid-season purchase cannot relieve an in-season
   breakdown window (parts lead adds further downtime).
3. **Low** - root frost loss is capped at 5% per exposure, so repeated exposure
   calls each cap separately; whether that matches a real cold night depends on
   how often `applyRootFrostExposure` runs (once per Night pass).

## Coverage caveats

Runtime not re-probed. The flower cutter is confirmed present in the catalog.
