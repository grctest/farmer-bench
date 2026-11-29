# Findings and fixes — manure-storage-weather farmer (re-run against current source)

Severity-ranked at working tree `b170effb`. A finding is open only if it still reproduces against current source; resolved prior items are in the table at the bottom. Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

**Verdict:** Storage is simulated as matter with a single herd-authoritative pool, pro-rata fill, single-debit applications and at-most-once export. 3 open findings (1 medium, 2 low); all three prior findings (even fill split, missing status fields, hardcoded weather seed) are now fixed.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| M1 | **MEDIUM** | Compost winter-spread gate uses generator weather, not regime-aware weather | [source-verified] | `engine/manure-storage.ts:885-963; engine/weather.ts:1611` |
| L2 | **LOW** | Status emits alert ids only, dropping message, severity and enabling tool | [source-verified] | `tools/registry/manure-storage.ts:112-115; engine/manure-storage.ts:1033-1098` |
| L3 | **LOW** | No paired counterfactual lens for manure storage/export | [source-verified] | `runner/lifecycle-drivers-environmental.ts; docs/reference/scripted-year-baseline.json` |

### M1 — MEDIUM — Compost winter-spread gate uses generator weather, not regime-aware weather

`applyFinishedCompost` derives snow/frozen conditions from `dailyWeather(seed, clock.day)` (`:946`) with the seed defaulting to `state.runConfig?.weatherSeed`. The Night settlement and observation paths use `weatherForRunDay`, which applies the seeded climate regime. A warm winter regime can therefore still show `groundFrozen` from the generator and halve efficacy / post a `manure_window` violation incorrectly.

**Fix:** Accept a `weatherForRunDay`-derived `DailyWeather` (or the run climate/yearIndex) in `applyFinishedCompost` and use it for `snowCoverCm`/`groundFrozen`.

### L2 — LOW — Status emits alert ids only, dropping message, severity and enabling tool

`manage_manure action=status` maps `manureAlerts(state)` through `.map(alert => alert.id)` (`:115`). The engine alerts carry `message`, `severity`, and a specific `enablingTool` (e.g. unsafe freeboard, MMP overdue, turn due), so the agent gets a bare id at the point it needs a decision.

**Fix:** Return `{id,message,severity,enablingTool}` objects in the status payload.

### L3 — LOW — No paired counterfactual lens for manure storage/export

No `manure-storage-weather-farmer` lens is registered in the environmental lifecycle drivers or the published baseline, so the season reward for timely haul/turn versus overflow and winter violations is unproven.

**Fix:** Add a paired lens on NAV/penalties comparing managed storage (haul, turn, variance-gated spread) against overflow and winter-ban arms.

## Previously reported / suspected — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| F1 (night fill split evenly across facilities) | RESOLVED — `advanceManureStorageNight:517` allocates by `facilityCapacityShare`, so fill and drawdown are capacity-pro-rata. | [source-verified] |
| F2 (status omitted fill fraction/freeboard/MMP/turn-due) | RESOLVED — `registry/manure-storage.ts:84-115` now publishes fillFraction, freeboardKg, mmpCadence and turnDue, with estimator labels. | [source-verified] |
| F3 (compost winter gate hardcoded 'farmbench' seed) | RESOLVED — `applyFinishedCompost:890` defaults to `state.runConfig?.weatherSeed ?? 'farmbench'` and the tool passes `context?.seed` (`:200`). | [source-verified] |
| Prior non-findings (night system, single debit, at-most-once export, state variance, per-head estimator) | STILL WORKING — `finance-system.ts:147`, `appliedTodayKg:481-498`, `registry/manure.ts:59-79`, `manureVarianceActive:945`, `dailyManureKg:470`. | [source-verified] |

## Working mechanics (no fix needed)

- `registerManureFacility:334` creates a bounded facility; `dailyManureKg:470` uses `manureForDays(calibratedSpecies(...), head, 1)` (probe: 100 dairy + 50 beef -> 3,750 kg/day). [runtime-probed]
- `advanceManureStorageNight:501` is called from `finance-system.ts:147`; it fills by the herd-pool delta (`manureReconciliation:399-418`), credits compost heat/cure and books a one-per-facility overflow fine (`MANURE_STORAGE_KINDS` 12,000/18,000/8,000 cents).
- Single debit is enforced by the `storageDrawn !== true` filter in `appliedTodayKg:481-498`; export lot `saleSettled: true` (`haulManure:721-758`) is retired for zero cash by `tools/registry/manure.ts:59-79` and repeats return `ALREADY_SETTLED`.
- `applyFinishedCompost:885` checks setback and winter bans, uses `manureVarianceActive(state, yearIndex)` (state-issued, caller boolean ignored), applies efficacy to nutrients and consumes the windrow (`:1004`).
