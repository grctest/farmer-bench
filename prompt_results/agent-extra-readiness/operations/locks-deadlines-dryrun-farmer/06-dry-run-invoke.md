# Stage 6 — Dry-run invoke (`invokeDryRun`)

**Question:** does `invokeDryRun` return a faithful preview without side effects?

**Answer: for ordinary mutation handlers, yes (digest + sorted changed sections + original
state). For the dispatcher-owned `advance_one_day`, the preview is a no-op and round-free.**

## Faithful previews for handler-driven mutations (working)

`src/farmbench/tools/dry-run.ts#invokeDryRun` (`:27–57`) returns a `DryRunPreview`
(`:13–23`) with `dryRun: true`, `tool`, `code`, `data` (the clone handler's data),
`stateChanged`, `previewDigest` (canonical hash of the preview state) and `previewChanges`
(sorted top-level sections that differ). Because the returned `state` is the original, the
dispatcher commits no mutation: `invokeToolCore` (`dispatcher.ts:1641–1643`) builds `nextRun`
from `result.state`, so a preview leaves the run unchanged. Committed evidence:
`tests/unit/runner/dry-run-safety.test.ts:14–37`. Rewards and digest make repeated previews
comparable, as `lat.md/tool-domains.md:23` documents.

## Gap: `advance_one_day` preview is non-informative and round-free

`advance_one_day` lives in the `labor` domain (`tools/registry/labor.ts:864–879`), so it is
dry-run-wrapped. Its handler returns `{ state, code: 'OK', data: { phase, day } }` without
mutating — the real full-day cascade is owned by the dispatcher (`dispatcher.ts:1453–1520`).
For a dry-run call, `invokeToolCore` short-circuits at `:1383–1395` and returns an envelope with
`{ dryRun: true, tool, code: 'OK', data: { phase: current }, stateChanged: false, previewDigest,
previewChanges: [] }`. Consequences:

- The preview shows `stateChanged: false` and no `previewChanges`: it cannot show the day
  advance the action would actually perform, so it is not a faithful preview *of the effect*
  (only a faithful statement that a dry run commits nothing).
- The branch returns early and never reaches `chargeSessionRound` (`:1692–1694`), so the preview
  consumes no round. This is cheap for the agent, but inconsistent with other previews and was
  flagged as "unfaithful and round-free" by a prior gameplay-UX lead
  (`ux_playwright/specs/extra-prompts/operations/10-locks-deadlines-dryrun-farmer.e2e.ts:29–32`).
- `end_phase`/`end_day`/`reflect` are in the `clock` domain (`tools/registry/clock.ts:15–16,113–114,128–129`),
  which is not in `DRY_RUN_DOMAINS`, so `dry_run` on them is a `VALIDATION_ERROR` — consistent
  with "dispatcher-owned transitions are not handler-previewable".

- **F6 [Low]** Make `advance_one_day` consistent: either compute a real would-be-day preview in
  the dispatcher branch (show the day it would reach), or reject `dry_run` for it like the other
  clock tools. See `findings-and-fixes.md#F6`.

**Evidence:** source-verified (`dry-run.ts:13–57`, `dispatcher.ts:1383–1395,1453–1520,1641–1643,1692–1694`,
`labor.ts:864–879`, `clock.ts:15–16,113–114,128–129`); committed-artifact for the test.
No runtime probe run.
