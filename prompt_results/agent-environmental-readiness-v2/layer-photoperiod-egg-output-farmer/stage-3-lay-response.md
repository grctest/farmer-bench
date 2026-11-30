# Stage 3 — Lay response

**Verdict: Functional — light drives the multiplier and molt suppresses it.**

## Design intent

`lat.md/livestock-systems.md#Nutrition and growth` covers feed/production; `lat.md/crops.md#Crop development` covers day length.

## What works

- [source-verified] `layerLayMultiplier` (`poultry.ts:434-447`) returns 0 outside `laying`, computes `lightFactor = clamp((light - 10)/(14 - 10), 0, 1)`, and multiplies shell quality and age factor.
- [runtime-probed] 14 h with 96% shell → **0.96**; 10 h → **0**. `STIMULATORY_LIGHT_HOURS = 14` (runtime-probed).
- [source-verified] `layerProductionFactor` (`poultry.ts:475-503`) caps laying head at `herd.head` and weights each batch by `moltDay !== undefined ? 0.15 : layerLayMultiplier(batch, clock)`, so molt suppresses output to 15% of normal (`poultry.ts:497`).
- [source-verified] `advanceLayerProgramNight` recovers molt after `MOLT_RECOVERY_DAYS` and restores +4 shell quality (`poultry.ts:537-553`).

## What is broken or missing for the agent

- [source-verified] No defect in the production path; the readout inconsistency is L-01. The light factor is linear and saturates at 14 h, so lighting beyond 14 h buys nothing — worth publishing explicitly to avoid wasted spend once L-02 is priced (low).

## How to fix

- Optional: expose `lightFactor`/`moltSuppressed` per batch so the agent can see the saturation point (L-01).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: layerLayMultiplier (:444) drives the egg count from persisted light/molt.
