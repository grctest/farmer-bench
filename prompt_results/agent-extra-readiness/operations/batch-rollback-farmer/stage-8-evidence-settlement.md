# Stage 8 - Evidence and settlement

Does the before/after intra-batch comparison show the snapshot's guarantees holding in state, or is rollback partial?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | Envelope `stateHash`, `navCents`; `get_observation`; `get_grid_status`. |
| Reachable | Yes | Returned from `invokeBatch`. |
| Executed | Yes | Corrected envelopes built at `dispatcher.ts` 1756-1796. |
| Effective | Yes | `stateHash`/`navCents` overwritten with restored snapshot. |
| Observable | Partial | No single command diffs every seam; agent must query. |
| Settled/durable | Yes | Durable tail truncated to checkpoint. |
| Repeatable | Yes | Same seed/state gives same result. |

## Trace

- **Tool/schema:** batch envelopes.
- **Handler:** `snapshotCached(session)` after restore (1756).
- **Engine mutation:** none after restore.
- **Scheduler/Night caller:** if the batch advanced phases, checkpoint covers it.
- **Persisted state/invariants:** `truncateRunAfter` (stage 5).
- **Observation/alert:** calls before the failed one are rewritten to `ok:false`, `code:'VALIDATION_ERROR'`, data `{ reason:'ROLLED_BACK', rolledBack:true, failedIndex }` (1784-1795).
- **Ledger/NAV:** restored `navCents`.
- **Source symbol:** `src/farmbench/runner/dispatcher.ts#invokeBatch`.
- **Evidence class:** source-verified.

## Result

Partial. The intra-batch evidence is strong on state hash and NAV, and the `ROLLED_BACK` marker tells the agent which earlier calls were undone. It does not surface a per-seam diff (grid checksum, work-order ids, harness faults), so an agent cannot fully confirm the rollback from one response (finding F09-3). No runtime probe was run; a dispatcher probe with a deliberately failing third call in a `--seed 1` session is the recommended next evidence step.
