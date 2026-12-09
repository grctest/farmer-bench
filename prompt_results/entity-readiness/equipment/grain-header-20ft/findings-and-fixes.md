# Findings and fixes - Grain header (20 ft)

Severity-ranked; all locations from the current tree.

## GH-01 - Combine setting windows are a module constant, not persisted configuration

- **Severity:** Medium
- **Location:** src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS (1615); src/farmbench/tools/registry-work-orders.ts (970)
- **What the prompt claims:** `COMBINE_SETTING_WINDOWS` is read from persisted configuration.
- **What the source does:** The windows are a fixed exported constant read directly by validation and loss math; no machine or catalog band is persisted.
- **Why it matters:** A different combine or header cannot publish its own window without a code change, and the agent cannot inspect a persisted band.
- **Exact fix:** Store the window on the combine catalog row/machine and read it in `combineLossFromSettings` and validation.
- **Positive regression scenario:** A machine with a wider concave band accepts a setting the constant would reject.
- **Negative regression scenario:** The default machine keeps the current band.
- **Re-verified:** `COMBINE_SETTING_WINDOWS` is still a module constant (`machinery.ts:1615`) consumed by the loss/validation math at `machinery.ts:1643-1659` and by `registry-work-orders.ts:970`; no persisted per-machine band was found (source-verified).
- **Fix assessment (enhancement pass):** Valid as written.

## GH-02 - Header loss input is settings/order-derived, not a persisted stand condition

- **Severity:** Medium
- **Location:** src/farmbench/engine/machinery-system.ts#applyCombineLoss (1449); src/farmbench/engine/harvest.ts#combineLossFromSettings (355)
- **What the prompt claims:** Weather, trafficability, lodging and stone state reach the loss model.
- **What the source does:** Loss is computed from combine settings plus an order-supplied `lodgingPct`; the pre-commit lodging alert is advisory and the stand condition is not a persisted loss input.
- **Why it matters:** A ruined stand and a perfect one differ mainly through caller/order inputs, so the condition model is thinner than advertised.
- **Exact fix:** Read persisted field stand/stone/lodging state into `combineLossFromSettings` rather than only order fields.
- **Positive regression scenario:** A lodged field loses more bushels than a standing one with identical settings.
- **Negative regression scenario:** A clean field with in-window settings loses only base rotor loss.
- **Re-verified:** `applyCombineLoss` (`machinery-system.ts:1449-1540`) reads machine settings plus `order.effectData`; `combineLossFromSettings` (`harvest.ts:355-413`) takes `lodgingPct` from its input object and has no weather/stone/stand parameter (source-verified).
- **Fix assessment (enhancement pass):** Valid as written.

## [INVALIDATED] GH-03 - Storm damage does not reach stored machine implements

- **Severity:** Medium
- **Location:** src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage (1233); src/farmbench/engine/events.ts (1183)
- **What the prompt claims:** A stored header exposed to storm/flood/freeze should suffer damage, and `applyStructureWeatherDamage` should reach stored implements.
- **What the source does:** The storm path damages structures and infrastructure assets only. Machines (headers) are handled by cold exposure and flood protection, not storm damage.
- **Why it matters:** A shedded header is immune to storm damage, so the advertised winter/storm risk is only partly modelled.
- **Exact fix:** Extend `applyStructureWeatherDamage` to map stored machinery in damaged structures, or state that only cold exposure affects machines.
- **Positive regression scenario:** A storm on a shedded header books a condition write-down and a repair path.
- **Negative regression scenario:** A protected header takes no damage.
- **Invalidation (enhancement pass):** `applyMachineStormDamage` (`infrastructure-assets.ts:1373-1428`) already damages unlaid-up machines (headers included), posting condition/resale write-down and a `MACHINE_STORM_DAMAGE` notice with `repair_machine`; it is called from `events.ts:1190-1195` immediately after `applyStructureWeatherDamage`. A laid-up machine is spared (`:1393`). The original finding inspected only `applyStructureWeatherDamage`. Fix assessment: Already implemented.

## GH-04 (Low, line refs corrected) - Prompt cites `repairStructureToolEntries` for header repair, but it is structure-only

