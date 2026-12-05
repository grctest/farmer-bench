# Stage 6 — Bunch grading and cooling

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `build_postharvest_line`, `process_harvest_lot` (crop-animal-expansion group per `lat.md/tool-catalog.md:63`); `manage_storage action=hold_flowers` | Line kinds incl. `flower_grading` 350,000¢, 300 kg/day, 12 min/kg, +15% premium, trim 0 (`postharvest.ts:82-92`) | `processHarvestLot`: flower lot + flower unit required on flower line (`457-460`); kg conversion via bunch net weight (`233-236`) | Graded lot id `<lot>-GRADED[-n]` unique (`539-547`) | Labour+energy cash; premium debits inventory/credits other_income (`585-608`) | source-verified | Pass |
| Effective (grade) | — | — | Graded grade = persisted lot grade (never line grade A) (`558-560`); storageQuality incl. flower snapshot carried (`561-563`) — caller cannot upgrade grade at bench | — | Graded lot drops `storageStructureId` (cooler link lost for graded lots, `552-570`) | source-verified | Partial |
| Effective (cooling) | `hold_flowers` writes cooler setpoints/structure (`storage.ts:1291-1311`), caller temp/grade/price ignored (`1279-1286`) | Capacity gate 2,400 bunches (`infrastructure-assets.ts:346-356,480-522`); build via `build_structure flower_cooler` 400,000¢ (`structures.ts:330-377`) | Night decay `advanceStoredCropQuality` ← agronomy night (`agronomy.ts:2090-2097`) → `advanceFlowerQuality` (`flower-quality.ts:153-209`): temp/RH penalties, downgrade at 35%/65% vase or 45%/25% damage, cull at 0/75% | Cooler alerts (`observe-alerts.ts:2277-2316`) | Quantity/value scaled by grade-loss keep factor (`crop-quality.ts:1298-1320`) — one monotonic pass/day via ordinal stamp | source-verified | Pass (decay) |
| Reachable | Cooler must exist to hold (`storage.ts:1257-1271`) and to harvest (stage 04) | **No-cooler holding is not a path**: `hold_flowers` refuses `COOLING_REQUIRED`; payload enablingTool is itself | Whole-field/zoned parity gap: zoned lots get no holdingTempC (stage 05/07) | Enabling-tool loop (F92-01) | Cooler operating cost 900¢ energy +200¢ handling/day base (`infrastructure-assets.ts:361-362,641-675` area) | source-verified | Partial |
| Settled (spoilage) | Graded shelf life 7d (`postharvest.ts:177,567`) | — | `advancePostharvestNight` (caller `labor-system.ts:832`): marks `gradedSpoiled`, write-down losses/inventory once (`651-717`) | Sale gate blocks spoiled graded lots | Raw lots instead downgrade to cull by vase life; quantity persists | source-verified | Pass |

## Trace

Harvest bunch lot → optional flower_grading bench (capacity 300 kg/day ≈ 826 cut_flower bunches/day at 0.8 lb/bunch — source arithmetic) → graded lot with persisted grade → cooler holding stamped → Night vase-life decay (cooler mode from linked structure condition, `crop-quality.ts:1253-1290`) → downgrades reach sale price. Absence of a *dedicated* bunch-grade table is no longer a gap in current source (flower_grading line + GRADE_DISCOUNTS ladder exist); the remaining defects are enabling-tool text and cooler-link loss on graded lots.

Findings: F92-01, F92-03.
