# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year show exactly-once cursor advancement?

**What works (`source-verified`).** On a fresh store, each snapshot-taking commit appends rows and advances both watermarks inside one `db.transaction` (`run-store.ts:1150-1168`; `snapshot-storage.ts:222-229`). Rollback/rescan is lossless and duplicate-free. The prompt's suspected "drop records" seam is not source-verified on the normal path.

**What is broken/missing (`source-verified`).** (a) Non-snapshot commits in `nightly` mode leave cursors behind (F2); (b) rollback zeroes cursors (F3); (c) the agent sees none of it (F1); (d) a missing `run_meta` row silently drops the cursor write (F4). Evidence labels: `source-verified` for all four; **no `runtime-probed` claim** — `bun` is unavailable here (Node 26 only), so no fixed-seed `--seed 1` dispatcher probe was executed in this environment.

**Fix.** F1–F4 in `findings-and-fixes.md`, then re-run the fixed-seed probe with `bun` available.
