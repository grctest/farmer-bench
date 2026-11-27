# Field hygiene

**Verdict: partially guarded.** Private keys are stripped exactly; seed-value detection depends on the caller passing the seed list.

## Intent

`lat.md/provenance-integrity.md#Manifest and result sealing` states `stripPrivateArtifactFields` and `assertPublicArtifactDisclosesNoSeed` reject `seed` and `apiKey`-style keys anywhere in an artifact; disclosure permits a commitment, never the seed.

## Reality (source-verified)

- `src/farmbench/runner/results.ts:636-645` — `PRIVATE_ARTIFACT_KEYS` is an exact-name set: `seed`, `rawSeed`, `seasonSeed`, `rngState`, `privateSeed`, `apiKey`, `api_key`, `OPENROUTER_API_KEY`.
- `:648-661` — `stripPrivateArtifactFields` recursively copies objects/arrays, skipping only keys in that set.
- `:668-684` — `assertPublicArtifactDisclosesNoSeed(value, seeds: readonly string[] = [])` strips the artifact, then checks `seeds.filter(seed => seed.length>0 && stripped.includes(seed))`; it then throws if `canonicalStringify(value) !== stripped`.
- `:1246` — the leaderboard path calls the assertion (seed list argument not verified in this pass).

## Observed

Source-verified only. With the default `seeds = []`, the value scan is empty; the function only catches key-based leakage. A literal seed string written under a benign key such as `note: "seed=1"` would not be detected unless the caller passes `['1']`. No runtime artifact probe was run, so this is a code-trace conclusion.

## Classification

**Partially guarded / Medium.** Fix in `findings-and-fixes.md`.
