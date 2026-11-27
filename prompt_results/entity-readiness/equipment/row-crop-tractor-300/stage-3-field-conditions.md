# Stage 3 — Best and worst field conditions — Row-crop tractor (300 hp) (`row_crop_tractor_300`)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: wear formula min(5, hours × wearFactor × 0.1 × weather multiplier) | `engine/machinery.ts#applyMachineWear:232` |
| source-verified: mud ≥0.85 → 2.5; frozen <2 °C → 1.6; forced ×1.5 | `engine/machinery.ts#weatherWearMultiplier:152` |
| source-verified: cold-season wearFactor 2 / warm 0.5; combined hazard cap 0.6 | `engine/machinery-system.ts#createMachinerySystem:217` |
| source-verified: standalone hazard cap 0.25 | `engine/machinery.ts#breakdownHazard:266` |
| source-verified: grounding condition 40 | `engine/machinery.ts#GROUNDED_CONDITION:509, #machineGrounded:578` |
| source-verified: fuel burn rate helper | `engine/machinery.ts#machineFuelBurnL:1280` |

## Full implementation trace

**Public tool/action.** Field-work work orders and the machinery Night system; no separate condition tool is needed.

**Registration/availability.** `createMachinerySystem` (`machinery-system.ts:217`) is registered in the tick chain; work orders bind only after capability/trafficability checks.

**Engine mutation.** `applyMachineWear` (`machinery.ts:232`) computes `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`; mud (water ≥0.85) ×2.5, frozen (<2 °C) ×1.6, forced override ×1.5. `wearFactor` is 2 in freezing weather and 0.5 otherwise (`machinery-system.ts`).

**Scheduler/Night.** A late freeze pauses the bound order instead of wearing it; grounding below 40 pauses it with `MACHINE_GROUNDED`; breakdown sets `outOfService`, `readyTick` 2 days (5 if condition <20) and pauses the order.

**Fuel.** `machineFuelBurnL` (`machinery.ts:1280`) burns 26 L/h from the 500 L tank with calibration and terrain uplift; tank dry pauses the order and names `refuel`.

**Observation.** Notices `FROZEN_GROUND`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW`, `MACHINE_COLD_EXPOSURE` carry enabling tools via `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2208`.

**Ledger/NAV/invariants.** Wear writes condition and resale through `withRecomputedResale` (`machinery.ts:453`), the one condition-write site; invariants bound condition and tank.

## Conclusion

Mud, frost, forced work, grounding, fuel draw and breakdown are persisted and consequential. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
