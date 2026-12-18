# Verification - year boundary and multi-season memory

## Run identity
Seed `1`, opening `standard`, ruleset `realism_v1`, observability `full`, livestock detail `herd` (prompt default; the single realism mode resolves `individual` unless overridden), perturbation `baseline`, difficulty `standard`, stance `pragmatist`, base horizon 365 days with a 730-day claim horizon. Repeat seeds `2`/`3` are required for gate-10 claims and were not executed.

## Source-derived checks performed
All checks are **source-verified** reads of `src/farmbench/**` in this session; none executed code.

### Clock and tick
- `src/farmbench/engine/clock.ts#advancePhase` (lines 99-131): day 365 wraps to `yearIndex + 1`, day 1, morning; `clockAtTick` (82-97) reconstructs any tick; validation rejects invalid year/day/phase.
- `src/farmbench/engine/tick.ts#runTick` (83-120): the clock advances exactly once per tick before the systems; `CANONICAL_SYSTEM_ORDER` is fixed (26-43); invariants run after the systems.
- `src/farmbench/engine/facade.ts#endPhase` (297-347): returns a bankrupt run unticked; validates on Night close.
- `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` (line 9): equals `DAYS_PER_CROP_YEAR`; a season planning constant, not an engine stop.

### Soil legacy
- `src/farmbench/engine/agronomy.ts` (1481-1497, 1579-1587): seedbank growth and herbicide decay run every tick with fractional days; surface compaction decays 0.999/night (not when wet).
- `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (1263-1280), `#projectWeedSeedbank` (1287-1335), `#decayHerbicideCarryover` (1338-1354): clamped writers; the projection is pure.
- `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` (150-207) has exactly one caller, `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts` (2790-2824); `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (line 609) reads the raw field. **Conclusion: F-06-01 still open.**
- `src/farmbench/engine/crop-operations.ts` (1931-1951, 1940-1981, 2025): tillage is the only deep-compaction writer; a deep rip relieves it.

### Waste collection (prior finding re-check)
- `src/farmbench/engine/waste-system.ts#wasteDayOrdinal` (126-132), `#collectionMissed` (163-173), `#advanceWasteNightTick` (487-539): absolute ordinals and a due-ordinal marker. Live readers in `src/farmbench/engine/automation.ts` (467) and `src/farmbench/tools/registry/operations.ts` (180). **Conclusion: prior F-06-02 resolved.**

### Disease, episodes and sale gate
- `src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode` (607-639), `#activeMaterialVectorEpisode` (704-727), `#MATERIAL_VECTOR_MARKER_FRESH_DAYS` (730), `#migrateHerdHealthStamps` (740-785).
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (471-611): clinical sickness, standstill, quarantine ordinal, episode, marker, withdrawal.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#migrateRetiredHerdStamps` (1736-1808) and the call in `#buyLivestock` (2264-2286).
- No writer of `HealthEpisodeState.endedYearIndex`/`endedDay` exists (only the reader at `livestock-movements.ts` 718-721). **Conclusion: F-06-03 still open.**

### Perennials
- `src/farmbench/engine/perennial-blocks.ts#careSeasonStartYear` (366-374), `#lastPruneSeasonStartYear` (377-395), `#perennialBlockFactor` (1466-1515), `#perennialBlockAlerts` (1648-1739), `#recordBlockYield` (648-688), `#recordBlockWinterInjury` (696-718), `#MAX_BLOCK_YIELD_HISTORY` (261). Wrap-around care windows and yield history persist by year key.

### Rotation, history and stored lots
- `src/farmbench/engine/field-history.ts#withFieldHistory` (24-46), `#hasHistoryRecordForCropYear` (54-64), `#mergeFieldZoneHistoriesToField` (347-367), `#unharvestedCarryoverFitnessFactor` (745-777), `#plowObligationFromHistory` (802-820).
- `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (1680-1696, max 3), `#refinedRotationQualityFactor` (643-678), `#advanceStoredCropQuality` (1264-1295, absolute ordinal).
- Live callers: `plantingRotationQuality` in `src/farmbench/tools/registry-work-order-planting.ts` (1537, 2112); `withFieldHistoryOncePerCropYear` in `src/farmbench/engine/crop-completion.ts` (1616).

