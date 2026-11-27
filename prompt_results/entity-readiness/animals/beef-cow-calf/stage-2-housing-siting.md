# Stage 2 — Housing and siting (beef cow-calf)

Intent: managed pasture + hay barn best; overstock/overgraze worst; grazing rotation and THI disclosed.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Housing cap live | source-verified | `HERD_HOUSING_CAPS.beef_cow_calf=40` (`livestock-constants.ts:53`), mirrored at buy side and synced by `divergentHerdCapacitySpecies`. |
| Grazing state | source-verified | `engine/grazing.ts` rotation/paddock state consumed by `advanceHerdForTick:663`; starvation/overgraze reduces condition through ration intake. |
| THI/heat observation | source-verified | `heatIntakeFactor:795-845`; `buildObservation`/observe-alerts heat bands; not dispatcher-probed. |
| Facility availability | source-verified | hay-barn capacity from catalog/housing state; no dedicated pre-purchase siting tool found. |

## Works / gaps
Caps and grazing are live state; no tool-level disclosure of overgraze risk before committing stock.

## Fix / regression
Add `pastureForageKg`, `barnCapacity`, `thiBand` to observation. +: rotation restores forage; −: overstock reduces condition.
