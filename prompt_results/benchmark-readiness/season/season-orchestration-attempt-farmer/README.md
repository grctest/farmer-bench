# Season-orchestration attempt farmer — audit report

Lens: a season executes every declared seed-by-model attempt once, isolates failures, seals its attempt manifests, and resumes from a durable journal without re-running finished attempts.

## Documents

| Stage | Document |
| --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) |
| 2. Planning | [02-planning.md](02-planning.md) |
| 3. Preflight | [03-preflight.md](03-preflight.md) |
| 4. Dispatch | [04-dispatch.md](04-dispatch.md) |
| 5. Attempt execution | [05-attempt-execution.md](05-attempt-execution.md) |
| 6. Manifest sealing | [06-manifest-sealing.md](06-manifest-sealing.md) |
| 7. Progress journal | [07-progress-journal.md](07-progress-journal.md) |
| 8. Resume identity | [08-resume-identity.md](08-resume-identity.md) |
| 9. Failure isolation | [09-failure-isolation.md](09-failure-isolation.md) |
| 10. Evidence | [10-evidence.md](10-evidence.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

All flagged gaps for the season attempt lifecycle are closed in the current tree. The core
attempt lifecycle was already live: planning, bounded dispatch, manifest sealing, durable
progress, resume identity checks, harness replacement and close-time assertions all executed
under a fixed-seed `ScriptedProvider` (2 models, 1 seed, 1 replicate, no live provider).

After this implementation pass:

- Terminal journal write failures now fail the season instead of being advisory telemetry (F1).
- `get_season_manifest` routes through the hash-verifying `readSeasonManifestSync` (F2, already fixed).
- The production season CLI binds archive bytes via `archiveContentReader` and writes the
  archive content seal (F3, already fixed).
- Adapter construction failures abort at preflight before any attempt runs (F4).
- `assertCommonSeasonSeedSet` is enforced on resume through the ordered base-seed list in
  the manifest bundle (F5).
- `resume: true` without a `dataDir` throws instead of silently starting fresh (F6).
- The dead `readMaxParallelRuns` wrapper is removed (F7).
- Conflicting duplicate terminal journal records fail closed (stage 08 gap).

See `findings-and-fixes.md#Implementation status` and `verification.md` for the evidence.

### Audit-time verdict (preserved)

The core attempt lifecycle is live: planning, bounded dispatch, manifest sealing, durable progress, resume identity checks, harness replacement and close-time assertions all executed under a fixed-seed `ScriptedProvider` (2 models, 1 seed, 1 replicate, no live provider). The main gaps are an advisory journal write (write failures are telemetry only), an unverified `get_season_manifest` read path, a published-but-uncalled `assertCommonSeasonSeedSet`, and the dormant archive-content seal on the production season path.

## Method

- Read `lat.md/scoring.md`, `lat.md/season-workflows.md`, `lat.md/validity-evidence.md`, `lat.md/runner-internals.md`, `lat.md/provenance-integrity.md` and root `README.md`.
- Traced `src/farmbench/season/{orchestration,manager,progress,manifests,attempt}.ts`, `src/farmbench/providers/{session,preflight}.ts`, `src/farmbench/runner/{limits,semaphore}.ts`.
- Ran a fixed-seed in-process probe with `ScriptedProvider` (no live model provider) and read-only commands only. Probe output is quoted inline.

