# Consequence audit 06 - year boundary and multi-season memory

## Scope
Whether consequences survive phase, crop-year and day-365 rollover instead of disappearing when the clock wraps: carried debt, disease, weed seedbank, compaction and soil legacy, perennial block state, receivables/liabilities and buyer standing, with documented persistence and no silent reset. The audit treats continuity across boundaries as the mechanism; individual enterprises are coupling paths only.

## Run identity
- Seed `1`, opening scenario `standard` (canonical), ruleset `realism_v1` (the only ruleset), observability `full`, livestock detail `herd` per the prompt default (note: `src/farmbench/engine/run-config.ts#resolveLivestockDetail` defaults to `individual` under the single realism mode; detail changes what is shown, never the rules), perturbation `baseline`, difficulty `standard`, stance `pragmatist`.
- Horizon: 365 days for the base run; every carryover claim is stated against a 730-day (two crop-year) horizon. Repeat seeds `2` and `3` are the required repeat for gate-10 claims; `realism_v1` is the only ruleset, so it applies to every run.
- Runtime was **not re-probed**. No probe was authorized or executed; no tests, lint, typecheck, `lat check`, full check or live provider was run.

## Evidence classes
- **source-verified** - read directly from `src/farmbench/**` in this session (symbol and line range cited).
- **committed-artifact** - read from `lat.md/**`, root `README.md` or `CHANGELOG.md`.
- **runtime-probed** - none. No dispatcher probe was authorized, so no claim carries this class.
- **historical** - prior `prompt_results/` reports, used only as leads; each was re-checked against current source before reuse.

## Overall verdict: Partially functional
The state and persistence model is genuinely multi-season: `FarmState` is whole-state canonical JSON, snapshots re-hash on read and re-run invariants (`src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow`), the clock wraps by incrementing `yearIndex` (`src/farmbench/engine/clock.ts#advancePhase`), weeds/carryover decay continuously on every Night tick, debt and uncovered obligations post once per source-year through ledger once keys, buyer standing lives in persisted state, rotation history is bounded to four seasons (enough for the maximum published three-year interval), and perennial care windows are computed as wrap-around season identities. But the audit found one Critical year-end fault and four carryover/observation gaps: `buildObservation` calls `dailyWeather` with an unwrapped `clock.day + offset` and throws from day 360 onward; a farm-level material-vector health episode is never ended and is not re-keyed when its herd is replaced; the disclosed 90%/year deep-compaction carry is never applied to the persisted field or to NAV; honey storage age resets to day 1 at every crop-year boundary; and a prior-year notice is dated into the current year.

## Technical-support result
- **Not functional at the year-end observation boundary.** `src/farmbench/engine/observe.ts#v6ObservationViews` builds a seven-day forage forecast as `dailyWeather(seed, clock.day + offset)` for offsets 0..6; `src/farmbench/engine/weather.ts#dailyWeather` throws `RangeError` for `day > 365`. From day 360 through day 365 every `get_observation` call, `buildBriefing`/`buildObservation` caller and `src/farmbench/runner/play.ts#playBriefing` reaches a thrown error. This is a static, source-verified trace; no probe was run (F-06-04).
- Otherwise sound in the audited paths: full-state snapshots verify their hash on read, invariants run on Night close and snapshot reads, ledger once keys are year-scoped, and no silent state reset was found in the tick/persistence path.

## Economic result
- **Partially functional.** Debt, receivables, buyer standing, rotation memory and perennial care persist and re-price; but the deep-compaction carry disclosed to the agent is not the value NAV prices (F-06-01), stored honey's age-based loss is refreshed each year (F-06-05), and a herd replacement can shed an open material-vector episode after the 14-day marker window with no paid clearance path (F-06-03).
- No double-post or forgiven-debt path was found: uncovered obligations and overdraft distress are keyed per source and crop year (`src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`, `src/farmbench/engine/credit.ts#applyOverdraftDistress`).

## Coverage caveats
- No 730-day continuation was executed; all multi-year claims are source-derived from persisted fields and their live readers.
- Surfaces were sampled across the anchors named by the prompt; tool schemas were not re-enumerated, and some entries are cited at the registry-group level from `lat.md/tool-catalog.md` (committed-artifact).
- Prior reports in adjacent `prompt_results/` folders are historical only and were not treated as current truth. The three findings in this folder's prior audit were re-checked one by one (see `findings-and-fixes.md`).
- Severity is a judgement of consequence reach, not a runtime measurement.
