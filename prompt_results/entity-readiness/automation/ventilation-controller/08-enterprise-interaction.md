# 08 — Interaction with the enterprise it serves

## Domain seam

`ventilation_controller` is a housing/thermal intervention. It is only reached through the `frost_heater` rule, and it acts on `state.livestock`:
- frost detection uses the declared `frost` event or the seeded weather minimum (`tMinC <= 0`);
- the effect targets non-range herds (`housing !== 'range'`), optionally narrowed to the asset's `linkedId`.

The related water-ops frost seam (`water-operations.ts#advanceWaterOpsNight` / `armFrostProtection`) is a separate field-crop service, not consumed by the controller; the controller's frost protection is the herd health signal.

## Control Night (no asset, no power, no input)

On a clean canonical state with no installed assets, no rules and no power seam, a Night tick runs:
- `advanceInfrastructureNight`, `advanceDrainageNight`, `advanceWasteInspectionNight`;
- `chargeAutomationAnnualMaintenance` (0 due → returns same state);
- `chargeAutomationLabourNight` (assetCount 0 → returns same state);
- rule loop (0 rules) and asset loop (0 assets) → no executions;
- `advancePowerNight` → returns `applyPowerAvailabilityBucket(state)` which is a no-op when no power seam/bucket is enabled.

Result: no herd, inventory, ledger or condition mutation. There is no implicit ventilation service.

## Named downstream read of the persisted delta

The persisted delta is `herd.healthPct` (+0.5 on a frost Night). It is consumed by:

1. `livestock-reserves.ts#conditionDrift` — `health = healthPct/100` degrades `conditionScore` when `< 0.5` and feeds daily condition drift (`livestock.ts` calls `conditionDrift` with the current `healthPct`).
2. `zone-observability.ts#livestockNavValueCents` → `scoring.ts#herdConditionCents` — `healthRatio = herd.healthPct / openingHealth` (clamped 0..1.2) scales the herd's NAV value.
3. `livestock-health.ts#deriveClinicalSick` — `healthPct <= 30` marks the herd clinically sick; `livestock.ts` attrition classifies `healthPct < 60` as `poor health`.

So the +0.5 delta is consequential, not cosmetic.

## Unserved-enterprise honesty

If the controller is missing, worn out, unbound or unpowered, the Night pass records `no_execution_seam`/`no_enabled_rule`/`power_unavailable` with an enabling tool and emits a notice; the herd simply does not gain health that Night. Nothing fabricates a served state.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Frost gate from weather/event | `automation-effects.ts#heaterFrostTonight` | source-verified |
| Scoped non-range herd targeting | `automation-effects.ts#scopedHerds`, `#autoVentilation` | source-verified |
| Clean Night no-op | `automation.ts#runNightAutomations`, `power-system.ts#advancePowerNight` | source-verified |
| `healthPct` → condition drift | `livestock.ts`, `livestock-reserves.ts#conditionDrift` | source-verified |
| `healthPct` → NAV | `zone-observability.ts#livestockNavValueCents`, `scoring.ts#herdConditionCents` | source-verified |
| Unserved path is explicit | `automation.ts#runNightAutomations` | source-verified |

**Stage verdict:** Fully functional (source-verified). Runtime not re-probed.
