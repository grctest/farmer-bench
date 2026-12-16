# Gate 4 - Propagating

Prompt `01-beef-cow-calf` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Tool/action**: introduce one sick cow (`buy_livestock` of a diseased herd is not caller-selectable;
  disease arrives by seeded draw after exposure), skip treatment, mix animals.
- **Engine mutation**: `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` computes an
  annual hazard converted to a nightly draw
  (`0.02 * housingRisk * (0.5+density) * (1-vaccinationCoverage) * programme * introduction`),
  stamps severity `0.3`, `14` days and quarantine; within-herd prevalence grows by
  `src/farmbench/engine/livestock-cohorts.ts#withinHerdIncidencePct`, capped by
  `#WITHIN_HERD_CONTACT_CAP` (`2`).
- **Spread paths**: cow-to-calf via dam disease x newborn/colostrum mortality
  (`livestock-tick.ts`, `colostrumMortalityInputs`), pen-mates via SEIR
  (`advanceAnimalsSeir`), neighbouring herd via
  `src/farmbench/engine/livestock-disease.ts#neighbourIntroductionMultiplier` (cap `1.5`),
  barn hygiene via `predationIntroductionMultiplier`, shared material vectors via
  `src/farmbench/engine/livestock-movements.ts#transferMaterialVectorExposure`.
- **Persisted state**: disease pathogen/severity/days/quarantine, prevalence, treatment records.
- **Observation**: `HERD_PREVALENCE` notice; herd health status; sale gate `QUARANTINE_BLOCK`.
- **Recovery**: `call_vet`, vaccinate, treatment with withdrawal, quarantine standstill.
- **Buyer/disposal gate**: quarantine and withdrawal block every outlet.
- **Ledger/NAV**: vet fees, value loss, mortality write-off.

Result: **PASS** - one neglected animal can make others sick through real callers.
