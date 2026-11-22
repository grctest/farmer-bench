# Stage 5 — Harness replacement

`replaceHarnessFailedAttempt` (`src/farmbench/season/manager.ts:236`) declares a same-seed replacement for one archived harness failure, and `assertSeasonCloseable` (`:330`) checks that every harness failure has a started/finished same-seed replacement at closure.

## `--seed 1` probe result

`probe-semantics.ts` drove these functions from a real season attempt shape (`planSeasonAttempts` with `seeds:['1']`, `modelKeys:['scripted-1']`):

1. `provider_failure` attempt + archived path → `replaceHarnessFailedAttempt` **throws** `"Only an archived harness_error attempt can be replaced: seed1:scripted-1:1:1."` — the rejection works.
2. `harness_error` attempt + archived path `' /archive/harness.json'` → replacement created:
   - original kept `runId:'seed1:scripted-1:1:1'`, `seed:'1'`, `baseSeed:'1'`, `status:'failed'`, `archivePath:'/archive/harness.json'`, and gained `replacedByRunId:'replacement-1'`;
   - replacement has `runId:'replacement-1'`, `seed:'1'`, `baseSeed:'1'`, `replacementOfRunId:'seed1:scripted-1:1:1'`, `status:'declared'`;
   - `originalRetained: true`.
3. A synthetic bad closure (a `provider_failure` attempt carrying `replacedByRunId:'replacement-1'`) was passed to `assertSeasonCloseable`, which **returned normally** with `{ completed:0, failed:2, replaced:0, archived:2, ... }`. The closure guard only inspects `failureClass === 'harness_error'`, so a non-harness attempt can carry a replacement marker without failing closure.

The engine-side function is therefore correct for the happy path and rejects non-harness attempts. The problem is that it is not reachable from any agent-facing path.

## Reachability chain (live callers)

- Definition: `src/farmbench/season/manager.ts:236`.
- Re-export only: `src/farmbench/public/ops-season.ts:47` → `src/farmbench/ops-surface.ts:6` → `src/farmbench/api-manifest.json`. No production module imports `season/manager.ts`.
- Actual callers: `tests/unit/season/manager.test.ts:12,102,104,138` only.
- `farmbench --help` has no replacement subcommand; the dispatcher probe listed 403 tools and none of them invoke replacement.

Verdict: **Broken for the agent; correct but dead code in production.** A `provider_failure` attempt is correctly rejected if someone calls the helper directly, but no season CLI, report, release or tool path calls it, so retention is not enforced where evidence is published. Fix: call `assertSeasonCloseable` from the season CLI closure path and expose a guarded `replace_harness_attempt` tool that delegates to `replaceHarnessFailedAttempt`; tighten `assertSeasonCloseable` to reject replacement markers on any non-harness failure. See F4 and F8.
