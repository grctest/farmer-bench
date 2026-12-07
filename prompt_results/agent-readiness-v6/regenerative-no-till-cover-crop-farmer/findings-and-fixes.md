# Findings and fixes: regenerative no-till / cover-crop farmer

Fixed setup for every regression scenario: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

## R-01 (Low, source-verified)

- **File/symbol:** `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance` (`crop-plan.ts:253-267`) and `#postingFieldId` (`crop-plan.ts:23-27`).
- **Why:** the prompt's "still open F22-01" note says postings are matched by memo substring on `plan.fieldId`. Current source matches the structured `posting.fieldId` (`crop-plan.ts:267`), so F22-01 **does not reproduce**.
- **Exact fix:** none in code; mark F22-01 resolved and keep a regression that a memo containing another field's id does not alter this plan's variance.
- **Positive regression:** postings stamped for the plan's field are counted.
- **Negative regression:** a posting whose memo merely contains the field id but whose `fieldId` differs is not counted.

## R-02 (Low, source-verified)

- **File/symbol:** design map references (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`).
- **Why:** these documents do not exist under `lat.md/` (glob returned no files), so the prompt's implementation map is stale.
- **Exact fix:** point the map at current files (`tool-catalog.md`, `tool-plumbing.md`, `agent-memory.md`) or restore the named documents.
- **Positive regression:** every named doc resolves.
- **Negative regression:** a missing doc is reported rather than silently ignored.

## R-03 (Low, source-verified)

- **File/symbol:** `src/farmbench/engine/intercropping.ts#terminateIntercrop` (`intercropping.ts:455-466`).
- **Why:** the handler reads `biomassKgHa = field.forageKgHa ?? 0` but grants `profile.nitrogenCreditKgHa` unconditionally; biomass only affects residue. A cover terminated with little or no standing biomass still banks the full nitrogen credit, a small free-N leak bounded by the catalog constant and the seed cost.
- **Exact fix:** scale the nitrogen credit by the realized biomass fraction (e.g. `profile.nitrogenCreditKgHa * min(1, biomassKgHa / profile.expectedBiomassKgHa)`), or refuse termination below a minimum biomass with a specific code.
- **Positive regression:** a lush cover receives the full credit; a sparse cover receives proportionally less.
- **Negative regression:** terminating at minimum age with zero biomass never exceeds the full-profile credit.
