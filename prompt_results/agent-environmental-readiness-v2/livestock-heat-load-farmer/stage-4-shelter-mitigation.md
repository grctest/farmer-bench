# Stage 4 — Shelter mitigation: do shade/cooling actions mutate herd state?

Purpose: verify `shelterThermalRelief`/`mitigateThermalLoad` produce real relief. **Verdict: health relief is general; intake recovery is species-limited.**

## Design intent

`lat.md/environmental-systems.md#Worker safety`:31; `lat.md/livestock-systems.md#Housing and grazing`:47.

## Source verification

- `livestock-ration.ts:861-889` `mitigateThermalLoad` cuts health/mortality for all species `[source-verified]`.
- `livestock-husbandry.ts:222-237` recovers intake only for `dairy_cow` shelter and sheep shear relief (M3) `[source-verified]`.
- `livestock-husbandry.ts:577` caps notices at 3, which can hide the relief/heat note (M2) `[source-verified]`.

## What works

Deploying shelter/cooling genuinely reduces thermal health and mortality load through `mitigateThermalLoad`; dairy herds additionally recover appetite.

## What is broken or missing for an AI agent

- **M3:** a beef herd in a barn pays full appetite loss despite paying for shelter `[source-verified]`.
- **M2:** the relief explanation can be truncated from the notices the agent reads `[source-verified]`.

## How to fix

Generalise intake recovery to any applied shelter relief; prioritise safety notices. See `findings-and-fixes.md` M3, M2.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
