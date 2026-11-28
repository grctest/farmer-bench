# Stage 4 — Brooders: does placement actually reduce losses?

Purpose: verify `assessBrooder` protects young stock. **Verdict: effective for poultry only.**

## Design intent

`lat.md/livestock-systems.md#Species-specific husbandry`:85; `lat.md/environmental-systems.md`.

## Source verification

- `livestock-husbandry.ts:447-455` assesses brooder only when `speciesId === 'broiler' || 'layer'`, using `brooderTempC` or ambient drift; losses applied at `:456-461` `[source-verified]`.
- `assessBrooder` lives at `livestock-ration.ts:582` `[source-verified]`.
- A `daysSinceBirth <= 21` condition was added to the brooder gate, but the species restriction remains (M3) `[source-verified]`.

## What works

For chicks, a warmed brooder genuinely reduces health penalty and mortality in the nightly pass.

## What is broken or missing for an AI agent

- **M3:** calves and lambs with an explicit `brooderTempC` are never assessed, so ruminant young stock get no credit for warming `[source-verified]`.

## How to fix

Extend the gate to ruminant young stock with an explicit warmth seam. See `findings-and-fixes.md` M3.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
