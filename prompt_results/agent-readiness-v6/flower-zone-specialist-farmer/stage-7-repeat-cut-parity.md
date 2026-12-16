# Stage 7 — Repeat-cut parity

**Verdict: partially functional.** The per-zone cut counter repeats correctly, but a second cut in every zone is gated by the missing cooler-holding parity and the planter-parity helper is dead.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Second cut per zone | pass | cut counter per zone; stand resets between cuts | source-verified |
| Cut counts across zones | pass | each zone has its own `cutsThisYear` and lot `-cutN` | source-verified |
| Grade across zones | pass | `evaluateFlowerQuality` from each zone's stand health | source-verified |
| Lot structure parity | pass | same id scheme per zone/cut | source-verified |
| Cooler holding parity | fail | `harvestZone` stamps no cooler holding while whole-field harvest enforces `flowerCoolingGate` (FZ-1) | source-verified |
| Planter parity | fail | `zoneStandPlanterParity` (`crop-zones.ts:576`) has no caller (FZ-2) | source-verified |

## Trace

- Engine: `flowerCutCycleForYear`, `harvestZone`, `flowerStandHarvestReady`, `zoneStandPlanterParity`, `floweringHeatGroup` (1717).
- Persisted state: per-zone cut counters, quality snapshots, histories.

## Notes

Counts, grades and lots are genuinely per zone and repeat; the parity defect is that the zone path skips the cooler gate that the whole-field path applies, so the two paths persist different holding state for the same flower cut. The heat branch exists for zones (FZ-3), contrary to the prompt note.