- **Severity:** Low
- **Location:** src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries (588); #repairToolEntries (44)
- **What the prompt claims:** `repairStructureToolEntries` exposes the repair path for the combine-mounted header.
- **What the source does:** `repairStructureToolEntries` filters `repairToolEntries` to the structure entry; the header is repaired by `repair_machine` from the same array.
- **Why it matters:** Documentation drift only: the capability exists under a different symbol.
- **Exact fix:** Update the prompt to cite `repairToolEntries`/`repair_machine`.
- **Positive regression scenario:** n/a.
- **Negative regression scenario:** n/a.
- **Re-verified:** `repairStructureToolEntries` is at `machinery-repair.ts:588-590` (filtering
  `repairToolEntries`, exported at `:44`), confirming it is the structure-only slice
  (source-verified). The earlier 558 citation was stale.
- **Fix assessment (enhancement pass):** Valid as written (documentation-only).

## GH-05 - Cold-season wear multiplier is 4, not the documented 2

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER (line 181); src/farmbench/engine/machinery-system.ts createMachinerySystem wearFactor
- **What the prompt claims:** The prompt states a cold-season wearFactor of 2 against 0.5 in season.
- **What the source does:** The exported authority is `COLD_WEAR_MULTIPLIER = 4`, and the Night wear pass uses `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)`.
- **Why it matters:** The documented wear model is wrong by 2x, so an agent reasoning about winter work underestimates condition loss.
- **Exact fix:** Correct the prompt/lat.md prose to 4, or lower `COLD_WEAR_MULTIPLIER` if 4 is unintended.
- **Positive regression scenario:** A documented cold-weather pass matches the applied multiplier.
- **Negative regression scenario:** n/a (shared constant).
- **Re-verified:** `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`), applied as
  `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)` at `machinery-system.ts:449-451` (source-verified).
  This is a fleet-wide finding shared with the grain-truck report's T25-F04; one constant fix
  resolves both, so do not change it separately per entity.
- **Fix assessment (enhancement pass):** Valid as written; prefer correcting the prose to 4.

## GH-06 - Cold exposure has no hard six-night annual cap

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery-system.ts#applyMachineColdExposure (2534); src/farmbench/engine/machinery.ts#machineColdExposureLossPct (1525)
- **What the prompt claims:** The prompt says exposure is capped at 8% per night and six nights per year.
- **What the source does:** The 8% per-night cap is real, but there is no six-night counter: loss is attenuated by `max(0.1, 1/(1 + exposureCount*0.25))` with a 10% floor, so exposure continues past six nights.
- **Why it matters:** The bound is softer than documented; an unstored unit keeps losing condition across a long freeze.
- **Exact fix:** Either add a six-night annual guard in `applyMachineColdExposure`, or update the prompt to describe the attenuating curve.
- **Positive regression scenario:** A seventh freezing night adds zero loss.
- **Negative regression scenario:** A laid-up machine takes zero loss on every night.
- **Re-verified:** `applyMachineColdExposure` attenuates with
  `max(0.1, 1/(1 + exposureCount*0.25))` and no cap at six (`machinery-system.ts:2574-2593`);
  the per-night loss authority is `machineColdExposureLossPct` (`machinery.ts:1525`)
  (source-verified). Shared fleet-wide with the grain-truck report's T25-F05.
- **Fix assessment (enhancement pass):** Valid as written; one shared fix covers both entities.

## Enhancement pass summary

- GH-01: Confirmed (Medium).
- GH-02: Confirmed (Medium).
- GH-03: **Invalidated** - `applyMachineStormDamage` (`infrastructure-assets.ts:1373-1428`,
  called from `events.ts:1190-1195`) already damages unlaid-up machines; the proposed fix is
  already implemented.
- GH-04: Corrected - `repairStructureToolEntries` moved from line 558 to 588 (Low retained).
- GH-05: Confirmed (Low; shared with T25-F04).
- GH-06: Confirmed (Low; shared with T25-F05).
- Counts: confirmed 4 / corrected 1 / invalidated 1 / new 0.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
