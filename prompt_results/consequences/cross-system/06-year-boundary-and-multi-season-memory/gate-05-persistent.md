# Gate 5 - Persistent

**Verdict: Partially functional.**

Every listed stamp survives tick, phase and day-365 rollover in the state/persistence path; one stamp's *gate identity* does not survive a herd replacement, and one storage clock resets at day 1.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `get_herd_status` reads; herd replacement through `buy_livestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`). |
| Registration and availability predicate | Observe tools phase `*`; `buy_livestock` in the livestock domain (requires the livestock enterprise). |
| Handler | `buyLivestock` merges/creates a herd and calls `migrateRetiredHerdStamps` (lines 1736-1808, invoked at 2264-2286). |
| Engine mutation | `src/farmbench/engine/clock.ts#advancePhase` rolls day 365 into `yearIndex + 1`, day 1 (lines 122-130). `src/farmbench/engine/tick.ts#runTick` advances the clock first and then runs the fixed system set; no system deletes a persisted legacy field. |
| Scheduler/Night caller | `runTick` with `CANONICAL_SYSTEM_ORDER`; `src/farmbench/engine/facade.ts#endPhase` drives it and caches snapshots. |
| Persisted state | Whole `FarmState` serialized canonically; snapshots store `year_index`, `day`, `phase` columns and the full `state_json` (`src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, lines 62-107). |
| Observation/alert | `NoticeState.yearIndex` is required on every notice (`src/farmbench/engine/state/record-state.ts`, lines 33-45); carryover alerts re-derive from persisted fields each round. |
| Recovery action | Vet treatment, prune, deep rip, repayment. |
| Buyer/disposal gate | `livestockSaleGate` re-reads persisted herd fields each call; no cached verdict is accepted from a caller. |
| Ledger/NAV settlement | `src/farmbench/engine/scoring.ts#computeNav` folds `FarmState` directly; no year-local counter. |
| Exact source symbols | `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow`; `src/farmbench/engine/livestock-movements.ts#activeMaterialVectorEpisode`, `#migrateHerdHealthStamps`; `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`. |
| Evidence class | source-verified. |

## Proof
- The year wrap is a single clock transition; there is no `reset`/`clear` of `fields`, `livestock`, `inventory`, `ledger`, `market.contracts`, `marketSalePaths`, `programsState` or `finance` at day 365 in the tick path. Day-365 special cases re-key on year stamps instead: insurance `settledYear === clock.yearIndex` (`src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`), apiary `winterLossAppliedYearIndex` (`src/farmbench/engine/bees.ts`), property tax `propertyTaxAccrualYearIndex` (`src/farmbench/engine/property-tax.ts#applyPropertyTax`).
- Snapshot read recomputes the canonical hash and rejects a mismatch, then re-runs `assertStateInvariants` (`parseSnapshotRow`, lines 338-360), so a persisted stamp cannot be silently dropped by a reload.
- `NoticeState.yearIndex` is required, and the standing-reload invariant pins that standing keys survive a snapshot write/parse round trip (`src/farmbench/engine/state/invariants-standing-reload.ts#assertStandingReloadRoundTrip`, committed-artifact via `lat.md/invariants.md`).
- Stored-lot quality shrink uses absolute ordinals (`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, lines 1264-1270 and 1284-1295), so day 365 -> day 1 continues rather than restarting.

## Gaps
- **F-06-03 (High):** `HealthEpisodeState` rows are keyed by exact `herdId` (`src/farmbench/engine/livestock-movements.ts#activeMaterialVectorEpisode`, lines 704-727). `#migrateHerdHealthStamps` carries `disease`, `quarantineUntilDay`, outstanding treatments and `materialVectorEpisodeIds` to the replacement herd (lines 740-785), but nothing re-keys the open episode. After `MATERIAL_VECTOR_MARKER_FRESH_DAYS` (14, line 730) the replacement herd passes the marker check, while the episode still names the retired herd id. No writer ever sets `endedYearIndex`/`endedDay`, so the episode also has no clearance path.
- **F-06-05 (Medium):** honey `storageDays` is forced to 1 whenever `day === 1` (`src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage`, line 373), so persisted storage age does not survive the boundary.
- Notices are retained in `state.notices` without a year-boundary reset (good for memory), but the observation projection resolves their `date` from the *current* year (F-06-06, gate 6).
