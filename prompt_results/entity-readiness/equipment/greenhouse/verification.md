# Verification — greenhouse seam / protected structures (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Claims labelled by evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Seam is `field.greenhouseClimate`, not a structure | `greenhouse-climate.ts:90-118`; `registry/greenhouse.ts:38` | source-verified | PASS |
| Exactly one provider-visible tool | `registry/greenhouse.ts:38-241` | source-verified | PASS (G2-04 documented) |
| Enable prerequisite / duplicate guard | `greenhouse-climate.ts:97-102` | source-verified | PARTIAL (G2-01) |
| Setpoints drive night + disease from state | `greenhouse-climate.ts:313`, `registry/greenhouse.ts:87-109` | source-verified | PASS |
| Night advance live caller | `labor-system.ts:698` | source-verified | PASS (resolved) |
| Two disease factors | `greenhouse-climate.ts:196,215,246`; `agronomy.ts:1156`; `registry/greenhouse.ts:206` | source-verified | PARTIAL (G2-02) |
| Scout / beneficial compatibility | `registry/greenhouse.ts:110-185` | source-verified | PASS |
| Fault / service path | `registry/greenhouse.ts:72-86,214-223` | source-verified | PASS |
| Disposal seam | `greenhouse-climate.ts:128`; `protected-cultivation.ts:172` | source-verified | PASS (resolved) |
| Storm / flood | `infrastructure-assets.ts:1001,1320` | source-verified | PASS |
| Repair tool alias | `machinery-repair.ts:572`; `registry/machinery.ts:1547` | source-verified | PARTIAL (G2-03) |
| Resale / auction / NAV | `machinery.ts:400,477,1560`; `scoring.ts` | source-verified | PASS |

## Evidence classes
- **source-verified** — current `src/` during this re-run.
- **committed-artifact** — catalog/reference JSON values, dated only.
- **historical** — prior finding IDs / stale status only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no greenhouse profitability claim; no runtime disease/night measurement; no reference/seed inference.

## Now-fixed items (verified against current source)
1. **Dormant disease/IPM seam** — `advanceGreenhouseNight` live (`labor-system.ts:698`), settlement via `agronomy.ts:1156`.
2. **Disposal seam** — `disableGreenhouseClimate:128` → `clearProtectedStructureSeams`.
3. **Status disease factor upgraded** — `registry/greenhouse.ts:206` weather-blended (narrowed to G2-02).

## Still-open claims (re-verified, not inherited)
G2-01, G2-02, G2-03, G2-04 reproduce against current source.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` (Night climate authority)
- `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR` (protected flood authority)
- Resolved-symbol check: `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight has a live Night caller (src/farmbench/engine/labor-system.ts); disableGreenhouseClimate clears the seam`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
