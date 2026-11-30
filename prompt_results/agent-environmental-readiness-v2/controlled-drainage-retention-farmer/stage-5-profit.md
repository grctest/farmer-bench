# Stage 5 — Profit

**Verdict: Value reaches NAV; no paired counterfactual is published for this lens id.**

## Design intent

`lat.md/land-water.md#Drainage` describes tile relief to waterlogging and yield; `lat.md/environmental-systems.md#Environmental readiness integration` names `computeNav` and the paired lens counterfactuals.

## What works

- [source-verified] Retained water raises WFPS used by denitrification/leaching and waterlogging stress, and reduces trafficability, so more lost work days and lower yield conditions flow into `crop-completion.ts`/`yield.ts` and `computeNav` (`scoring.ts:757`).
- [source-verified] `lensCounterfactualSpec`/`environmentalLensCounterfactual` (`lifecycle-drivers-environmental.ts:121-145,1750-1765`) can compare a careful (open outlet) and control (controlled outlet) arm on one seed.

## What is broken or missing for the agent

- [source-verified] No registered lens id matches `controlled-drainage-retention-farmer` among the 134 published ids; `lensCounterfactualSpec` would throw (D-03).
- [source-verified] The closest published drainage lens is the tile-blowout/installation lane, not retention ageing; no committed result prices the work-window/yield cost of a controlled outlet (D-03).

## How to fix

- Add a `lensSpec` with a fixed-seed wet spell: careful arm opens the outlet before the spell, control arm holds it for 30 days; assert the careful arm's NAV/cash and work-window count exceed the control's (D-03).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Work-window/yield path is live; no paired lens (Medium) remains open.
