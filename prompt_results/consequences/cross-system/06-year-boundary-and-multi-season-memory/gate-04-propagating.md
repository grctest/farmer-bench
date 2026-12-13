# Gate 04 — Propagating

Legacy reaches next-year fields, herds, lots, buyers and payables through persisted ids.

## Trace tuple

- **Public tool/action and schema**: next-year plant/sell/borrow actions.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: downstream consumers.
- **Engine mutation**: next-year state.
- **Scheduler/Night caller**: all systems.
- **Persisted carrier → live reader**: `FieldState.fieldHistory`/`weedSeedbank`/`deepCompaction` → [[src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor]], [[src/farmbench/engine/yield.ts#soilMemoryYieldFactor]], [[src/farmbench/engine/scoring.ts#computeNav]]; `HealthEpisodeState`/`HerdState.disease` → [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]]; `LedgerState`/obligations → [[src/farmbench/engine/finance-system.ts#createFinanceSystem]]; standing → [[src/farmbench/engine/community.ts#communityStandingMultiplier]].
- **Observation/alert**: next-year notices with `daysUntilYearDay`.
- **Recovery action**: rip/prune/repay/treat.
- **Buyer/disposal gate**: `livestockSaleGate`, [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Exact source symbols**: [[src/farmbench/engine/buyer-standing.ts#buyerStandingKey]], [[src/farmbench/engine/marketing-contracts.ts#settleDueCollections]].
- **Evidence class**: source-verified.

## Assessment

Each legacy has a live post-boundary reader in grading, sale refusal, finance or standing. Rotation history is capped at four seasons (`field-history.ts:48`) and the largest published rotation interval is 3 years (`ROTATION_INTERVAL_YEARS`), so the window is sufficient. No missing reader was found.

**Result: PASS.**
