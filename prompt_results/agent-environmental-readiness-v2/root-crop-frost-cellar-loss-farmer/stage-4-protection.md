# Stage 4 — Protection

Purpose: check protection is an actionable persisted choice. **Verdict: mechanics work, recovery path misdirected (M1)**

## Design intent

`lat.md/crops.md#Crop quality and rotation memory` (root storage conditions). [committed-artifact]

## Source verification

- `storage.ts:1924-1930` `store_root_crop` writes clampCondition/frostProtection.
- `storage.ts:2272-2408` `configure_root_store` writes only temp/RH/ventilation.
- `observe-alerts.ts:2252` maps ROOT_FROST_EXPOSURE to configure_root_store.

## Runtime probe

- rootCellarConditionMultiplier(15,80)=1.8 vs (7,92)=1; protected clamp -> zero frost loss. [runtime-probed]

## What works

Clamping at storage time is a real, measurable hedge.

## What is broken or missing for an AI agent

The alert sends the agent to a tool that cannot clamp the lot (M1).

## How to fix

Remap the alert to `store_root_crop` or extend `configure_root_store` (M1).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: rootCellarConditionMultiplier (:1014) changes outcome; alert cannot set protection (Medium).
