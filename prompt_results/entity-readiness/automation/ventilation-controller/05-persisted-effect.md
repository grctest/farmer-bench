# 05 — Effect on persisted state

## Effect trace

- **Night dispatch:** `automation.ts#executeAutomationAsset` calls `applyAutomationEffect(state, 'ventilation_controller', clock, asset.linkedId, seed)`.
- **Engine branch:** `automation-effects.ts#applyAutomationEffect` → `case 'ventilation_controller': return autoVentilation(state, clock, linkedId, seed)`.

### `autoVentilation`

1. **Frost gate** (`heaterFrostTonight`): true when an active `frost` event exists (`isEventActive(state.events, 'frost', clock.ticks)`) **or** `weatherForStateRead({seed: seed ?? state.runConfig?.weatherSeed ?? 'farmbench', climate, yearIndex, day}).tMinC <= 0` (threshold `AUTO_HEATER_FROST_C = 0`).
2. **Warm Night:** returns the identical `state` reference and an `AUTOMATION_VENTILATION_IDLE` no-op note; the asset is not worn.
3. **Frost Night:** targets `scopedHerds(state, linkedId, herd => herd.housing !== 'range')`. If the linked herd (when set) or all non-range herds are empty → unchanged state, no notes.
4. For each target herd with `healthPct < 100`: returns `{...herd, healthPct: Math.min(100, healthPct + 0.5)}` and sets `changed = true`.
5. If nothing changed (all targets capped at 100) → returns the same state and no notes, so a capped herd does not wear the controller.
6. Otherwise returns the mutated state and `AUTOMATION_VENTILATION_DONE`.

The mutation is a real persisted change to `state.livestock[].healthPct` (+0.5 per frost Night), not a notice-only effect. `AUTOMATION_ASSET_EFFECTS.ventilation_controller === 'night_effect'` (contrast `security_camera`/`generator_auto_transfer` which are honestly `notice_only`).

## Downstream consumption (effective)

| Consumer | Source symbol | Effect |
|---|---|---|
| Condition drift | `livestock-reserves.ts#conditionDrift` (caller in `livestock.ts#advanceLivestockGroup`) | `healthPct/100` feeds `conditionScore` drift |
| Clinical sickness | `livestock-health.ts#deriveClinicalSick` | `healthPct <= 30` marks critical |
| Attrition cause | `livestock.ts` Night attrition | `healthPct < 60` classified `poor health` |
| NAV quality bucket | `zone-observability.ts#livestockNavValueCents` → `scoring.ts#herdConditionCents` | `healthRatio = herd.healthPct / openingHealth` scales herd NAV |

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Ventilation branch executes | `automation-effects.ts#applyAutomationEffect` | source-verified |
| Frost-only activation | `automation-effects.ts#heaterFrostTonight`, `#AUTO_HEATER_FROST_C` | source-verified |
| Persisted `healthPct` +0.5 | `automation-effects.ts#autoVentilation` | source-verified |
| Capped herd unworn | `automation-effects.ts#autoVentilation`, `automation.ts#executeAutomationAsset` | source-verified |
| Downstream reads consume `healthPct` | `livestock-reserves.ts`, `livestock-health.ts`, `scoring.ts#herdConditionCents` | source-verified |

**Stage verdict:** Fully functional (source-verified). Runtime not re-probed.
