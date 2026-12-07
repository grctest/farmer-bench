# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that persisted replay holds, or
was only the in-memory round-trip verified?

| Gate | Status |
| --- | --- |
| Exposed | Yes |
| Reachable | Yes |
| Executed | Not re-probed |
| Effective | Yes (state hash) |
| Observable | Yes |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: replay reports (`run_replay`, `run_replay_resume`).
- Registration/availability: `replay.ts`.
- Handler: emits `equal` plus both hashes and checksums.
- Engine mutation: replay advances a restored session.
- Scheduler/Night caller: `end_phase` loop.
- Persisted state/invariants: base rasters restored and checksum-verified by
  `restoreFieldGrid` → `restoreGrid`.
- Observation/alert: `get_grid_status` shows snapshot ids and dirty chunks for the same rows.
- Ledger/NAV: state hash covers them.
- Source symbol: `replay.ts:249-273`.
- Evidence class: source-verified; runtime **not re-probed**.

Persisted replay is implemented and asserted by hash equality; it is not only an in-memory
round-trip. The delta payload itself is not part of the assertion, so a corrupt delta would go
unnoticed on the resume path (the record hash still protects the JSON).
