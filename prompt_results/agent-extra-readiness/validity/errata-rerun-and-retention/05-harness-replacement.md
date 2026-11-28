# Stage 5 — Harness replacement

Verdict: works in the season API; no public agent path. Evidence: source-verified.

`season/manager.ts#replaceHarnessFailedAttempt:236-294` requires status `failed` and `failureClass === 'harness_error'`, an archived transcript (`archivePath` present), no prior `replacedByRunId`, and no duplicate replacement run id. It marks the original `replacedByRunId` and appends a new `declared` attempt that copies seasonId, modelKey, seed, baseSeed, seedIndex and runNumber and sets `replacementOfRunId` — so the original seed and evidence are retained.

`lat.md/season-workflows.md#Cost and closure reporting` says `assertSeasonCloseable` additionally requires a started-or-finished same-seed replacement for every `harness_error`.

Reachability gap: exported via `public/ops-season.ts:47` only; no dispatcher tool returns a specific rejection code to an agent, and no report/release path consumes replacement state (E16-F2, E16-F3).
