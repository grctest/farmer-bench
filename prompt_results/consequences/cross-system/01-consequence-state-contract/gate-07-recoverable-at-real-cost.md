# Gate 7 - Recoverable at real cost

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Reachable paid recovery: `src/farmbench/engine/livestock-health.ts#recordTreatment` (treatment course + withdrawal), `src/farmbench/engine/drying.ts#dryGrainLot` (moisture-removing batch, resets loss share and aging clock), `src/farmbench/engine/machinery.ts#repairMachine` (bounded condition gain for a quote), `src/farmbench/engine/shop.ts#completeRepairJob` (applies the same `repairMachine` gain after downtime), `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`, `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot`.
- Once-only: treatment claims use `src/farmbench/engine/care.ts#careTaskClaimedThisTick`/`#careTaskClaimedThisDay`; drying fuel/fee post behind `src/farmbench/engine/drying.ts#dryerBatchOnceKey`; repairs settle through `src/farmbench/engine/ledger.ts#repairLedgerOnceKey` (committed-artifact, `lat.md/finance.md`).
- History retained: withdrawal survives treatment (`src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`), heat damage stamps persist (`InventoryLotState.heatDamageApplied`), repaired machines keep lower condition (`#withRecomputedResale`).
- **Gap F-01-04 (High, repeat)**: `clear_honey_residue` is a recovery action whose gate is the caller's `verified` boolean, not a persisted test outcome. A retry with the same boolean clears the flag for free after the first clearance; a false attestation clears it without any re-sample.
- Caps: `src/farmbench/engine/upkeep.ts` and `src/farmbench/engine/finance-upkeep.ts#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP` bound deferred-upkeep posting.

Residual: recovery is bounded (partial condition gain, withdrawal still blocks sale), which is the required behaviour.
