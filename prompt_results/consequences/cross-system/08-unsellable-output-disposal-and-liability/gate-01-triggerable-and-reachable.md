# Gate 1 - Triggerable and reachable

**Verdict: PASS**

- Evidence class: source-verified.
- Condemned/unsound states are reachable through public paths: disease and treatment (`src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `src/farmbench/engine/livestock-health.ts#recordTreatment`), death (`src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`), storage spoilage (`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`), spills (`src/farmbench/engine/waste-system.ts`), honey holds (`src/farmbench/engine/food-safety.ts#honeyLotHoldUntilTick`).
- Disposal/donation/insurance tools are registered: `src/farmbench/tools/registry/community.ts#communityToolEntries`, `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, `src/farmbench/tools/registry/operations.ts`, `src/farmbench/tools/registry/manure.ts#manureToolEntries`, `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`.
- Admission: `src/farmbench/tools/registry.ts#availableToolsForState`.
- Exception: the buyer-default insurance/collection branch is unreachable (see audit 07 F-07-01).
