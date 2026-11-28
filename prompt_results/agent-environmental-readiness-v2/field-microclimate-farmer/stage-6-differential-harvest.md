# Stage 6 — Differential harvest: can fields be sequenced differently with yield/moisture settling?

Purpose: verify the agent can act on profile differences at harvest. **Verdict: the frost gate is now wired (resolved); moisture settlement still drops resolved defaults.**

## Design intent

`lat.md/crops.md#Yield and harvest`:27; `lat.md/tool-domains.md#Work-order tools`:41.

## Source verification

- `tools/registry-work-order-harvest.ts:430-473` derives the forecast, calls `frostHarvestGate`, and returns `FROST_RISK` with `qualityRisk`, `warnings`, `requiresOverride` and `enablingTool: 'harvest_field'` `[source-verified]`.
- `tools/registry-work-orders.ts:442-466` gates harvest creation on a paid weather-service frost read with `FROST_RISK` and `enablingTool: 'get_advice'` `[source-verified]`.
- `crop-completion.ts:1592-1602` settles harvest moisture from the raw `field.microclimate` seam (M2) `[source-verified]`.

## What works

Harvest creation now refuses or warns on frost risk through two live paths — this is the resolved M4 from the prior audit. An agent can sequence fields differently and see frost-sensitive quality warnings.

## What is broken or missing for an AI agent

- **M2:** moisture at harvest ignores the resolved profile default, so differential drydown is lost for fields without an explicit seam `[source-verified]`.
- **Residual M4:** the gate uses a regional forecast, not the field's frost-pocket offset `[source-verified]`.

## How to fix

Resolve the profile in harvest settlement and pass the frost-pocket offset into the gate. See `findings-and-fixes.md` M2 and resolved-M4 residual.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
