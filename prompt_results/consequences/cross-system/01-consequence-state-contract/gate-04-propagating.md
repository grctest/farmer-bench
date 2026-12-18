# Gate 4 — Propagating

**Required proof:** the cause reaches another entity only through a real persisted coupling field and a live reader.

**Verdict: Partially functional** (source-verified). Coupling fields exist and are read, but a material-vector episode does not follow the herd it belongs to when that herd is replaced (F-01-02).

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action:feed` with a contaminated lot · `buy_livestock` with `replacesHerdId`/`retiredHerdId`/`replacedHerdId` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`) · product sales creating lots with lineage |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState` (livestock domain) |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (feed) · `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (replacement path lines 2086-2286) |
| Engine mutation | `src/farmbench/engine/livestock-movements.ts#transferMaterialVectorExposure` → `#appendMaterialVectorEpisode` writes `HealthEpisodeState { herdId, materialLotId, vectorKind:'material', startedYearIndex, startedDay }`; `#migrateHerdHealthStamps` carries `materialVectorEpisodeIds` to the replacement |
| Scheduler/Night caller | Night livestock tick detects exposure (`src/farmbench/engine/livestock-tick.ts` lines 1971-1980) and appends the herd marker; the sale gate reads the episode |
| Persisted state | `FarmState.healthEpisodes` (`src/farmbench/engine/state/types.ts` line 549) · `HerdState.materialVectorEpisodeIds` · `InventoryLotState.sourceHerdId`/`origin.herdId` · `HerdState.movements` |
| Observation/alert | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` refusal reason names the episode and lot; `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Recovery action | none bound to the episode (see F-01-02) |
| Buyer/disposal gate | `#livestockSaleGate` lines 554-592 (`QUARANTINE_BLOCK` for an active episode and for a fresh marker) |
| Ledger/NAV settlement | herd value remains in NAV; refusal blocks sale, so no cash posting happens on the blocked path |
| Exact source symbol | `src/farmbench/engine/livestock-movements.ts#activeMaterialVectorEpisode`, `#appendMaterialVectorEpisode`, `#migrateHerdHealthStamps`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Evidence class | source-verified |

## Finding in this gate

- **F-01-02 (High):** `activeMaterialVectorEpisode` matches `episode.herdId === herdId`. `migrateHerdHealthStamps` copies the marker list but never re-keys open `healthEpisodes` from the retired id to the replacement id. After the 14-day `MATERIAL_VECTOR_MARKER_FRESH_DAYS` window, the replacement herd is saleable while the episode is still open against the retired id. No writer sets `HealthEpisodeState.endedYearIndex`/`endedDay` (grep over `src/farmbench`: zero writes), so the episode can never be cleared either; and `appendMaterialVectorEpisode` slices `healthEpisodes` to `FOUNDATION_BOUNDS.maxHealthEpisodes` (64), dropping the oldest even when open. Details and regressions in `findings-and-fixes.md`.

## Real couplings verified

- Product lot → source herd: `InventoryLotState.sourceHerdId`/`origin.herdId` is walked by `src/farmbench/engine/food-safety.ts#lotSourceHerdIds` (8 hops, cycle-guarded) and read by `#lotWithdrawalClock`, `#matchingWithdrawalActive` and `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock`.
- Contaminated material lot → herd: `HealthEpisodeState.materialLotId` + `herdId` (the finding above is the persistence gap, not the coupling).
- Co-stored lot → lot: `src/farmbench/engine/drying.ts#applyCoStoredRiskIndexesNight` writes `coStoredMateRiskIndexes`, read by `#effectiveGradeForLot` through `#coStoredMycotoxinRisk`.
