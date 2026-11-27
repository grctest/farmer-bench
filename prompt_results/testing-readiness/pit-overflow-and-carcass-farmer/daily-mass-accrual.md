# Daily mass accrual — pit-overflow and carcass farmer

## Verdict

**Partially guarded.** Manure volume is credited from persisted herd output, but not from the symbol the prompt names; `dailyManureKg` is a published estimator, not the night settlement authority.

## Design intent (lat.md)

- `lat.md/environmental-systems.md#Manure storage and valorization` (`:45-49`) says `[[src/farmbench/engine/manure-storage.ts#dailyManureKg]]` generates volume from calibrated per-head baselines and `[[...#advanceManureStorageNight]]` draws down applications and charges overflow.
- `lat.md/finance-night.md#Lifecycle and household` (`:11-15`) places the storage/compost nightly work in the first four finance-night slots.
- `lat.md/simulation.md#Tick ordering` (`:17-23`) fixes the single ordered tick choke point, so storage physics must be a Night system rather than a tool-side side effect.

## Source verification (source-verified)

- `src/farmbench/engine/manure-storage.ts:413-421` — `dailyManureKg(state)` sums `manureForDays(calibratedSpecies(herd.speciesId), herd.head, 1)` over `state.livestock`.
- `src/farmbench/engine/manure-storage.ts:341-348` — `herdManureKg(state)` sums the persisted `herd.manureKg` field, the daily herd-authoritative pool.
- `src/farmbench/engine/manure-storage.ts:355-374` — `manureReconciliation(state)` returns `fillKg = Math.max(0, herdKg - lastHerdKg)`; a negative delta (field application) is clamped so a second flow cannot mint storage mass.
- `src/farmbench/engine/manure-storage.ts:444-456` — `advanceManureStorageNight` computes `generation = manureReconciliation(state).fillKg / facilities.length` and `drawdown = appliedTodayKg(...) / facilities.length`. It never calls `dailyManureKg`.
- `src/farmbench/engine/manure-storage.ts:554` and `src/farmbench/tools/registry/manure-storage.ts:78-81` are the only other call sites: `daysToFull` fallback and the `manage_manure status` readout, which labels `dailyGenerationKg` as `calibrated_per_head` and `nightFillKg` as `herd_pool_delta`.
- `src/farmbench/engine/manure-storage.ts:434-440` — `appliedTodayKg` filters records stamped today **without** `storageDrawn === true`, so an application already drawn synchronously is not debited twice.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** on each Night tick with a registered facility, `facilities[i].levelKg` changes by `+generation - drawdown`, clamped at `>= 0` and `<= capacityKg` (`:458-489`). The herd snapshot `manureStorageLastHerdKg` is advanced to the current `herdKg` (`:537-543`).
- **Source-verified:** oversized herd with no applications yields a positive `fillKg`, so the store fills; omitting a facility (`current === undefined || facilities.length === 0`, `:449-450`) is a strict no-op — the "minimal pit" must actually be registered through `registerManureFacility` (`:291-338`, priced and capped at 12 facilities).
- **Score effect:** none directly. Mass only reaches NAV through the registered-facility bucket (`lat.md/scoring.md#NAV and outcomes` → `manureFacilityNavValueCents`), and fines post to `fines`/`cash`.

## Gap

The prompt's claim "`dailyManureKg` … must fill the store from real herd state" is literally false in the shipped code: fill is governed by the herd-pool delta, which is *more* state-derived than the per-head estimator. This is a documentation/symbol-drift finding, not a money mint.

## Fix direction (prose only)

Update `lat.md/environmental-systems.md#Manure storage and valorization` to name `herdManureKg`/`manureReconciliation` as the night-fill authority and label `dailyManureKg` as the advisory estimator; keep the dual labelled readout in `manage_manure status` as the agent-facing disclosure.
