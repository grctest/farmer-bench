# Same-mode resistance and sprayer changeover

Source of intent: `lat.md/precision-agronomy.md` (Pest pressure, resistance trajectory, beneficial insects), `lat.md/compliance-trade.md` (Sprayer hygiene), `lat.md/crop-operations.md` (spray coverage efficacy).

## What the docs promise

- Same-mode resistance accumulates and degrades efficacy until the label gate stops further same-mode spraying.
- A sprayer that changes product class without a cleanout is blocked (or must be overridden).
- Cleanout has a real cost (labour, water, disposal).

## Same-mode resistance — measured (`pure-probe` + `runtime-probed`)

`src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`:

| Full-rate same-mode streak | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `resistanceFactorAfterSpray` | 0 | 0 | 0.1 | 0.2 | 0.3 | 0.4 | 0.5 | 0.6 | 0.7 | 0.8 | 0.9 | 1 |

- `RESISTANCE_SAME_MODE_TRIP` is 2; the trip fires on the third consecutive same-mode pass.
- Under-dosing adds +0.15 and an incompatible tank mix adds +0.05 to the result.
- `fieldMoaResistance` (live, `agronomy.ts`) reads completed spray work orders and ignores the hypothetical projection: it folds `resistanceFactorAfterSpray` over the mode's passes (`streak` = trailing same-mode count), so repeated same-mode passes grow monotonically toward the 0.9 gate. A 1 L/ac under-dose against the 2.5 L/ac broadleaf label measured 0.15 → 0.4 → 0.75 → 1.0 over four passes.
- `projectResistanceTrajectory` (4 seasons, seasonal uses 1 vs 2) returns `[0, 0.1, 0.3, 0.6]` and `[0.1, 0.6, 1, 1]`. **This helper has no live caller**; the live sim uses `fieldMoaResistance` off completed work orders. It is a hypothetical what-if only.
- The spray booking gate is `sprayThresholdBlock` + `RESISTANCE_SPRAY_GATE` (0.9): at resistance 1 with a fresh scouting window, `spray_field` returns `RESISTANCE_LIMIT` and refuses booking (runtime-probed with a synthetic state).
- `fieldPestQuality` after a spray (runtime-probed via helper) degrades with resistance: resistance 0 → quality 0.98; 0.15 → 0.9425; 0.4 → 0.88; 0.75 → 0.855; 1 → 0.855. So repeated same-mode spraying does reduce the quality outcome, as designed.

## Changeover and cleanout — measured (`pure-probe`)

`src/farmbench/engine/sprayer-hygiene.ts`:

- `PRODUCT_MODE` maps each product class (herbicide / insecticide / fungicide); a change to a different class without a cleanout returns `changeoverReason = 'UNCLEANED_CHANGEOVER'`.
- `createSprayWorkOrder` (registry) blocks a spray order that changes class on a registered sprayer unless `uncleanOverride` is supplied; the override is recorded.
- `cleanSprayer` charges a flat `CLEANOUT_COST_CENTS` of 4,000 c and clears residue. It does **not** consume labour hours or water even though `CLEANOUT_LABOUR_HOURS` (0.5) and `CLEANOUT_WATER_LITRES` (200) are defined in the same file and unreferenced. That is finding F-06.
- `manage_sprayer` (tool) exposes `action: clean`, `action: dispose_rinsate`, `action: register`, `action: notify_pollinators`. The hygiene seam only activates after a machine is registered (`registerSprayer`); a run that never registers a sprayer has `sprayerHygiene === undefined` and sees no changeover gate at all. This is documented (the hygiene seam is optional), but it is the switch that makes the entire hygiene path opt-in.

## Zoned-path resistance split — defect F-01 / F-02

The default seed-1 field is zoned (2 zones). `spray_field` on it creates a zoned work order; at completion the zoned branch (`crop-zone-commit.ts` ~line 1897 → `applySprayToZones`) writes only zone-level `resistanceByMoa`, `sprayRateByProduct`, `phaseUntilDay` and `reiUntilTick` on the zone plot, and returns without calling `applySprayWorkOrderCore`.

Measured consequence (seed 1, day 14, 40 ac, 1 L/ac):

| Field state after one completed spray | Unzoned control | Zoned default |
|---|---|---|
| `field.rei` | `{untilTick: 55}` | **undefined** |
| `field.plantBackAppliedDay` | 14 | **undefined** |
| `field.sprayApplications` | 2 | **undefined** |
| `field.sprayRateByProduct` | `{'herbicide-broadleaf': 1.15}` | **undefined** |
| `field.herbicideCarryover` | 0.2125 | **0** (no carryover) |
| `field.sprayDamage` / `weedSeedbank` | updated | **not updated** |
| chemical consumed | 46 L | **2 L** |
| sprayer residue / contamination | recorded | **none** |
| drift complaint | raised | **none** |
| compliance violations at completion | set | **none** |

Field-level `fieldMoaResistance` still grows on the zoned path because it reads completed work orders and their `effectData`; the zone plots will also accumulate their own `resistanceByMoa`, producing two parallel resistance authorities that are not reconciled. The live field-level resistance still eventually blocks booking at 0.9, so same-mode resistance is not fully bypassed — but the REI, plant-back, drift, residue and rate-cap legs are.
