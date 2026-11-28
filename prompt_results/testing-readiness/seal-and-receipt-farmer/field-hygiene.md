# Field hygiene

**Verdict: partially guarded.** Private keys are stripped exactly; seed-value detection depends on the caller passing the seed list.

## Intent

`lat.md/provenance-integrity.md#Manifest and result sealing` states `stripPrivateArtifactFields` and `assertPublicArtifactDisclosesNoSeed` reject `seed`/`apiKey`-style keys anywhere in an artifact; disclosure permits a commitment, never the seed.

## Reality (source-verified)

- `src/farmbench/runner/results.ts:637` — `PRIVATE_ARTIFACT_KEYS` is an exact-name set: `seed`, `rawSeed`, `seasonSeed`, `rngState`, `privateSeed`, `apiKey`, `api_key`, `OPENROUTER_API_KEY`.
- `:649` — `stripPrivateArtifactFields` recursively copies objects/arrays, skipping only keys in that set.
- `:669-684` — `assertPublicArtifactDisclosesNoSeed(value, seeds: readonly string[] = [])` strips the artifact, then checks `seeds.filter(seed => seed.length>0 && stripped.includes(seed))`, and throws if `canonicalStringify(value) !== stripped`.
- `:1247` — re-checked this pass: `writeLeaderboard` calls `assertPublicArtifactDisclosesNoSeed(leaderboard)` with **no seed argument**, so the value scan is empty on that path.

## Observed

Source-verified this pass: with `seeds = []`, the value scan does nothing; only key-based leakage is caught. A literal seed written under a benign key such as `note: "seed=1"` would not be detected. No runtime artifact probe was run, so this is a code-trace conclusion.

## Classification

**Partially guarded / Medium (OPEN).** Fix in `findings-and-fixes.md`.
