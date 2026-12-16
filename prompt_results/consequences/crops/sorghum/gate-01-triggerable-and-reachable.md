# Gate 1 — Triggerable and reachable (sorghum)

Verdict: **Pass (source-derived; not re-probed).**

- Plant/late plant: `plant_field` (public, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); window May 15–Jul 5 (`sorghum.json`); `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`) is non-blocking, so a Jul 5 planting is reachable.
- Frost tail: `plantingFrostStandFails` (`work-order-planning.ts:356`) and `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`).
- Drought: the ET-deficit path runs every tick via `src/farmbench/engine/agronomy.ts:209-231` and `etDeficitYieldFactor` (`src/farmbench/engine/yield.ts`), reading the explicit sorghum curve.
- Heat above 38 °C: `floweringHeatYieldFactor` with the 38 °C GDD ceiling from `sorghum.json`.
- No harvest: harvest is agent-initiated (`createHarvestWorkOrder`).
- Wet grain/damp bin: `store_grain`/`manage_storage` + `binEntryAllowed` (`src/farmbench/engine/drying.ts:1860`).

Persisted state: stand, lot. Observation: field/grain alerts. Recovery: replant, spray, drying. Buyer: `settledLotPriceCents`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.
