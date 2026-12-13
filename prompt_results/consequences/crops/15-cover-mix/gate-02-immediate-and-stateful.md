# Gate 2 — Immediate and stateful

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `plant_intercrop`, `terminate_intercrop`, `graze_cover_crop`, `terminate_crop` (cover order) |
| Handler | `plantIntercrop`, `terminateIntercrop`, `grazeCoverCrop` (`src/farmbench/engine/intercropping.ts`); `applyCoverTermination` (`src/farmbench/engine/crop-operations.ts`) |
| Engine mutation | `plantIntercrop` sets `intercrop = { companionId, plantedYearIndex, plantedDay, grazing: [] }` and adds `profile.forageKgHa` to `field.forageKgHa`; `terminateIntercrop` adds `profile.nitrogenCreditKgHa` to soil N via `applyNutrients` and `residueKgHa += 0.6 × forageKgHa`; `applyCoverTermination` clears the stand, credits N, residue, seedbank and ledger |
| Persisted before/after | Before: no seam / N0. After plant: seam + forage. After terminate: `intercrop.terminatedYearIndex = clock.yearIndex`, N0+43 kg/ha, residue up. After whole-field terminate: stand cleared, `fieldHistory` row, `serviceCreditPostedYearIndex`, cash + 5,000¢/ac |
| Ledger/NAV | Seed debit on plant (`pay` → `seed`/`cash`); service credit `other_income`/`cash` on whole-field terminate; NAV moves with cash and soil-N-driven yield |
| Exact source symbol | `plantIntercrop` (`intercropping.ts`), `terminateIntercrop`, `applyCoverTermination` |
| Evidence class | source-verified |

The first material effect is persisted field state, not a notice: the seam object, forage, soil N, residue, seedbank and history row all survive the tick. The whole-field service credit is also persisted in the ledger with a stable memo key.
