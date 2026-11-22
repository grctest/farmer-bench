# Stage 2 — Class yield ceiling on the crop plan

This is the one part of the grading tech tree that is genuinely live. The soil-class ceiling is applied to the stand's yield potential at planting and reaches harvest settlement and therefore NAV. The limitation is calibration and a one-time, frozen application — not missing wiring.

## What works

- `SOIL_CLASS_YIELD_MULT` (`src/farmbench/engine/soil-grading.ts:61-62`) is built from `catalog/data/realism/grading.json` by `buildSoilClassTable` (`:47-58`) with per-class rule IDs (`:13-19`) and safe fallbacks (`:21-27`): A+ 1.00, A 0.97, B+ 0.92, B 0.85, C 0.72. `soilClassYieldMultiplier` (`:79-84`) returns the class multiplier and is neutral (1) for unknown/undefined classes. The `@lat:` backlink at `:77` ties this to [[lat.md/enterprise-economics#Varieties and soil grading]].
- `createCropStand` completion calls `soilClassYieldMultiplier(field.soilClass)` at `src/farmbench/engine/crop-completion.ts:485`, passes the result as `soilClassMultiplier` into `yieldPotential` (`:572-578`), and stores both the multiplier and the resulting potential on the stand (`:642,644`). `yieldPotential` (`src/farmbench/engine/yield.ts:12-20`) multiplies `catalogMaxYield × soilClassMultiplier × plantingFitness × seedQuality × populationFactor` (`:15`). [[lat.md/crops#Yield and harvest]]
- Harvest settlement derives the saleable lot from that stored potential: `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`crop-completion.ts:786-789`), then `harvestedYield(...)` (`:814-818`), then the graded inventory lot with `valueCentsPerUnit` (`:1026-1053`). A class-B field therefore settles ~15% below a class A+ field on identical management. The class ceiling also reaches NAV through the crop sale path and is reflected in `soilCeiling` recorded on the field (`:717-720`).
- A unit test proves the cap is real: `tests/unit/engine/soil-planting-rewards.test.ts:160-198` plants identical corn on A+ vs C fields and asserts `poorYield < richYield` and `soilCeiling.ceilingMult < 1`.
- The multiplication is bounded and deterministic; `SOIL_CLASS_YIELD_MULT` values are validated as finite, `> 0`, and `<= 1` when read from the catalog (`:52-55`).

## What is broken or missing for an AI agent

- **The ceiling is uncalibrated and self-declared low-confidence.** Every rule in `grading.json` says "Pending external M9-09 yield calibration review" and the file's provenance is `source:'estimate', confidence:'low'`. `soilClassYieldTableProvenance()` (`soil-grading.ts:65-75`) confirms `evidenceStatus:'provisional'`, `review:'external-review-pending'`. The agent is being asked to plan against numbers the system itself flags as unreviewed. [[lat.md/validity#Calibration and performance]]
- **The table bypasses the hashed catalog bundle.** `gradingCatalog` is imported directly from JSON (`soil-grading.ts:2-4`) rather than loaded through `loadCatalogBundle` (`catalog/loader.ts#loadCatalogBundle`), so the ceiling table is not part of the catalog content hash or cross-reference validation that every other data table gets. [[lat.md/catalog#Catalog bundle]]
- **The cap is frozen at planting.** `soilClassMultiplier` is folded once into `yieldPotentialPerAcre` (`crop-completion.ts:572-578,644`); there is no per-tick re-derivation. If the agent later buys/leases higher-class ground (a legitimate soil-grading play), existing stands keep their original class ceiling until replanted.
- **`field.soilCeiling` is dead audit data.** It is written at planting (`crop-completion.ts:717-720`) but has no reader in `src/` or `tests/`; harvest result data does not reconcile class ceiling against realized yield, so the agent cannot audit in the settlement report that the cap actually applied.
- **No projection tool.** There is no `get_soil_report` field that projects "expected bushels under class X for crop Y with my planned seed rate" — the agent gets a bare multiplier and must model the rest itself.

## How to fix

- Replace the provisional magnitudes with reviewed extension-service values and surface a `calibrationStatus`/confidence band in `soilClassYieldTableProvenance()` and `get_soil_report`; block publication of a soil-grading scenario until the M9-09 review is recorded as complete.
- Move `grading.json` under `loadCatalogBundle` so the ceiling table is validated and content-hashed with the rest of the catalog.
- Re-derive the class ceiling at harvest from the *current* field class (or explicitly document and expose that it is a planting-time decision), so a mid-season land upgrade is not silently ignored.
- Read `field.soilCeiling` in `buildObservation` (`observe.ts:672-700`) and echo `soilClass`, `ceilingMult`, and a realized-vs-capped yield reconciliation in the harvest result data (`crop-completion.ts:1054+`), giving the agent an auditable settlement trail.

## Evidence

Source-verified: `engine/soil-grading.ts:2-4,13-27,47-84`; `engine/crop-completion.ts:485,572-578,633-644,717-720,786-789,1026-1053`; `engine/yield.ts:12-20`; `tests/unit/engine/soil-planting-rewards.test.ts:160-198`; `catalog/data/realism/grading.json`. Runtime probe unavailable (environment EIO), see folder README.
