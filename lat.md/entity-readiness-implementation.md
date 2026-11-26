# Entity-readiness implementation

The individual-entity audits in `entity-readiness/` drove source changes that close the state, gating and settlement gaps they identified across crops, animals, workers, equipment and contractors.

The implementation is source-verified and exercised by 102 acceptance-test files under [[tests/unit/entity-readiness]] (2,093 tests). Source-first evidence, the seven stage gates and the four evidence labels remain as defined by [[agent-readiness]]; the audits themselves are dated analyses, not runtime proof.

## Scope of the changes

Gate and authority work now binds work orders to qualified machines and operators through [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]], prices sales from persisted lot truth through [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]], and keeps state-derived identity on processed livestock lots through [[src/farmbench/engine/livestock-processing.ts]]. Storage, residue and traceability gates share one consumption authority in [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].

Consultation, lender, insurance, certification and neighbour advice now persist outcomes that downstream gates read, with standing and freshness carried in [[src/farmbench/engine/consultation.ts]] and [[src/farmbench/engine/reputation.ts]]. Crop quality, nutrient credit, storage ageing and contractor booking settlement consume persisted field and lot state rather than caller labels.

## Verification

`bun run types`, `bun run lint`, `bun run arch`, `bun run catalog` and `bun run api:check` pass, and all 102 entity-readiness test files pass together. The full legacy suite still contains assertions written against the earlier permissive behavior; those tests need a separate update pass. The `lat` CLI is not installed in this environment, so graph validation could not be run after these edits.
