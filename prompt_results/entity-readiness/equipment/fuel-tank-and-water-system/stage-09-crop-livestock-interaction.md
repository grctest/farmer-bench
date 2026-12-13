# Stage 9 - Crop, livestock and storage interaction

Verdict: **Partially functional** (source-verified). Finding FS-02.

## Claim under test

Fuel and water are inputs to other entities: machines need the tank to plant, harvest and haul; livestock need the water system to drink. A dry tank must actually stop or throttle field work, a frozen water point must cause stock to refuse or lose condition, and `runTick` must carry these into work-order completion and herd detail. The same litre must not be both burned and resold; hauling fuel must reach the delivered grain's cost; an outage must have a specific non-destructive code.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Dry tank stops work | `fuelBurnAgainstReserve` `dry` flag pauses the order in the machinery pass (`machinery-system.ts` 405-470, 470-540); `machineCapabilityVerdict` refuses at reserve | source-verified |
| Frozen water refusal/loss | `waterSystemStatus` supply feeds the herd tick and watering tools (`livestock-tick.ts` 322, `livestock-husbandry.ts` 509, `grazing.ts` 470-496); production factor `1 - freeze*0.9` | source-verified |
| `runTick` carries effects | Night machinery pass and herd tick run in `src/farmbench/engine/tick.ts#runTick` (87) system list | source-verified |
| No double litre | Diesel lots are consumed (inventory debit) when drawn; no resale of burned fuel; fuel lots can only exit through the fuel gate | source-verified |
| Haul fuel cost | Work-order fuel posts use `dieselQuoteCentsPerL` via `postWorkOrderCosts` (`lat.md/machinery-labor.md` 65) | source-verified |
| Specific outage codes | `FUEL_RESERVE_LOW`, `TANK_CAPACITY`, `NO_DRYER_FUEL` (dryer), frozen-water notice, `WATER_SYSTEM_FAILED`-style readout through `failed` | source-verified |

## FS-02 (Medium): a "failed" water system at condition 1-20 still waters stock

Because `waterSystemStatus` fails only at condition <= 0 while the shared threshold is 20, a storm-damaged water system at condition 10 continues to supply water (scaled only by freeze and pump factor), so livestock do not refuse and lose no condition. The advertised failure consequence starts 20 points later than every other structure consumer.

Fix: `failed = !structureProvidesService(structure) || pumpServiceFactor <= 0`, or scale supply by `condition/100`. Positive regression: condition 10 gives zero supply and a refusal code. Negative: condition 50 supplies.

## Notes

- The dry-tank pause and frozen-water production factor are real state effects, not labels.
