# Stage 8 — Evidence and settlement

Does the 365-day fixed-seed year demonstrate enforced immutability?

**What works (`source-verified`).** On a fresh store, the commit path (`db.transaction` in `run-store.ts#commitPhaseImpl:1150-1168`) appends postings/events with content hashes and advances watermarks atomically (`snapshot-storage.ts:142-230`). A same-id content change throws rather than being logged; reads re-verify (`parseSnapshotRow`, `parseHashedRow`). The prompt's suspected "advisory seam" is **not** source-verified on the normal path.

**What is broken/missing (`source-verified`).** (a) Migrated legacy rows carry NULL digests and are unverifiable (F1); (b) pre-watermark rows escape the write-side guard (F3); (c) the agent has no observable integrity evidence inside the season (F2). Evidence labels: all `source-verified`; no `runtime-probed` result is claimed because `bun` is unavailable here (Node 26 only), so the fixed-seed `--seed 1` dispatcher probe could not be executed in this environment.

**Fix.** F1–F4 in `findings-and-fixes.md`, then re-run the fixed-seed probe with `bun` available to upgrade this stage to `runtime-probed`.
