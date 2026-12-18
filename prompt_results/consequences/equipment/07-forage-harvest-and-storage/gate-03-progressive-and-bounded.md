# Gate 3 - Progressive and bounded

**Gate question:** do wither, rain loss, heating/rot, feed decline, wear, fuel and debt worsen under explicit clamps and integer quantities?

**Verdict: Supported.**

Run identity: seed 1, ruleset `realism_v1`, standard opening, observability full, perturbation baseline, difficulty standard, stance pragmatist, 365 days (730 multi-season). Runtime not re-probed.

## Consequence record

| Process | Public tool/action + schema | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state | Observation/alert | Recovery | Buyer/disposal gate | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Windrow drying/rewetting | `manage_forage` mow/rake/bale | Windrow exists | `advanceCuring` | Moisture `clamp(12,90, moisture - drying + 9*rained)`; quality floor 35, -6 per rain day, -1 when >30% | Labor Night pass | Windrow moisture/quality/rainHits | Status band + advice; rain alert | Bale/salvage | Rain price factor | Lot value | `forage.ts#cureWindrowDay` | source-verified |
| Delay price decay | Bale | Windrow | `foragePriceFactor` | 1.08 at day 0, -0.015/day, floor 0.75; x0.85 if rained | Completion | Lot `foragePriceFactor` | Status price factors | Bale sooner | Sale price | Lot value | `harvest.ts#foragePriceFactor` | source-verified |
| Storage rot | Night | Live lot | `advanceForageNight` | Daily loss `floor(trackedKg * monthlyLoss/100/30 * moistureMult)`; moisture >22 lifts x1.6; quality -1 on a loss roll, floor 30 | Labor Night pass | Lot kg/quality | Status lots; quality drives sale | Sell/move (move unavailable) | Sale quote | Inventory value; **no ledger post** (F-07-06) | `forage.ts:795-906` | source-verified |
| Stored-quality aging | Night | `storageQuality` with stored day | `advanceStoredCropQuality` | `targetLoss = clamp(1-(1-monthly)^(elapsed/30),0,0.95)`; grade to US No.2/sample at 5%/12%; forage owned by forage pass for quantity | Agronomy Night pass | `storageLossPct`, grade | Sale/gate reads | Sell | Sale quote | NAV via lot value | `crop-quality.ts:1376-1408` | source-verified |
| Combustion | Night | `combustionRiskPct > 0` | `advanceForageNight` | Per Night `burnedKg <= floor(lot.kg * min(0.2, 0.02+risk/400))`, also capped by held kg; balanced loss posting | Labor Night pass | Lot kg, ledger | `FORAGE_COMBUSTION` notice | Sell/test | Sale gate | `losses`/`inventory` | `forage.ts:827-890` | source-verified |
| Machine wear | Active order | Bound unit | `applyMachineWear` | `wearPoints = min(5, hours*wearFactor*0.1*weather*(1+overload))`; engine hours accrue | Machinery tick | Condition, hours, resale | Service due | Repair/service | Resale | NAV resale | `machinery.ts#applyMachineWear` | source-verified |
| Weather wear | Active order | Field soil/weather | `weatherWearMultiplier` | x2.5 mud, x1.6 frozen, x1.5 forced traffic | Machinery tick | `mudWorkHours`, `weatherWearDeltaPct` | Notice | Plan window | Resale | NAV | `machinery.ts#weatherWearMultiplier` | source-verified |
| Breakdown | Active order | Bound unit | `breakdownHazard` + `machineBreakdownProbability` | `min(0.25, 0.01+0.15*conditionFactor*hoursFactor)`; neglect and cold uplift cap 0.6 | Machinery tick | outOfService, repair quote | Pause + notices | Repair | None | Repair ledger | `machinery.ts#breakdownHazard`; `machinery-system.ts:423-437` | source-verified |
| Fuel burn | Active order | Power unit with tank | `machineFuelBurnL`, `fuelBurnAgainstReserve` | `hours*rate*(1+uplifts)`, 2-dp; reserve floor 5 L; dry stalls order | Machinery tick | Tank litres | Low reserve alert | Refuel | None | Diesel inventory/cash | `machinery.ts#machineFuelBurnL`, `#fuelBurnAgainstReserve` | source-verified |
| Cold exposure | Night | Unstored machine in fuel regime or winter-eligible implement | `applyMachineColdExposure` | `min(8, severity*(4+risk*16))`, damped by exposure count, cap 6 nights/machine-year | Machinery Night pass | Condition, cold stamps | `MACHINE_COLD_EXPOSURE` | Lay up | Resale | NAV | `machinery.ts#machineColdExposureLossPct`; `machinery-system.ts:2572-2677` | source-verified |
| Drought wither | Night | Pasture acres > 0 and drought event/regime | `witherGrazedForage` | `round(standing*(1-0.02)*1000)/1000` per day | Labor Night pass | Field `forageKgHa` | Field status | Graze elsewhere | None | Pasture value | `forage.ts#DROUGHT_WITHER_SHARE_PER_DAY` | source-verified |
| Deferred upkeep debt | Night | Neglected asset | `applyUpkeepDeferredAccrual` | Time-weighted points x 100c/point-week; asset haircut to 30% | Finance Night pass | Debt, haircut | Upkeep alerts | `complete_upkeep` | Resale | NAV/ledger | `upkeep.ts` (per `lat.md/machinery-labor.md`) | committed-artifact |

Every quantity above is integer kg/cents or a bounded multiplier; every risk is a probability with a published cap. No path is unbounded.

## Per-asset decisions

- **Baler:** wear, breakdown, rot and combustion are progressive and bounded. A wet bale can lose up to 20% of its current mass per Night; storage rot is bounded by monthly bands and a 30 quality floor.
- **Forage cutter:** windrow quality is bounded at 35; mower calibration loss is capped at 8 (%); price factor floor 0.75 x rain 0.85.
- **Roller:** per-pass yield legs are +2.5%/-3% with single-use stamps, so repeated passes cannot double-dip.
- **Mulcher:** residue incorporation is bounded 0.6 base with conditions down to ~0.38 and compaction +0.05/+0.03.

## Notes

Spoilage shrink is progressive but its ledger settlement is missing (F-07-06), which is a gate-9 defect, not a gate-3 defect.
