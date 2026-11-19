# 10 — Water operations: frost nights, stock water, pivot upkeep, controlled drainage

**Priority: P1** · Merged from: gaps_c/05 + gaps_b/04 (minus nozzle wear, regulatory permits, and produce-water testing)

Water rights, irrigation physics, frost gates, and winterisation deadlines exist. Missing
is the *operational* side: arming frost protection the evening before a freeze night,
keeping livestock water clean and unfrozen, servicing the pivot and pump, and actively
managing drainage outlets across dry and wet spells. Per the combined-plan exclusions,
per-nozzle wear state and water-testing-for-produce-food-safety are out; condition stays
coarse and water quality only matters where animals drink it.

## Why it matters

Frost-night inaction kills buds that the orchard dormancy/pruning work was meant to
protect — a 02:00 decision with energy and labor costs. Drinking-water failure is a fast
welfare/mortality trigger. A failed pivot during a dry stage quietly converts into the
existing water-stress yield loss. Controlled drainage is a rare two-sided lever (hold
water in a dry year, release it in a wet one).

## What exists today (do not rebuild)

- Water rights with annual cap, well flow, energy cost; stage-weighted demand; irrigation
  windows; pivot uniformity; variable-rate irrigation; fertigation scheduling; sensor
  advice (`lat.md/land-water.md` §Water rights, §Irrigation timing, §Farm utilities).
- Frost planting gates, `frostProtectionOutcome`, winterisation deadline and burst-pipe
  bill (`lat.md/land-water.md` §Irrigation hazards and frost).
- Tile drainage, effective drainage coefficient, blowouts, trafficability gain
  (`lat.md/land-water.md` §Drainage).
- `waterFreezeFraction` in livestock reserves; thirst tiers
  (`lat.md/livestock-systems.md` §Nutrition and growth).
- Infrastructure assets include wells/pumps with failure blocking `irrigate_field`;
  power outages (`lat.md/land-water.md` §Farm utilities).
- Protected-structure frost buffer (doc 09 deepens the in-structure side).

## What to build

### Frost-night response

- Evening-armed night operations: `arm_frost_protection` (wind machine/frost fan,
  overhead-irrigation frost pass, row-cover deployment) is a phase-gated Evening decision;
  the non-interactive Night tick executes it against the actual seeded minimum, charging
  labor call-out (urgency premium) and energy/fuel. This respects the phase clock — Night
  has zero interactive rounds, so protection must be armed, not improvised.
- An optional `frost_watch` automation rule kind (the `irrigation_timer` precedent)
  proposes arming when the forecast dips below a threshold — the agent still decides.
- Outcome flows through the existing `frostProtectionOutcome` cap; bud-stage exposure comes
  from the perennial dormancy windows.

### Livestock water care

- Trough rounds as roster/chore duties (doc 04's roster materializes them): cleanliness
  and algae lower intake through the existing reserve/thirst paths; a float-valve or
  heater repair chore; winter freeze rounds extending `waterFreezeFraction` with a
  broken-heater failure mode.
- Stock-well quality test (nitrate/TDS-class, coarse): a paid lab test with turnaround
  (doc 06's shared latency rule); an out-of-range result lowers intake/gain through the
  existing nutrition surfaces — animal performance, not produce food safety.
- Emergency water hauling as a priced chore when a pump fails.

### Pivot and pump upkeep

- Coarse system condition (`conditionPct`) with a `service_irrigation` action (cost, days)
  and a seeded failure roll reducing effective delivered water through the existing
  `wellCapacityMm` / `pivotUniformityFactor` factors — no per-nozzle state (excluded).
- Leak-patrol and pivot speed/depth setting as low-cost chores; a failed system is visible
  *before* the crop is lost through alerts, not after.

### Controlled drainage

- `set_drainage_outlet` (mode `free|controlled`, outlet height) on tiled fields: controlled
  mode raises the effective water table in dry spells and is released before wet ones,
  changing `effectiveDrainageCoefficientMmPerDay`, trafficability, and downstream nutrient
  loss deterministically.
- An outlet-inspection chore (sediment/rodent blockage) whose neglect reverts the outlet
  to free mode — a small standing duty on the roster.

### Drought triggers (seasonal, not multi-year)

`plan_drought_response`: the agent records in-season priorities and thresholds (which
fields get scarce water, when to buy feed vs cull — linking to doc 01's feed budget).
The stewardship report scores whether the agent followed its own triggers. Explicitly
*not* multi-year water planning (excluded).

### Tools

`arm_frost_protection`, `log_trough_round`, `repair_water_system`, `test_stock_water`,
`service_irrigation`, `set_drainage_outlet`, `plan_drought_response`,
`get_water_operations_status`.

### Prevention payoff (revision addendum, doc 15 rule 25)

- Primary mechanism: **short feedback loop**. A missed frost night kills buds the same night;
  a failed trough heater drives welfare/mortality within days; a failed pivot reduces
  delivered water through the existing water-stress yield path within the crop stage.
- Secondary: water-use efficiency and frost-response timeliness in the stewardship/conduct
  report, with a multi-night frost scenario so arming decisions recur inside one season.

## Out of scope here

Canal/ditch surface-water ordering (regional; skip unless a scenario wants it);
time-of-use tariff scheduling (minor — the energy cost already prices pumping);
irrigation and stormwater permits, well-registration paperwork (regulatory, excluded);
produce-wash water testing (excluded with food safety).

## First slice

1. Frost arming on one orchard block with energy/call-out cost and a seeded freeze night.
2. One trough-round duty with cleanliness and freeze effects; one stock-water test.
3. Pivot condition with a failure roll and a service action.
4. Controlled drainage on one tiled field with a dry/wet season decision.

## Agent test

"Three frost-risk nights on apples at pink bud: one wind machine, limited crew, pond
   low. Choose which nights to arm, roster the call-outs, log the energy, and show the
   bud-survival vs cost tradeoff. Meanwhile the stock trough heater fails on the coldest
   night — the roster catches it or the cattle don't."

## Acceptance criteria

- Absent seams: irrigation, drainage, and livestock-water behavior unchanged; standard
  hashes unchanged.
- A failed pivot/pump reduces effective water and is observable before yield loss.
- Frost protection is armed-only (Evening) and settles at Night deterministically.
- Controlled drainage changes the drainage coefficient and trafficability deterministically.
- Water-right accounting still balances exactly — the annual cap is never perturbed.
- Invariants reject impossible flows, negative volumes, and orphaned test records.
- **Benchmark discrimination (doc 15 rule 26):** a persona or ablation shows the preventive
  decision beats passive play in expectation over the seed set, reported beside NAV.

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/land-water.md` §Irrigation hazards and frost | `frostProtectionOutcome` cap and winterisation precedent |
| `lat.md/land-water.md` §Drainage | Coefficient, trafficability, inspection surfaces |
| `lat.md/land-water.md` §Farm utilities | Well/pump failures, power seam |
| `lat.md/livestock-systems.md` §Nutrition and growth | Freeze fraction and thirst tiers to extend |
| `lat.md/crops.md` §Orchard and perennial husbandry | Bud-stage windows that frost nights protect |
| `lat.md/scheduler.md` §Standing night automations | `frost_watch` rule precedent |

**Absence check**: `rg '(armFrost|frostWatch|troughRound|controlledDrainage|drainageOutlet)' src` → no hits; re-run before implementation.
