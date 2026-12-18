# Stage 2 — Daily generation and storage dynamics (`lagoon`)

**Verdict: Pass.** **Evidence class: source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Exact evidence |
|---|---|---|
| Per-head generation | Pass | `dailyManureKg` = `round(Σ herd manureForDays(calibratedSpecies(species), head, 1))` (`manure-storage.ts:528-536`); labelled `calibrated_per_head` in status (`:219-220`). |
| Herd pool accrues daily | Pass | `livestock-tick.ts:1650` supplies `manureKgPerHead: animal.daily_manure_kg_per_head / 4` each of the four phases; `livestock.ts:318` accumulates `manureKg += head × update.manureKgPerHead`. |
| Night caller live | Pass | `advanceManureStorageNight` imported and called at `finance-system.ts:48,186` inside `createFinanceSystem().run`, gated on `clock.phase === 'night'` (`:139-142`). |
| Capacity & overflow fine applied | Pass | `advanceManureStorageNight` (`manure-storage.ts:559-701`); headroom-proportional fill (`:573-589`); fine `MANURE_STORAGE_KINDS[facility.kind].overflowFineCents` = **18,000¢ for lagoon** (`:596`, constant at `:91`); posted once per mark to `fines` via `pay()` (`:592-599`). |
| Persist across tick & year | Pass | `manureStorageLastHerdKg`, `manureOverflowMarks`, facility `levelKg`, `massLedger` written at `:678-700`; all optional fields in `ExtendedSystemsState` (`:49-57,181-186`). |
| Single generation authority | Pass | Night generation = `manureReconciliation(state).fillKg = max(0, herdKg − lastHerdKg)` (`:447-466`, called at `:568`); `dailyManureKg` is only the labelled estimator for `daysToFull` (`:715`) and status (`:219`). |

## Complete trace

- **Public tool/action and schema.** No dedicated "tick" tool — advancement is via clock tools (`end_phase`/`end_day` at `tools/registry/clock.ts`), whose handlers are previews and whose transitions are dispatcher-owned (`lat.md/tool-plumbing.md#Time and foundation`). The storage read is `manage_manure action:status`.
- **Registration/availability.** `advanceManureStorageNight` is not a tool; it is a `TickSystem` invoked by the finance composer. It is a strict no-op when `manureStorage` is absent or has no facilities (`manure-storage.ts:564-565`), keeping default-run hashes stable.
- **Handler → engine mutation.** Night pass: `generation = manureReconciliation.fillKg`; `drawdown = appliedTodayKg(state, clock)` (`:539-556`) skips `storageDrawn` records so same-day applications are not debited twice; `drawManureFromStorage(state, drawdown, 'applied')`; `acceptedKg = min(generation, totalHeadroom)`; `clampLossKg = generation − acceptedKg`; each facility filled by its share of headroom and clamped to capacity (`:580-625`). Overflow mark added and 18,000¢ fine charged only when `clampLossKg > 0` and the facility is full; mark cleared when level ≤ `capacity × (1 − MANURE_PROVISIONAL_FREEBOARD_PCT)` (`:618-623`, constant at `:1161`). Compost cure transition and labour cost at `:626-677`. Final `removeManureFromPool(stored, clampLossKg)` and snapshot `manureStorageLastHerdKg = herdManureKg(...)` at `:692-700`.
- **Scheduler/Night caller.** `finance-system.ts:186` after consultation/advice and before market-rhythm and covenant finalization; this ordering means overflow cash is visible to `covenantsNight` (`:192`).
- **Persisted state & invariants.** Facility `levelKg`, `massLedger {filledKg, appliedKg, hauledKg, windrowFeedKg, clampLossKg}`, `manureOverflowMarks`, `manureStorageLastHerdKg`. `assertManureStorageMassConservation` checks `filled − applied − hauled − windrowFeed − clampLoss == Σ level` within 1 kg (`state/manure-invariants.ts:338-356`); `assertManureStorageState` checks mark/facility consistency (`state/invariants-extra.ts:1415-1419`). Both wired through `assertStateInvariants` (`state/invariants.ts:200-201`) into `runTick` (`tick.ts:116-118`).
- **Observation/alert.** `manureAlerts` emits `manure:full:<id>` at fill ≥ 0.8 or days-to-full ≤ 7 with severity `high` at ≥ 0.95, plus `manure:unsafe_freeboard:<id>` via `manureStorageSafe` (`manure-storage.ts:1185-1214`); alert ids are published through `buildObservation` (`observe-views.ts:5062`) and `manage_manure status` (`manure-storage.ts:210-260`). `NOTICE-MANURE-OVERFLOW-<year>-<day>-<id>` uses a stable unique id (`:605-614`).
- **Ledger/NAV settlement.** `pay()` posts `fines` debit / `cash` credit for the overflow fine and `labor` debit / `cash` credit for cure labour (`manure-storage.ts:251-298,593-599,660-667`); cash recomputed from `accountBalanceCents` so no cash is minted. Facility book value is carried in NAV `structures` (`scoring-nav-helpers.ts:46-58`).
- **Exact source symbols.** `dailyManureKg`, `advanceManureStorageNight`, `manureReconciliation`, `appliedTodayKg`, `drawManureFromStorage`, `removeManureFromPool`, `MANURE_STORAGE_KINDS.lagoon.overflowFineCents`, `MANURE_PROVISIONAL_FREEBOARD_PCT`, `createFinanceSystem`.

## Caveat

Source-only: a 365-day run was not executed, so mass balance across the actual year-365 boundary and realized overflow frequency are **not re-probed**. The invariant and roll-over logic are verified statically.
