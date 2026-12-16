# Findings and fixes - recovery, remediation and residual damage

## Resolved since prior audit
No prior cross-system audit exists. Adjacent `animals/`, `crops/` and `equipment/` audits are historical only. Nothing to mark resolved.

## F-11-01 - High - free attestation clears a persisted honey residue hold
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` (public `clear_honey_residue`, `verified: boolean`) -> `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation`.
- **Persisted before/after**: `colony.chemicalResidueViolation true -> false`; no test record, sample id or ledger posting.
- **Ledger/NAV effect**: none; sale access can be restored for free (`src/farmbench/engine/food-safety.ts#apiarySaleBlocked` residue branch).
- **Exact fix**: require a persisted residue test result for a honey lot of that colony (passed, tested, newer than the violation); accept `sampleId`, not `verified`; echo caller `verified` as ignored.
- **Negative regression**: violation active -> `clear_honey_residue {verified:true}` refused; sale stays blocked.
- **Positive regression**: paid test -> clear by sample id -> one clearance, fee once, withdrawal unaffected.

## F-11-02 - Low - drying removes the wet-holding history with the clock
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/drying.ts#clearWetClockIfDry`.
- **Effect**: residual disclosure of wet exposure is lost after drying; grade and heat-damage stamps still carry the priced result.
- **Exact fix**: retain a bounded history stamp while clearing the active clock.
- **Negative regression**: wet-hold then dry -> active clock gone, history stamp present, grade unchanged by the stamp.
- **Positive regression**: never-wet lot -> no stamp.

## F-11-03 - Low - treatment ids can collide within one group and tick
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-health.ts#recordTreatment` id `TRT-<groupId>-<startedTick>` with optional suffix.
- **Exact fix**: always append a deterministic suffix or assert uniqueness.
- **Negative regression**: two courses same group/tick -> distinct ids; withdrawal uses the longer.
- **Positive regression**: one course keeps the documented id.
