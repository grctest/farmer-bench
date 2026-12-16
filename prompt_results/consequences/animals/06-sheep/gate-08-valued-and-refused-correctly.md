# Gate 8 - Valued and refused correctly

Prompt `06-sheep` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Outlets**: lamb/cull live sale and auction, processing, wool via `sell_product`.
- **Gate**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (withdrawal from
  copper treatment, quarantine, clinical sickness, deadstock).
- **Grade**: `src/farmbench/engine/livestock-processing.ts#sheepCarcassGradeForHerd` (condition,
  health, quarantine -> `processing`, cull class); `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd`
  (`min(health, fleece)`); `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`.
- **Caller labels**: wool grade and prices are engine-derived; caller labels cannot upgrade.
- **Gap**: scored lameness is not passed into the cull class (SH-01).

Result: **PASS with caveat**.
