# Findings and fixes - Corn header (8-row)

Severity-ranked; all locations from the current tree.

## CH-01 - Combine setting windows are a module constant, not persisted configuration

- **Severity:** Medium
- **Location:** src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS (1615); src/farmbench/tools/registry-work-orders.ts (970)
- **What the prompt claims:** `COMBINE_SETTING_WINDOWS` is read from persisted configuration.
- **What the source does:** The windows are a fixed exported constant read directly by validation and loss math; no machine or catalog band is persisted.
- **Why it matters:** A different combine or header cannot publish its own window without a code change, and the agent cannot inspect a persisted band.
- **Exact fix:** Store the window on the combine catalog row/machine and read it in `combineLossFromSettings` and validation.
- **Positive regression scenario:** A machine with a wider concave band accepts a setting the constant would reject.
- **Negative regression scenario:** The default machine keeps the current band.
- **Re-verified:** `COMBINE_SETTING_WINDOWS` at `src/farmbench/engine/machinery.ts:1615-1621`, consumed by `combineRotorLossPct` (`:1636-1662`) and `crackedGrainDockPct` (`:1665-1681`) (source-verified).
- **Fix assessment:** Valid but broad. The band is read by the harvest validation, the Night loss pass and the direct engine helper; persisting it needs a catalog field with a default and a migration so every existing machine keeps 4-20 mm / 600-1200 rpm / 8 kph.

## CH-02 - Header loss input is settings/order-derived, not a persisted stand condition

- **Severity:** Medium
- **Location:** src/farmbench/engine/machinery-system.ts#applyCombineLoss (1449); src/farmbench/engine/harvest.ts#combineLossFromSettings (355)
- **What the prompt claims:** Weather, trafficability, lodging and stone state reach the loss model.
- **What the source does:** Loss is computed from combine settings plus an order-supplied `lodgingPct`; the pre-commit lodging alert is advisory and the stand condition is not a persisted loss input.
- **Why it matters:** A ruined stand and a perfect one differ mainly through caller/order inputs, so the condition model is thinner than advertised.
- **Exact fix:** Read persisted field stand/stone/lodging state into `combineLossFromSettings` rather than only order fields.
- **Positive regression scenario:** A lodged field loses more bushels than a standing one with identical settings.
- **Negative regression scenario:** A clean field with in-window settings loses only base rotor loss.
- **Re-verified:** `applyCombineLoss` (`src/farmbench/engine/machinery-system.ts:1449-1548`) reads persisted `combineSettings` plus order `effectData`; `combineLossFromSettings` (`src/farmbench/engine/harvest.ts:355-413`) takes only settings and an optional `lodgingPct` (`:397-404`) - no weather, trafficability or stone input (source-verified).
- **Fix assessment:** Valid. Note `lodgingPct` is already consumed when supplied; the gap is sourcing it from persisted stand state at order creation/settlement instead of the caller.

## CH-03 - Storm damage does not reach stored machine implements

- **Severity:** Medium
- **Location:** src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage (1233); src/farmbench/engine/events.ts (1183)
- **What the prompt claims:** A stored header exposed to storm/flood/freeze should suffer damage, and `applyStructureWeatherDamage` should reach stored implements.
- **What the source does:** The storm path damages structures and infrastructure assets only. Machines (headers) are handled by cold exposure and flood protection, not storm damage.
- **Why it matters:** A shedded header is immune to storm damage, so the advertised winter/storm risk is only partly modelled.
- **Exact fix:** Extend `applyStructureWeatherDamage` to map stored machinery in damaged structures, or state that only cold exposure affects machines.
- **Positive regression scenario:** A storm on a shedded header books a condition write-down and a repair path.
- **Negative regression scenario:** A protected header takes no damage.
- **Re-verified:** `applyStructureWeatherDamage` (`src/farmbench/engine/infrastructure-assets.ts:1233-1289+`) maps `state.structures` and infrastructure assets; no machinery branch exists (source-verified).
- **Fix assessment:** Valid but must be scoped. Extending it to machinery while `applyMachineColdExposure` and flood protection also write condition risks double-charging the same asset in one winter; storm damage needs its own marker and a non-overlap rule.

