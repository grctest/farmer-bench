# Stage: persistence, scoring, retention and observation

Docs: `lat.md/persistence.md`, `lat.md/provenance-integrity.md`,
`lat.md/validity-evidence.md` (Errata and retention), `lat.md/scoring.md`,
`lat.md/tools.md` (Observations).

## What persists correctly

### Snapshots and archives stay chain-valid
- `commitPhaseImpl` (`src/farmbench/persistence/run-store.ts:1176-1200`) writes
  day log, snapshot, transcript and grid rows in one transaction. In `nightly`
  mode it keeps a checkpoint at tick 0, every night, and tick 1460 (`:1188-1192`).
  Because every day has a night, the year boundary is committed even though the
  literal `tick === TICKS_PER_CROP_YEAR` test only matches year 0's end.
- Snapshots are content-hashed and verified on read
  (`lat.md/persistence.md:9`), and `stateHash` is canonical over `yearIndex`.
- Archive roots sort entries by path before hashing, so a multi-year run's tree
  hash cannot depend on traversal order (`buildRunArchive`,
  `src/farmbench/persistence/archive.ts`; `lat.md/provenance-integrity.md:41`).
- `indexRetainedEvidence` (`src/farmbench/validity/retention.ts:23-52`) rejects
  duplicate run ids and fingerprints the sorted set; `assertReplacementOnlyForHarnessError`
  (`:74-97`) only allows replacing a verified harness error on the same season/seed.

### Observation deadlines are year-aware
`daysUntilYearDay(dueYearIndex, dueDay, yearIndex, day)`
(`src/farmbench/engine/observe-alerts.ts:495-500`) computes
`(dueYearIndex - yearIndex) * 365 + dueDay - day`, and obligation/scheduled-item
projections pass their own `dueYearIndex` (`:415-440, 473-490, 514-543`). A
deadline that lands in the next year is therefore reported with the correct
countdown instead of a negative one.

### Scoring reads opening and terminal states
`scoreFarmRun` (`src/farmbench/engine/scoring.ts:1320`) folds the opening and
terminal `FarmState` into NAV and outcome; it carries no year counter that could
reset. Multi-year comparability depends on the evidence chain above rather than
on a horizon variable inside scoring.

## What is off

### Unbounded per-year marker growth
`applyUpkeepDeferredAccrual` writes `upkeep_accrual_tick:<year>:<day>:<phase>`
and `upkeep_accrual_total:<year>` into `programsState.funds` forever
(`finance-upkeep.ts:30-41`). Nothing prunes past years, so a long multi-year run
grows persisted state monotonically. See MYF-10 (Info).

### `weatherYearFor` addresses the wrong year
`weatherYearFor` (`src/farmbench/engine/weather.ts:1680-1699`) uses
`climate.regime.startedYearIndex` rather than the current year, so inside a
multi-year regime it replays the regime's first year. It has no live caller
(tests/tools only), but it is the documented "full year path" helper. See MYF-09.
