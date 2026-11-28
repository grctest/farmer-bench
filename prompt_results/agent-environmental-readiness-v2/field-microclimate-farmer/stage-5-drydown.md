# Stage 5 — Drydown: does drydown rate drive a real moisture trajectory?

Purpose: verify grain moisture falls toward equilibrium at a field-specific rate. **Verdict: the mechanism is real but lives in a different module than the prompt cites, and settlement reads the raw seam.**

## Design intent

`lat.md/crops.md#Yield and harvest`:27; `lat.md/weather.md#Field weather`:19-24.

## Source verification

- `harvest-moisture.ts:30-54` `estimateFieldHarvestMoisturePct` and its humidity variant (`:136-174`) multiply `input.drydownRatePctPerDay` by temperature/VPD factors — the real drydown driver `[source-verified]`.
- `drying.ts:642-657` `aerationEquilibriumMoisturePct` takes only air temperature and RH (M1) `[source-verified]`.
- `crop-completion.ts:1592-1602` passes `field.microclimate?.drydownRatePctPerDay` directly rather than a resolved profile default (M2) `[source-verified]`.

## What works

A profiled field's grain moisture genuinely declines faster or slower toward equilibrium after rain; the trajectory is seeded and field-specific.

## What is broken or missing for an AI agent

- **M1:** the prompt/doc citation points at the aeration equilibrium helper, not the drydown driver, so an auditor or agent may inspect the wrong authority `[source-verified]`.
- **M2:** unprofiled fields get no drydown in harvest settlement even though the resolution helper supplies a default `[source-verified]`.

## How to fix

Cite `harvest-moisture.ts`; resolve the profile in `crop-completion.ts#estimateHarvestMoisture` inputs. See `findings-and-fixes.md` M1, M2.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
