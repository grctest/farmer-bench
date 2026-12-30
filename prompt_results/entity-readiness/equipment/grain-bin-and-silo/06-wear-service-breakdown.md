# Stage 6 — Wear, service and breakdown

**Stage verdict: Partially functional — the `grain_bin` failure step is live; the `silo` failure step is inert (F-02).**

## Evidence matrix

| Check | Result | Source | Evidence |
|---|---|---|---|
| condition 70 at start | yes | `scenario.ts:133` | source-verified |
| `grain_bin` due day 160, `silo` due day 210 | yes | `infrastructure-service.ts:47-60` | source-verified |
| seeded inspection failure flips `failed` | yes — `advanceInfrastructureNight` rolls `risk` above due day | `infrastructure-assets.ts:3379-3418` | source-verified |
| failed `grain_bin` raises spoilage 1.25× (`.25` step) on the linked bin | yes — `failedStorageSpoilageFactor(next, structure.id)` in Night | `infrastructure-assets.ts:1387-1425`; `market-system.ts:652` | source-verified |
| failed `silo` raises spoilage | **no** — no structure links to `silo`; all callers pass a structure id | `infrastructure-assets.ts:1405-1423` | source-verified (F-02) |
| due day is observable | yes — `AssetWatchView` `dueDay`/`daysUntilDue`; `grainStorageView` `inspectionDueDay`/`inspectionDue` | `observe-views.ts:3700-3780`; `observe-views-slices.ts:268-281` | source-verified |
| failed bin refuses new storage | yes — `store_grain` returns `STRUCTURE_FAILED` | `storage.ts:2684-2694` | source-verified |
| condition decays with weather | yes — storm/flood reduce condition with resale write-down | `infrastructure-assets.ts:1536`, `:2057` | source-verified |
| condition decays with use | limited — no separate per-night use-wear for structures (machines only) | — | source-verified |
| `assertInfrastructureState` validates inventory | yes via invariant hub | `invariants.ts` | source-verified |

## Trace

| Link | Symbol |
|---|---|
| Public reads | `get_infrastructure_status` / asset watch, `get_structure_status`, `get_storage_status` |
| Handler | night automation → `advanceInfrastructureNight`; `store_grain` failure gate |
| Engine | `advanceInfrastructureNight`, `failedStorageSpoilageFactor`, `infrastructureOverdueDays` |
| Scheduler/Night caller | `scheduler/index.ts:2326` → `automation.ts#runNightAutomations` → `advanceInfrastructureNight` (`:574`) |
| Persisted | `asset.failed`, `failedYearIndex/Day`, `conditionPct`, `lastInspected*`, `lastDueNoticeYearIndex`; structure `condition`, `stormDamagePct` |
| Observation | `AssetWatchView.serviceState` (`blocked` → `repair_infrastructure_asset`), notice codes `INFRASTRUCTURE_FAILED` (`observe-alerts.ts:5609`) |
| Ledger/NAV | condition write recomputes resale (`applyStructureConditionWrite`); NAV reads it |
| Gaps | failed silo inert (F-02); no structural use-wear |

## Notes

- Inspection failure risk is seeded from `(yearIndex, asset.id)` via the
  `machinery` stream, so it is deterministic per seed.
- Because no structure links to `silo`, the silo asset is only visible as a
  blocked `silo` asset row in the asset watch and never gates storage.
