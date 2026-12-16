# Gate 4 - Propagating

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Working next-year reads: `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` and `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` read persisted soil/history; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` reads persisted disease/withdrawal; `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`/`#getBuyerStanding` carry standing; `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` settles receivables; `src/farmbench/engine/finance-system.ts#createFinanceSystem` settles payables.
- **Gap F-06-03 (Medium)**: a confirmed health episode does not reach the replacement herd because `src/farmbench/engine/livestock-movements.ts#activeMaterialVectorEpisode` matches `herdId`, which `#migrateHerdHealthStamps` does not re-key.
- **Gap F-06-01 (High, repeat)**: the 0.9 carry is disclosed, not settled, so next-year NAV/stand do not read the claimed decay.
