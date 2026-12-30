# Stage 2 — Daily generation and storage dynamics

## Scope

Verify `dailyManureKg` and `advanceManureStorageNight` (called from `finance-system.ts`) add manure by animal unit, apply pit capacity and the 12,000¢ overflow fine, and persist the balance across a tick and a year boundary.

## Evidence matrix

| Gate | Trace |
|---|---|
| Exposed / reachable | `manage_manure action:status` reads current fill and `nightFillKg`; no separate generation action; the Night pass runs automatically after `createFinanceSystem` reaches its storage slot (`source-verified`). |
| Generation estimator | `dailyManureKg` sums `manureForDays(calibratedSpecies(speciesId), head, 1)` over herds (`source-verified`). This is labelled `calibrated_per_head`. The Night fill does **not** use it: it uses `manureReconciliation(state).fillKg`, i.e. the live herd-pool delta, labelled `herd_pool_delta` (`source-verified`). |
| Executed | Night `createFinanceSystem` calls `advanceManureStorageNight(next, ctx.clock, ctx.seed)` after advice/market passes and before covenant finalization (`src/farmbench/engine/finance-system.ts`). It draws same-day applications, fills available headroom proportionally across facilities, clamps level at capacity, and removes the unaccepted `clampLossKg` from the herd pool (`source-verified`). |
| Capacity / overflow | Capacity is `facility.capacityKg`. Accepted mass is distributed by each facility's share of total headroom. When `clampLossKg > 0` and a facility reaches capacity, `pay` debits the kind's `overflowFineCents` (pit = 12,000¢) to `fines` once per facility episode (until level falls to ≤ 90% freeboard and the mark clears) and appends a `MANURE_OVERFLOW` notice (`source-verified`). |
| Persisted state | `facility.levelKg` and `massLedger.filledKg/clampLossKg/appliedKg/hauledKg/windrowFeedKg` persist in `extendedSystems.manureStorage`; `manureStorageLastHerdKg` and `manureOverflowMarks` persist on `extendedSystems` (`source-verified`). |
| Tick / year boundary | `advanceManureStorageNight` is keyed off the persisted `manureStorageLastHerdKg`; it does not reset on day 365. `appliedTodayKg` compares `yearIndex` and `day`, so an application on the same crop day in the next year is still treated as a fresh application. `assertManureStorageState` accepts hauls for any prior year up to `state.clock.yearIndex` and checks per-year caps (`source-verified`). |
| Observation | `manage_manure status` publishes `dailyGenerationKg`, `generationEstimator`, `nightFillKg`, `nightFillEstimator`, per-facility `levelKg`/`freeboardKg`/`daysToFull`, `massLedger`, and `alerts` (`source-verified`). `manureReadinessObservation` and `scout_field` publish fill/days-to-full (`source-verified`). |
| Ledger / NAV | Overflow fine posts `fines` debit / `cash` credit; `massLedger` is a physical reconciliation, not a second nutrient ledger (`source-verified`). Facility condition is written down by `structuresWearNight` every 30th day; NAV uses `registrationCost × condition/100` (`source-verified`). |
| Evidence class | All `source-verified`; existing tests in `tests/unit/engine/manure-storage.test.ts` are `committed-artifact` only and were not executed. |

## Trace

- **Public tool/action:** `manage_manure action=status`; `scout_field`; `get_observation`.
- **Availability:** `manage_manure` phase `M/A/E`; `scout_field` phase `M/A/E`; `advanceManureStorageNight` is system-owned (Night).
- **Handler:** status branch of `manureStorageToolEntries`; no direct generation action.
- **Engine mutation:** `advanceManureStorageNight` → `drawManureFromStorage`, `pay`, `withMassDelta`, `removeManureFromPool`.
- **Night caller:** `createFinanceSystem` in `src/farmbench/engine/finance-system.ts` (phase `night`).
- **Persisted state:** `manureStorage.facilities[].levelKg`, `massLedger`, `manureStorageLastHerdKg`, `manureOverflowMarks`.
- **Invariant:** `assertManureStorageState` (bounds, unique ids, overflow marks name live facilities, mass ledger reconciliation).
- **Observation:** `manureReadinessObservation`; `manureAlerts`; `manage_manure status`.
- **Ledger / NAV:** overflow fine via `postLedgerEntry`; facility value via `manureFacilityNavValueCents`; condition wear via `structuresWearNight`.
- **Exact symbols:** `dailyManureKg`, `advanceManureStorageNight`, `manureReconciliation`, `manureStorageFor`, `drawManureFromStorage`, `removeManureFromPool`, `daysToFull`, `manureStorageSafe`, `structuresWearNight`, `manureFacilityNavValueCents`.
- **Evidence class:** `source-verified`.

## Notes

- The two estimators can differ because `calibratedSpecies` maps the catalog `feedlot` id to `beef_cow_calf` (25 kg/head/day) instead of `beef_feedlot` (20) — **PIT-07 (Low)**.
- `manureStorageLastHerdKg` is set to the post-clamp herd pool, so the same accepted kilograms are represented once in the herd pool and once in the storage view; a field application draws from both through `removeManureFromPool` + `drawManureFromStorage`, preserving one mass authority (`source-verified`).

## Verdict

**Fully functional (source-only)** — generation, capacity, overflow fine and persistence are live; see PIT-07 for the estimator mapping drift.
