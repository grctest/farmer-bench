# Stage: persistence, scoring, retention and observation

Whether multi-year runs remain replayable, comparable and visible to the agent.
Runtime not re-probed; source-verified.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `openRunStore`, `scoreFarmRun`, observation builder |
| Reachable | Yes | every phase commit and Night close |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | snapshots keyed by tick/year/day/phase |
| Observable | Yes | `buildObservation` surfaces deadlines |
| Settled/durable | Source-verified | SQLite snapshots + day logs |
| Repeatable | Source-verified | content-addressed rows converge on replay |

## Trace

- **Persistence:** `openRunStore` (`src/farmbench/persistence/run-store.ts:271`)
  supports `SnapshotMode = 'phase' | 'nightly'` (`:259`). Nightly keeps tick 0,
  night and the year boundary, relying on day logs for intra-day replay
  (`lat.md/provenance-integrity.md:23`). Snapshot rows store
  `year_index, day, phase` (`src/farmbench/persistence/snapshot-storage.ts:84-96`),
  so a year-2 snapshot is addressable, not overwritten by year 1.
- **Archives/seals:** content-addressed ledger/event rows are retained across
  `truncateRunAfter` so a re-run converges rather than duplicating
  (`lat.md/provenance-integrity.md:23`).
- **Scoring:** `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1028`) uses
  `FORCED_LIQUIDATION_HAIRCUTS` (`:798`) and `terminalLiquidationBeatsHolding`
  (`:1496`). Multi-year horizons change `horizonDays` but not the basis rule.
- **Retention:** `src/farmbench/validity/retention.ts` indexes evidence by run id
  and only allows replacement of a verified `harness_error` on the same seed
  (`:74-97`), so a multi-year result's evidence cannot be silently swapped.
- **Observation:** `buildObservation` (`src/farmbench/engine/observe.ts`) reads
  `absoluteRunDay` for deadlines (`:2775-2785`) and includes work orders,
  alerts, deadlines and notices (doc `lat.md/tools.md:31`).
- **Evidence class:** source-verified / committed-artifact (docs).

## Notes

- The published fixed-seed reference result is a 365-day baseline
  (`docs/reference/scripted-year-baseline.json`, `lat.md/runner-scripts.md:11`).
  There is no committed multi-year golden, so a silent year-boundary reset would
  not be caught by the existing reference artifact.

  Enhancement pass correction: a 730-day boundary baseline does exist
  (`docs/reference/consequence-wheat-730d-baseline.json`, winter wheat, boundary at
  day ordinal 365, backed by `tests/unit/wheat-730d-replay.test.ts`). It covers the
  wheat consequence scenario only; there is still no general full-farm 2-year
  golden, so the conclusion holds with that narrower scope.
