# Gate 2 - Immediate and stateful

**Verdict: Fully functional.**

Each failure stamps a persisted legacy field carrying cause identity and, where it matters, an absolute year/day ordinal. The stamps are fields on `FarmState`, not ephemeral Night scratch (`src/farmbench/engine/finance/night-context.ts#FinanceNightContext` never enters farm state).

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`/tillage orders (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); `manage_livestock` feed (`src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`); `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts#marketsToolEntries`); `prune_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`). |
| Registration and availability predicate | `TOOL_REGISTRY` superset; `availableToolsForState` phase/domain filter; livestock actions require the livestock domain. |
| Handler | `manageLivestock` (feed/sell), field-work order handlers, `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts#signForwardContract`). |
| Engine mutation | `src/farmbench/engine/crop-operations.ts` writes `compaction`, `deepCompaction`, `rootingDepthCm`, `weedSeedbank`, `lastTillageYearIndex/Day` (lines 1940-1981, 2025); `src/farmbench/engine/livestock-movements.ts#transferMaterialVectorExposure` writes `materialVectorEpisodeIds` on the herd and appends `HealthEpisodeState` with `startedYearIndex`/`startedDay`; `src/farmbench/engine/marketing-contracts.ts` writes `receivableCents`, `paymentYearIndex`, `paymentDay`, and `counterpartyStanding`; `src/farmbench/engine/perennial-blocks.ts#recordBlockWinterInjury` writes `frostInjuryPct` and `lastFrostInjuryYearIndex`. |
| Scheduler/Night caller | `src/farmbench/engine/agronomy.ts` dynamics (`advanceWeedSeedbank`, `decayHerbicideCarryover`, compaction relief at Night), `src/farmbench/engine/finance-system.ts#createFinanceSystem` Night passes, `src/farmbench/engine/market-system.ts` (line 548). |
| Persisted state | `FieldState` (`weedSeedbank`, `herbicideCarryover`, `compaction`, `deepCompaction`, `rootingDepthCm`, `fieldHistory`, `perennialBlock`), `HerdState.disease`/`quarantineUntilDay`/`materialVectorEpisodeIds`, `HealthEpisodeState` (`herdId`, `startedYearIndex`, `startedDay`, `materialLotId`, optional `endedYearIndex`/`endedDay`), `market.contracts[].receivableCents`, `extendedSystems.marketSalePaths.counterpartyStanding`. |
| Observation/alert | `weedManagementAlerts` reads the persisted seedbank/carryover; `deepCompactionCarryoverAlerts` reads `field.deepCompaction`; apiary taint alert reads persisted storage fields. |
| Recovery action | Deep rip, prune, treatment, repayment, waste collection. |
| Buyer/disposal gate | `livestockSaleGate` reads `healthEpisodes` and herd stamps; `buyerStandingBlock` reads standing. |
| Ledger/NAV settlement | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` reads `compaction`/`deepCompaction`/standing; `postLedgerEntry` for penalties. |
| Exact source symbols | `src/farmbench/engine/state/field-state.ts#FieldState`; `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`; `src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode`; `src/farmbench/engine/crop-operations.ts` (tillage write). |
| Evidence class | source-verified. |

## Proof
- Stamps carry year/day identity: `HealthEpisodeState.startedYearIndex/startedDay` (`livestock-movements.ts`, lines 624-632); `lastTillageYearIndex/lastTillageDay` (`crop-operations.ts`, lines 1985-1986); `quarantineUntilDay` is an absolute `yearIndex*365+day` ordinal (`registry-livestock-sales.ts#quarantineHerd`, line 1713-1717).
- Greenhouse faults and other seams use absolute ordinals too (`FieldState.greenhouseClimate.fault.untilDay` documented as `yearIndex * 365 + day` in `field-state.ts`).
- The destructive bypasses are later gates (5 and 7): the stamp is persisted, but the episode's identity is bound to one herd id.
