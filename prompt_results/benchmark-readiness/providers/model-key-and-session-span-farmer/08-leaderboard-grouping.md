# Stage 8 — Leaderboard grouping

## Documented contract

`lat.md/scoring.md#Season orchestration` and `README.md` say models are ranked by provider and model key, so two providers serving the same model name never merge; `lat.md/validity-evidence.md` describes the V10 ranked-sample gate.

## What works

- `src/farmbench/runner/results.ts#buildLeaderboard` groups by `JSON.stringify([record.provider, record.modelKey])` (line 1337); `src/farmbench/season/reports.ts#buildSeasonLeaderboard` groups by `JSON.stringify([manifest.provider, manifest.modelKey])` (line 305); `src/farmbench/runner/results.ts` comparison/grouping at line 1487 also uses `[provider, modelKey]`.
- `src/_elysia/app/src/redact.ts#seasonListItem` builds `models` as `${provider}/${modelKey}`; `leaderboardView` preserves `provider` and `modelKey`.
- Probe (`/tmp/model-key-probe.ts`): cost/median report rows are separate per provider for the same model name.

## Broken or missing

- **Medium — V10 independent count collapses providers with the same model name.** `src/farmbench/validity/publish-gate.ts#rankedCountFromAttempts` (lines 333–352) computes `perModel.set(modelKey, …)` using the bare `modelKey`, ignoring `provider`. With two providers sharing `shared-model` and 3 rankable attempts each, the map yields one bucket of 6 and V10 returns 6 instead of the per-provider minimum 3. This is a live caller chain: `evaluatePublicationGate` → `rankedCountFromAttempts` → `verifyRankedAttemptCount`.
- `src/farmbench/validity/publish-gate.ts#readRankedAttemptCount` (board path) validates each board row's `runCount` but is keyed by rows, not provider+model; it does not detect a provider/model merge.

## Fix

- In `rankedCountFromAttempts`, key by `JSON.stringify([provider, modelKey])` (reading `attempt['provider']` as a string, skipping invalid records) instead of bare `modelKey`; add a publish-gate test with two providers sharing a model name.
