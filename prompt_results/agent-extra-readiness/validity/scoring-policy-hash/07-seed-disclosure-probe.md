# Stage 7 — Seed-disclosure probe

Feed a public artifact containing a seed to `assertPublicArtifactDisclosesNoSeed`; is it rejected?

**Runtime probe [R]:**

| Artifact | Call | Observed |
|---|---|---|
| `{seed:'operator-seed', value:1}` with seeds `['operator-seed']` | `assertPublicArtifactDisclosesNoSeed` | throws `public artifact contains private artifact fields` |
| `{note:'seed s3cr3t-seed-42'}` with seeds `['s3cr3t-seed-42']` | same | throws `public artifact discloses 1 operator seed(s)` |
| `{note:'seed s3cr3t-seed-42'}` with default `seeds = []` | same | **no throw** |

**What works [S].** `src/farmbench/runner/results.ts#PRIVATE_ARTIFACT_KEYS:636-645` names nine forbidden keys; `#stripPrivateArtifactFields:648-661` recursively removes them; `#assertPublicArtifactDisclosesNoSeed:668-684` compares canonicalized original vs stripped and scans supplied seed strings (`:673-676`). `src/farmbench/validity/disclosure.ts#assertSeedDisclosure:38-60` passes `[input.seed]` and also verifies the commitment via `verifySeasonSeed`, so its own path is strict.

**What is broken [S/R].** Both shipped publication writes call the assertion **without a seed list**: `src/farmbench/runner/results.ts#writeLeaderboard:1246` and `src/farmbench/season/reports.ts#writeSeasonReport:296`. With no seeds supplied, the substring scan is a no-op (`:673` filters an empty array); only key-name stripping remains. A seed embedded as a value under a benign key — the probe's `note` field — passes. This is the concrete seed-leak hole: the assertion catches named keys, not values, unless the caller supplies the seed set, and no production caller does.

**Fix.** Thread the committed seed set into `writeLeaderboard`/`writeSeasonReport` (from the season manifest) and call `assertPublicArtifactDisclosesNoSeed(artifact, committedSeeds)`; add a regression probe with a seed in a `note` value.
