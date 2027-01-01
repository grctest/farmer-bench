# Stage 9 — Human sessions and autonomy

## Documented contract

`lat.md/operator-dashboard.md#Human sessions and autonomy` says human play reuses the same session/dispatcher/clock/scoring/managed-run path; `HumanProvider` adapts `TurnQueue` to `ProviderAdapter`; `HumanSession` owns one session per run identity (create, background day loop, telemetry, finalize, recover-as-paused, resume, practice branch); `buildHumanLeaderboard` excludes practice and reports medians; `redactSeeds`/`isRngSeedKey` drop only RNG seed keys so seed inventory survives; `previewDetails` skips seed keys; `promptBudgetView` bounds the review; `CreateSessionRequestSchema` accepts only `mode: 'manual'`.

## What works

- `src/_elysia/app/src/sessions/human-provider.ts#HumanProvider` implements `ProviderAdapter` over `TurnQueue` with zero tokens/human latency; `sessions/turn-queue.ts` holds one pending turn and rejects stale/duplicate submissions.
- `src/_elysia/app/src/sessions/manager.ts#HumanSession`/`SessionManager` implements creation, background `runProviderDay`, telemetry, finalize, paused recovery, resume, branch, and session SSE.
- `src/_elysia/app/src/sessions/observation.ts#isRngSeedKey` matches only `seed`, `rngSeed`, `runSeed`, `weatherSeed` (case/punctuation-insensitive); `redactSeeds` drops only those keys and preserves `seedbank`, seed lots/units/quality.
- `CreateSessionRequestSchema` enforces `mode: Type.Literal('manual')`; `AutonomyModeSchema` still exposes advisor/copilot for evidence labels but the HTTP create path refuses them.
- `sessions/leaderboard.ts#buildHumanLeaderboard` excludes `practice` and `autonomy === 'hybrid'`, uses the shared `isRankable`, and reports medians; `sessions/preview-details.ts#previewDetails` drops any key matching `/seed/i`; `prompt-budget.ts#promptBudgetView` bounds turn/section/string sizes.
- `sessions/observation.ts` calls `redactSeeds(buildObservation(...))` in `buildTurnContext`; session `view()` only includes `seed` when `seedVisible` is true (`blindSeed !== true` default).

## Broken or missing

- No defect in seed redaction/autonomy labels found. `buildHumanLeaderboard` groups only `human` records by `modelKey`; because the provider is always `human`, this cannot collapse two providers, but the key is not the provider+model composite used elsewhere — keep in mind if human-attributed providers ever expand.
- Informational: 7 server test failures in the full suite are projection/desk tests (see [10-verification.md](10-verification.md)); none are in `observation`/`human` auth paths.

## Fix

- No required fix. If human providers ever gain more than one provider id, key `buildHumanLeaderboard` on `provider + modelKey` for parity with the AI leaderboard.
