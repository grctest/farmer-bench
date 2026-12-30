# Stage 2 — Daily generation and storage dynamics

## Scope

Verify `dailyManureKg` and `advanceManureStorageNight` (called from `finance-system.ts`) add manure by animal unit, apply the stockpile capacity and overflow fine, and persist the balance across a tick and a year boundary.

## Trace

| Item | Evidence (current source) | Class |
|---|---|---|
| Population estimator | `dailyManureKg` (`src/farmbench/engine/manure-storage.ts:525`) sums `manureForDays(calibratedSpecies(speciesId), head, 1)`; exposed as `status.dailyGenerationKg` with `generationEstimator: 'calibrated_per_head'` | source-verified |
| Night caller | `createFinanceSystem` (`src/farmbench/engine/finance-system.ts:184`) calls `advanceManureStorageNight(next, ctx.clock, ctx.seed)` on the Night phase, after consultation/advice and before market rhythm/covenants | source-verified |
| Generation authority | `advanceManureStorageNight` (`manure-storage.ts:556`) uses `manureReconciliation(state).fillKg = max(0, herdKg − lastHerdKg)` (`:445-462`), not the per-head estimator, so the fill and the pool cannot diverge; `status` labels both (`nightFillEstimator: 'herd_pool_delta'`) | source-verified |
| Drawdown | `drawManureFromStorage(state, appliedTodayKg(state, clock), 'applied')` (`:565-568`); `appliedTodayKg` (`:534-554`) reads the same-day `manureApplicationRecords` **not** already flagged `storageDrawn` (`DrawnApplicationRecord`) | source-verified |
| Capacity and clamp | headroom = Σ max(0, capacity − level); `acceptedKg = min(generation, headroom)`; `clampLossKg = generation − acceptedKg`; accepted mass is split pro-rata by facility headroom (`:570-590`) | source-verified |
| Overflow fine | for a facility that reaches capacity with `clampLossKg > 0`, the first time an id enters `manureOverflowMarks` posts `MANURE_STORAGE_KINDS[kind].overflowFineCents` (= 8,000 for stockpile) through `pay(..., 'fines')` and appends `MANURE_OVERFLOW` notice (`:591-620`); the mark clears once level ≤ 90% capacity (`MANURE_PROVISIONAL_FREEBOARD_PCT = 0.1`) | source-verified |
| Pool reconciliation | `removeManureFromPool(stored, clampLossKg)` (`:683`) debits only the unaccepted overflow from the herd pool; `manureStorageLastHerdKg` is re-stamped to the post-overflow pool (`:686-694`) | source-verified |
| Persistence | `facilities`, `windrows`, `hauls`, `massLedger` and `manureStorageLastHerdKg` are persisted on `extendedSystems`; the field/facility level survives day and year rollovers (no day-based reset) | source-verified |
| Compost cure | in the same Night pass, `windrow.turnCount >= COMPOST_TURNS_REQUIRED` (3) and `age >= COMPOST_CURE_DAYS` (60) flips `cured`; temperature is seeded on the `manure.compost` stream (`bernoulli(0.4, …)`/`uniform(…)`, `:620-672`); cure labour `COMPOST_CURE_LABOUR_HOURS = 2` is charged once via `pay(..., 'labor')` | source-verified |
| Invariant | `assertManureStorageMassConservation` (`manure-invariants.ts:322`) reconciles level against `filled − applied − hauled − windrowFeed − clampLoss` within 1 kg and windrow feedstock ≤ `windrowFeedKg + 1`; `assertManureStorageState` (`invariants-extra.ts:1500`) bounds level ≤ capacity | source-verified |
| Observation / alerts | `manureAlerts` (`manure-storage.ts:1162`) emits near-capacity (`fill ≥ 0.8` or `daysToFull ≤ 7`), insufficient-freeboard (`manureStorageSafe`), reconciliation, MMP-overdue, cured and turn-due alerts; merged into `buildObservationTail` (`observe-views.ts:7625`) | source-verified |
| Ledger | overflow fine: `fines` debit / `cash` credit; cure labour: `labor` debit / `cash` credit; both via `postLedgerEntry` | source-verified |

## Gaps found in this stage

- **STK-01 (High):** a stockpile that overflows records an id in `manureOverflowMarks`; if the agent then hauls it empty and calls `manage_manure action=dispose` on the same crop day (before the next Night clears the mark), the mark still names the removed facility and `assertManureStorageState` (`invariants-extra.ts:1549`) rejects the call.
- **STK-15 (Low):** `calibratedSpecies` (`manure-storage.ts:293-302`) has no `feedlot` branch, so feedlot cows fall through to the 25 kg/head/day `beef_cow_calf` baseline instead of the calibrated `beef_feedlot` 20 kg/head/day.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `advanceManureStorageNight` is internal; the agent reads `status`/observation |
| Reachable | Pass | runs every Night when a facility exists |
| Executed | Pass | live caller in `createFinanceSystem` |
| Effective | Pass | herd-pool delta fills storage; overflow debits pool and fines cash |
| Observable / recoverable | Pass | reconciliation, freeboard, overflow notices and alerts |
| Settled / durable | Pass | ledger once; mass ledger invariant; state persists across year boundary |
| Repeatable / economical | Pass | no per-day reset; overflow mark clears below 90% |

## Verdict

**Fully functional (source-only)** — the fill, capacity, overflow fine and mass balance are live and conserved; the overflow-mark interaction with `dispose` is recorded under STK-01.
