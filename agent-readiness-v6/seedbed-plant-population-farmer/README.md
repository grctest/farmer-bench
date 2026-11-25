# Seedbed and plant-population farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, runtime probe, or CLI command was executed.

## Technical support (source-verified)

Source-verified: `get_field_status`, `get_soil_status`/`get_soil_report`, `get_replant_advice`, `get_seed_population_guide` and `plant_field` are registered and reach real handlers. Planting persists depth, target population, downforce, plate/meter, tender cleanout, weight, tyre pressure and traffic-lane values on the work-order effect; `applyCropWorkOrderCompletion` consumes them through `plantingSeedbedFactor`, `plateMeterEstablishmentFactor`, `downForceEstablishmentFactor`, `yieldPotential` and `compactionUplift`, and `createCropStand` stores the resulting stand. Frost-kill and crusting stress reach `createAgronomySystem` through `cropWeatherStress`, and `growingCropValueCents` reaches NAV. Two gaps remain: the seedbed downforce settlement receives static texture saturation instead of live water-filled pore space, so the wet-soil penalty is unreachable; and replant-feasibility advice uses a different GDD multiplier than the replant gate. Technical support is partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed. Seed, machine/operator time, fuel/wear, establishment loss, replant, yield and NAV were traced but not measured; neither seed 1 nor the generic reference year proves even-emergence profitability.

## Scope

The stand-establishment specialist persona: population setting, seedbed/downforce setup, planting settlement, early stand threats, stand valuation and profit, traced over a 365-day horizon. Variety choice, fertility, pest control and marketing are out of scope except where an establishment decision directly changes them. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; non-test design and implementation-map docs plus README/CHANGELOG read; traced registry assembly, schema export/validation, dispatcher gating, handlers, work-order booking/activation, Night stress/settlement, observation, scoring and invariants. Searched callers of every named helper. Prior reports consulted only after current-source analysis. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed** claim.

## Severity counts

Critical 0; High 0; Medium 2; Low 0. Re-check live source because a concurrent A1–A16 remediation wave may have closed a mapped item.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Populations | [stage-2-populations.md](stage-2-populations.md) | Partially functional |
| 3 | Seedbed and downforce | [stage-3-seedbed-and-downforce.md](stage-3-seedbed-and-downforce.md) | Partially functional |
| 4 | Planting settlement | [stage-4-planting-settlement.md](stage-4-planting-settlement.md) | Partially functional |
| 5 | Early threats | [stage-5-early-threats.md](stage-5-early-threats.md) | Partially functional |
| 6 | Stand value | [stage-6-stand-value.md](stage-6-stand-value.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **M-57-1 (Medium):** `plantingSeedbedFactor` is given `field.soil.saturation` (static texture value 0.24–0.51) instead of dynamic water-filled pore space, so `downForceEstablishmentFactor`'s wet-soil branch (`saturation > 0.85`) never fires for any catalog soil.
- **M-57-2 (Medium):** `get_replant_advice` computes `remainingSeasonGdd` at 12/day while `createPlantingWorkOrder` uses 15/day, so advice can call a replant infeasible when the gate prices it as feasible (or vice versa).

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
