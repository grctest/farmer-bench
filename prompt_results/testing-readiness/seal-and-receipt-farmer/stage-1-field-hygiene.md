# Stage 1 — Field hygiene

Requirement: `stripPrivateArtifactFields` and `assertPublicArtifactDisclosesNoSeed` must remove seeds and keys.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `stripPrivateArtifactFields`, `assertPublicArtifactDisclosesNoSeed` (`src/farmbench/runner/results.ts:752-807`) | source-verified |
| Reachable | Leaderboard export (`results.ts:1413-1415`), season report (`src/farmbench/season/reports.ts:340`), disclosure (`src/farmbench/validity/disclosure.ts:91,120`) | source-verified |
| Executed | Deep-strips keys in `PRIVATE_ARTIFACT_KEYS` and redacts provider text (`results.ts:740-768`) | source-verified |
| Effective | **Partially.** With an explicit seed list, a leaked seed value throws (`results.ts:790-803`). `reports.ts:340` passes no seed list, so only key names and provider text are checked | source-verified |
| Observable | Throws on failure; no silent pass | source-verified |
| Settled/durable | Called before the artifact is written (`reports.ts:340-341`) | source-verified |
| Repeatable/economical | Deterministic canonical comparison (`results.ts:779-806`) | source-verified |

## Trace

`stripPrivateArtifactFields` removes `seed`, `rawSeed`, `seasonSeed`, `rngState`, `privateSeed`, `apiKey`, `api_key`, `OPENROUTER_API_KEY` recursively and redacts strings (`results.ts:740-768`). `assertPublicArtifactDisclosesNoSeed` then compares the canonical original to the stripped form, so any private-key-named field fails even with an empty seed list (`results.ts:804-806`). The seed scan itself iterates the caller's `seeds` array (`results.ts:790-798`); an empty array scans nothing. `writeSeasonReport` calls the guard with no seeds (`reports.ts:340`), so a seed embedded as a plain value under a benign key would be published.

Finding: **M1** in [findings-and-fixes.md](findings-and-fixes.md).
