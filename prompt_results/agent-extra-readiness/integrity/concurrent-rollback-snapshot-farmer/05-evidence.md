# Stage 5 — Evidence

Final verdict on the two-session rollback contract.

## Intent (docs)

`lat.md/invariants.md#Invariant hub`: the gate that must pass after a restore.

## Evidence assembled

- **[source-verified]** complete in-memory seam list and monotonic merge at `session-snapshot.ts:11-160`; deep grid clone at `:38-63`; rollup-cache clear at `:147`; durable rollback at `run-store.ts:1035-1082`.
- **[source-verified]** failed-batch envelopes are now explicitly marked `ok:false, code:'VALIDATION_ERROR', data.reason:'ROLLED_BACK'` with restored `stateHash`/`navCents` at `dispatcher.ts:1718-1736`. **[committed-artifact d65e9624]**
- **[source-verified]** `assertStateInvariants` is invoked at `tick.ts:103`, `effects.ts:115`, `facade.ts:185,245,307`, `snapshot-storage.ts:344`, but not at the end of `restoreSessionMutable`.
- No runtime probe: a two-session contending batch requires the `bun` dispatcher, unavailable in this environment.

## Verdict

**Contract holds in memory, fails across sessions at the durable boundary.** Three live gaps (F1 High store scope, F3 Medium `harnessErrors`, F4 Medium observability) plus one low gate gap (F5). The previously reported phantom-success envelope is **fixed**; no silent success remains on the dispatcher path.
