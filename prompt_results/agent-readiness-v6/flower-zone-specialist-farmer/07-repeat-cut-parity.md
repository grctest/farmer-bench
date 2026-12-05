# 96 Stage 7 — Repeat-cut parity

| Gate | Evidence |
|---|---|
| Second cut | Non-final zone cut resets stand with counter incremented (`crop-zones.ts:1164-1187`); gate re-checks window/cuts remaining (`flowerHarvestReady`, `flower-contract.ts:130-142`) so cut 2 follows the same rules as cut 1. Per-cut history rows appended (`appendZoneHistory:1202-1219`, called `:1151-1156`). |
| Parity machinery | Whole-field and zoned share `flowerStandHarvestReady`/`flowerCutCycleForYear` (`crop-zones.ts:696-698` comment + code) — parity by construction for gates/units. |
| Defect ZO-C | `zoneStandPlanterParity` (`crop-zones.ts:558-580`) — grep across `src/` returns **only the definition** (1 match). Planter population/depth/downforce parity for zone stands is never asserted by any live caller; a mis-seeded zone stand would not be caught by this helper. |
| Explained variance | Zone yield potential/soil enter via `fieldZonesYieldFactor` (`field-zones.ts:174`) and per-zone quality integrals (`crop-zones.ts:972` comment: grade from zone integral, never field mean) — differences are attributable in source. |

**Stage verdict: Partial** — repeat cuts implemented; planter parity unverified (dead helper).