## CH-04 (Low; citation corrected 558 -> 588) - Prompt cites `repairStructureToolEntries` for header repair, but it is structure-only

- **Severity:** Low
- **Location:** src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries (588); #repairToolEntries (43)
- **What the prompt claims:** `repairStructureToolEntries` exposes the repair path for the combine-mounted header.
- **What the source does:** `repairStructureToolEntries` filters `repairToolEntries` to the structure entry; the header is repaired by `repair_machine` from the same array.
- **Why it matters:** Documentation drift only: the capability exists under a different symbol.
- **Exact fix:** Update the prompt to cite `repairToolEntries`/`repair_machine`.
- **Positive regression scenario:** n/a.
- **Negative regression scenario:** n/a.
- **Re-verified:** `repairToolEntries` is declared at `src/farmbench/tools/registry/machinery-repair.ts:44` and `repairStructureToolEntries` at `:588`; the original citation 558 points inside the structure repair handler, not at the export (source-verified).
- **Fix assessment:** Valid (documentation-only).

## CH-05 - Cold-season wear multiplier is 4, not the documented 2

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER (line 181); src/farmbench/engine/machinery-system.ts createMachinerySystem wearFactor
- **What the prompt claims:** The prompt states a cold-season wearFactor of 2 against 0.5 in season.
- **What the source does:** The exported authority is `COLD_WEAR_MULTIPLIER = 4`, and the Night wear pass uses `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)`.
- **Why it matters:** The documented wear model is wrong by 2x, so an agent reasoning about winter work underestimates condition loss.
- **Exact fix:** Correct the prompt/lat.md prose to 4, or lower `COLD_WEAR_MULTIPLIER` if 4 is unintended.
- **Positive regression scenario:** A documented cold-weather pass matches the applied multiplier.
- **Negative regression scenario:** n/a (shared constant).
- **Re-verified:** `COLD_WEAR_MULTIPLIER = 4` (`src/farmbench/engine/machinery.ts:181`), consumed at `src/farmbench/engine/machinery-system.ts:450` (source-verified).
- **Fix assessment:** Needs improvement. The constant is shared with `src/farmbench/tools/registry/inputs.ts:1005` and `src/farmbench/tools/livestock/registry-livestock.ts:1804`; prefer correcting the documentation, and re-tune all consumers together only if 4 is wrong.

## CH-06 - Cold exposure has no hard six-night annual cap

- **Severity:** Low
- **Location:** src/farmbench/engine/machinery-system.ts#applyMachineColdExposure (2534); src/farmbench/engine/machinery.ts#machineColdExposureLossPct (1525)
- **What the prompt claims:** The prompt says exposure is capped at 8% per night and six nights per year.
- **What the source does:** The 8% per-night cap is real, but there is no six-night counter: loss is attenuated by `max(0.1, 1/(1 + exposureCount*0.25))` with a 10% floor, so exposure continues past six nights.
- **Why it matters:** The bound is softer than documented; an unstored unit keeps losing condition across a long freeze.
- **Exact fix:** Either add a six-night annual guard in `applyMachineColdExposure`, or update the prompt to describe the attenuating curve.
- **Positive regression scenario:** A seventh freezing night adds zero loss.
- **Negative regression scenario:** A laid-up machine takes zero loss on every night.
- **Re-verified:** `src/farmbench/engine/machinery-system.ts:2574-2592` increments the count without a cap; the 8% ceiling is `src/farmbench/engine/machinery.ts:1537-1541` (source-verified).
- **Fix assessment:** Valid. Shared with C7-F04 and C9-F05 - fix once centrally. This finding is in the original findings file but was omitted from the README top-5 list.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| CH-01 | Confirmed - setting windows remain a module constant |
| CH-02 | Confirmed - loss input is settings/order-derived, no persisted stand condition |
| CH-03 | Confirmed - storm damage still does not reach machinery |
| CH-04 | Corrected - the symbol exists, but at `machinery-repair.ts:588`, not 558 |
| CH-05 | Confirmed - shared `COLD_WEAR_MULTIPLIER = 4` |
| CH-06 | Confirmed - decaying cold loss, no six-night cap |

Counts: 5 confirmed / 1 corrected / 0 invalidated / 0 new.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