### Debt, receivables and standing
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (66-315), `#uncoveredObligationOnceKey` (333-338), `#postUncoveredObligation` (342-389), `#leaseRentNight` (393-497).
- `src/farmbench/engine/credit.ts#applyOverdraftDistress` (706-776), called by `src/farmbench/engine/finance/lending-night.ts` (167).
- `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` (323-371), deferred payment settlement (863-935), buyer default (936-1038), forward shortfall (1340-1450); called from `#settleDueForwardContracts` (1040), itself called by `src/farmbench/engine/market-system.ts` (548).
- `src/farmbench/engine/buyer-standing.ts#buyerStandingKey` (27-31), `#getBuyerStanding` (153-214), `#buyerStandingBlock` (222-235); `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (1023-1117).
- `src/farmbench/engine/community.ts#resetFoodBankIntake` (325-341), `#deriveDonationTransferId` (265-271), `#averageCommunityStanding` (343-354).

### Observation and persistence
- `src/farmbench/engine/observe.ts#v6ObservationViews` (221, 568-570): unwrapped `clock.day + offset` -> `dailyWeather` throws at day >= 360 (`src/farmbench/engine/weather.ts`, 419-426). **Conclusion: F-06-04.**
- `src/farmbench/engine/observe-views.ts` (5184-5234): notice projection uses `state.clock.yearIndex` for `date` (F-06-06); `MAX_OBSERVED_NOTICES` = 100.
- `src/farmbench/engine/observe-alerts.ts#resolveDate` (317-338), `#daysUntilYearDay` (575-582), `#namedDeadlines` (590-611), `#perennialPaybackAlerts` (1112-1143), `#weedManagementAlerts` (2510-2588), `#deepCompactionCarryoverAlerts` (2790-2824).
- `src/farmbench/engine/state/record-state.ts#NoticeState` (33-45): `yearIndex` required.
- `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (62-107), `#persistLedgerAndEvents` (142-230), `#parseSnapshotRow` (331-360): whole state, hash on write, recompute on read, invariants on read.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` (1291-1367), `#terminalSettlementPayout` (1694-1759), `#bankruptcyReason` (1788-1806); `src/farmbench/engine/state/nav.ts#navFor` (33-41), `#terminalNavCents` (71-76).

## Authorized probe evidence
None. No probe was authorized for this audit, so no dispatcher calls, hashes or per-tick digests were recorded. `src/farmbench/engine/authorized-probe.ts#assertProbeAuthorized` gates recording on explicit operator authorization and was not exercised.

## Replay / year-boundary assertions
- The clock wrap is a single monotonic transition; there is no state reset at day 365 in the tick path (source-verified).
- Snapshots serialize the whole state and verify the canonical hash on read; a persisted legacy cannot be dropped by reload (source-verified).
- Ledger once keys are scoped by source and crop year; replay of the same Night cannot double-post; a new year can post a new obligation (source-verified).
- Buyer standing, contract receivables, field history, perennial blocks, weed seedbank and herbicide carryover are persisted fields with live post-boundary readers (source-verified).
- **Counterexamples found:** observation faults at day 360-365 (F-06-04); material-vector episode orphaned by herd replacement and never ended (F-06-03); deep-compaction carry not applied (F-06-01); honey storage age reset at day 1 (F-06-05); prior-year notice dated into the current year (F-06-06).

## Explicit non-re-probed statements
- No tests, lint, typecheck, `lat check`, full check, dispatcher probe or live model provider was run.
- No 365-day or 730-day execution was performed; every carryover and terminal-state claim is source-derived.
- Seeds 2 and 3 were not executed; determinism is argued from `src/farmbench/core/rng.ts#uniform` (stateless, seed/stream/day/phase/index addressed) and canonical hashing, not measured.
- Weather day draws are year-agnostic except for the year-selected climate regime, so a second year re-uses day-of-year draws; this is a coverage caveat for any 730-day economic claim.
