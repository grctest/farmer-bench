# Persistence

The default no-op CLI path does not open a run store; persistence is exercised only when a session with `SessionPersistence` is driven explicitly.

- **S** `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` (`:36`) creates a session with no persistence argument and reports only `{seed, steps, finalHash, navCents}` (`:103–114`); `README.md:33` already says the no-op CLI run creates no scored archive. `src/farmbench/persistence/run-store.ts#openRunStore`, `#readLatestSnapshot`, `#readSnapshotStates` implement the explicit path.
- **S** `run-store.ts#readSnapshotStates` (`:586`) orders snapshots `ORDER BY id LIMIT ?` ascending; `{limit:1}` is therefore the *oldest* snapshot. Finding NP-5 (Low): document or add an `order` option; callers wanting latest must use `readLatestSnapshot`.
- **R** the seed-1 CLI/dispatcher no-op wrote no store or archive into the workspace data directory; no snapshot verification was attempted in this audit, so store close/verify behaviour is source-verified only (the earlier audit's 9-snapshot/8-day-log probe is not reproduced here).

Verdict: clean persistence exists but the control does not cover it; no data loss observed.
