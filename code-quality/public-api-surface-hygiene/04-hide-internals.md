# Step 4 — Hide internals while keeping public symbols reachable

This step checks that no internal-only module is exported directly from a public barrel and that every legitimately public symbol remains reachable. It also records which entry points are real consumers versus pass-through shims.

## 4.1 No internal-only module leaks

A source-wide scan of `src/farmbench/public/*.ts`, `public-engine.ts`, and `ops-surface.ts` for re-export sources whose filenames contain `internal`, `internals`, `seams`, `-seam`, or known runner-mechanics modules (`dispatcher-transcript`, `phase-controller`, `session-snapshot`, `semaphore`, `limits`) returned **zero matches**. Barrel re-export sources are confined to the documented layers: `catalog/`, `core/`, `engine/`, `persistence/`, `providers/`, `runner/`, `season/`, `tools/`, `validity/`, plus `logging.ts`, `settings.ts`, and `version.ts`.

Runner internals documented in `lat.md/runner-internals.md` — `dispatcher-transcript.ts#recordTranscriptEntry`, `phase-controller.ts#parseSleepRequest`, `reflection.ts#createReflectionTracker`, `invoke-guards.ts#isTerminatedCallBlocked`, `limits.ts#MAX_ARGS_BYTES`, `session-snapshot.ts#snapshotSessionMutable`, `failure-classification.ts#classifyFailure`, `perturbation.ts#PERTURBATION_PROFILES`, `replay-cursor.ts#buildFullReplayTimeline`, etc. — are deliberately **not** in the public barrels. One exception is intentional and documented: `classifyFailure` and `isNoActionResponse` from `runner/failure-classification.ts` are published via `ops-runner.ts:69-73`, but `lat.md/runner-internals.md:27-29` calls that module a small, heavily tested seam whose classifier is part of the published result surface; `lat.md/error-model.md` likewise treats failure classification as public tooling. No removal is proposed.

## 4.2 Reachability audit

- Every symbol exported by the 7 engine facets is reachable from `public-engine.ts` (`public-engine.ts:3-9` re-exports all 7).
- Every symbol in `public-engine.ts` except the 7 livestock stress helpers is reachable from `index.ts` via `public/engine.ts` (set difference documented in step 1 §1.4) — **this is the one real reachability breach** and is tracked as F-01.
- Every ops facet is reachable from `index.ts` via a domain alias or directly, and `ops-surface.ts` is fully covered by `index.ts` (step 1 §1.3).
- `public/ops.ts:3` and the two top-level documented barrels (`public-engine.ts`, `ops-surface.ts`) have no direct importers outside the public shims; they remain supported entry points per `lat.md/api-barrels.md:11,29`, so they are retained (F-06, documentation-only).
- Version constants `VERSION`, `ENGINE_VERSION`, `SCHEMA_VERSION` (`version.ts:4-8`) reach the manifest through `ops-config.ts:9` and `index.ts:8` — verified present at `api-manifest.json:54,161,192`. `lat.md/public-api.md:19-23` documents them correctly.

## 4.3 Architecture boundary is intact

`CONTRIBUTING.md:54-58` and `lat.md/architecture.md:9-13` require that `engine/**` never import `tools`, `providers`, `runner`, `observe`, or `persistence`. The public barrels only re-export engine modules from `engine/**`, so they do not introduce a reverse dependency. `bun run arch` and `bun run orphans` were exercised as evidence (see [06-validation.md](06-validation.md)); the orphan checker explicitly excludes `index.ts` and `public-engine.ts` from the consumer set (`scripts/check-orphan-modules.ts:11-15,31`), confirming barrels are not treated as internal consumers.
