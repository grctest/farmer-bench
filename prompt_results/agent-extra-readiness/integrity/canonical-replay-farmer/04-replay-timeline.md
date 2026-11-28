# Stage 4 — Replay timeline

Does `buildFullReplayTimeline` produce frames that reproduce the run exactly?

**What works (`source-verified`).** `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` merges persisted day logs and events with the recorded transcript, sorting by tick → sequence → id; it is read-only, never re-invokes the model or engine, and never exposes the seed (`lat.md/runner-internals.md#Replay timelines and perturbation:99-101`). `lat.md/validity.md#Nightly harness` documents deterministic re-run with equal terminal hashes (`src/farmbench/validity/nightly-harness.ts`, `committed-artifact`).

**What is broken/missing.** No agent-facing frame hash or `get_replay_frame` tool (F2). No `runtime-probed` re-run was executed here — `bun` unavailable (Node 26 only).

**Fix.** Expose frame hashes via a read-only tool (F2). See `findings-and-fixes.md`.
