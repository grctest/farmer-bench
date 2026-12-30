# Stage 8 — Interaction with the enterprise it serves

**Stage result: Partially functional (source-verified).** The controller serves the irrigated field's pivot-uniformity and irrigation-timer seams. A control Night with no rules, no assets, no power seam and no input is a strict no-op for automation state. In the other direction, the water path depends on a separately owned 12,000,000¢ pivot machine and on water rights/well capacity; the controller alone only tunes uniformity.

## Evidence matrix

| Check | Evidence class | Source | Result |
|---|---|---|---|
| Control Night with no asset/rule/power seam leaves automation state unchanged | source-verified | `runNightAutomations` branches at `automation.ts:570-583`; no rules and no assets → no execution and no mutations; `advancePowerNight` returns state with no power seam (`power-system.ts:427-434`) | Pass (automation slice; other Night systems may touch unrelated seams) |
| Tuning competes with / feeds the pivot uniformity seam consumed by irrigation settlement | source-verified | `automation-effects.ts:606-654`; `water-rights.ts:987-1005,1866-1885` | Pass |
| Water order competes with water rights and well capacity | source-verified | `water-rights.ts:1726-1900` (`remainingRightMm`, `remainingCapacityMm`, clamp + violation) | Pass |
| Water order needs a pivot machine capable of `irrigate_run` | source-verified | `automation.ts:127-151`; `machine-capability.ts:1091-1109`; `catalog/data/equipment.json:528-540` | **Gate — IC-10** |
| Named downstream read consumes the persisted delta | source-verified | `observe-views.ts:5699-5706` (`pivotUniformityPct`, `pivotUniformityFactor`); `water-rights.ts:1866-1874` | Pass |
| Failed/unpowered controller does not silently leave the enterprise unserved | source-verified | `automation.ts:656-682` emits `IRRIGATION_POWER_UNAVAILABLE` and `power_unavailable`; `get_automation_status`/observation exposes `loadWithinBackup: false` and `serviceDue` | Pass with IC-07 |
| Controller is capital/execution state, not an irrigation strategy | source-verified | tuning only increments uniformity; water scheduling is the rule + work-order path, capped by rights/well | Pass |
| No spillover into other enterprise bounds at Night | source-verified | `runNightAutomations` asset effect `irrigation_controller` touches only `fields[].pivotUniformityPct` | Pass |

## Trace

- **Control Night:** with `automation` absent and no `extendedSystems.power` / `automationAssets`, `runNightAutomations` runs its no-op passes, sees no rules and no assets, and returns the same state (no `lastAutomationNight` appended). This is a source-level control; it does not prove other Night systems (drainage, waste, infrastructure) leave a full default state byte-identical.
- **Enterprise rails:** the tuning effect mutates `pivotUniformityPct` (0–100); the irrigation completion consumes it as `uniformityFactor` in `deliveryFactor`, where the effect is zero above 85% and grows as clogs lower uniformity (down to 0.5). The water work order then settles through `ensureFieldWater`, the rights' annual limit, the well's daily capacity and the pumping energy tariff, so the controller competes with the same water budget as manual irrigation.
- **Development/observation reads:** `projectFieldStatus`/`observe-alerts.ts` publishes the persisted uniformity and factor; `get_automation_status` publishes condition/load; `get_water_status`/`get_field_status` expose the water budget.
- **Not applicable:** the feeder (`inventory` −2 kg/head, herd reserve +2 kg/head) and milker (`missedMilkings: 0`, `lastMilkDay`) examples from the generic prompt do not apply to this entity; the irrigation equivalents are `field.soil.waterMm` and `pivotUniformityPct`.
- **Opening-farm reachability:** with the 40-acre `home_place_40` opening scenario there is no pivot machine in the starting fleet (`catalog/data/equipment.json` `starting_fleet`) and opening cash is 10,000,000¢ vs. the 12,000,000¢ new pivot. The controller can be bought after an `inspect_pivot` reading, but the water-delivery path needs the pivot purchase/financing (IC-10).

## Findings

- **IC-10 (Medium):** the end-to-end water effect requires a pivot machine outside the 10M opening cash; the `needs_activation` message says "install or configure one" but does not name `buy_machine` or the price.
- **IC-01 (High):** without a recorded pivot uniformity, the opening farm cannot buy the controller at all.
- **IC-04 (Low):** a rule-only Night still schedules water without a controller (documented).

## Regression scenarios

- **Positive:** after `inspect_pivot service:true` (95%) and `buy_automation irrigation_controller`, a Night at low moisture creates a proposed water order and tunes uniformity to 97; activating the order with the field's pivot adds `effectiveMm` capped by the right/well and posts one pumping cost.
- **Negative:** a control Night with no rule and no asset leaves `automationAssets`/`automation`/`workOrders` untouched; a rule with a tied-up well or no right fails at completion with `IRRIGATION_CAPACITY_CLAMPED`/`NO_WATER_RIGHT` rather than inventing water.
