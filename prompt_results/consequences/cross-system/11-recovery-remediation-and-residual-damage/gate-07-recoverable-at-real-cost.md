# Gate 7 - Recoverable at real cost

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Reachable paid remedies: `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`, `src/farmbench/engine/machinery.ts#repairMachine`, `src/farmbench/engine/drying.ts#dryGrainLot`, `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot`, `src/farmbench/engine/perennial-blocks.ts#removeBlock`.
- Once-only: treatment claims (`src/farmbench/engine/care.ts#careTaskClaimedThisTick`), drying batch key, repair ledger keys, custom-work keys (`src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`), prevented-planting key.
- **Gap F-11-01 (High)**: `clear_honey_residue {verified:true}` clears a persisted violation for free.
- Bounded gain everywhere else: withdrawal still blocks; repaired machine keeps lower condition; dried lot is priced at its persisted post-dry grade.
