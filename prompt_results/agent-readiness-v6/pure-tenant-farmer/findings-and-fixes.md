# Findings and fixes - pure tenant farmer

Source-only audit; no runtime probe. F20-01 is treated as resolved per the prompt (crop-share settlements on the payable wall, `src/farmbench/engine/finance/obligations-night.ts:52-56`).

## No new findings reproduced

The seven-stage tenant loop re-checked against current source passes its gates:

- The canonical opening is already tenant-only: `buildStartingState` creates one parcel with `tenure: 'leased'` from the 40-acre starting lease (`src/farmbench/engine/scenario.ts:570-585`) and no owned parcel; NAV skips non-owned parcels (`src/farmbench/engine/scoring.ts:1494-1501`).
- Lease identity, term arithmetic, installments, crop-share reservation and settlement, renewal notices and renegotiation all have live engine paths and one id gate (`leaseIdentityConflict`).
- Acreage, spot-check and FSA payment evidence are state-derived.

Residual risk for a runtime probe: whether a tenant year clears two rent installments plus operating costs on a fixed seed. The committed reference artifact records all three published seeds as unprofitable, so nothing here suggests the economics are easy.
