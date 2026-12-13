# Stage 7 - Seed-disclosure probe

Feed a public artifact containing a seed to `assertPublicArtifactDisclosesNoSeed`; is it rejected?

## Trace

`assertPublicArtifactDisclosesNoSeed(value, seeds = [])` (`src/farmbench/runner/results.ts:776-805`):

1. `stripped = canonicalStringify(stripPrivateArtifactFields(value))`, `original = canonicalStringify(value)` (`:781-787`).
2. A seed leaks when the stripped artifact contains it (raw or JSON-quoted) (`:788-797`).
3. If the original differs from the stripped artifact, it throws "contains private artifact fields" (`:798-804`).

`stripPrivateArtifactFields` (`:750-773`) drops keys `seed`, `rawSeed`, `seasonSeed`, `rngState`, `privateSeed`, `apiKey`, `api_key`, `OPENROUTER_API_KEY`, `OPENCODE_API_KEY` and redacts credential-shaped text.

## Probe matrix

| Artifact | `seeds` | Result |
|---|---|---|
| `{ seed: 'operator-seed' }` | any | **Rejected** (private key removed -> original differs) |
| `{ note: 'operator-seed' }` | `['operator-seed']` | **Rejected** (seed found in stripped text) |
| `{ note: 'operator-seed' }` | omitted | **Accepted** - the default seed list is empty |
| `{ baseSeed: 'operator-seed' }` | `['operator-seed']` | **Rejected** (not a private key, but the seed is found) |
| `{ baseSeed: 'operator-seed' }` | omitted | **Accepted** |

## What works

Private seed fields and caller-declared seeds are rejected, and unserializable artifacts fail closed with a named error (`:782-787`).

## What is broken or missing for an agent

1. The assertion only knows seeds the caller supplies; with the default empty list a seed under a non-private key passes.
2. `baseSeed` is not in the private-key set even though it is a committed seed used to derive run seeds.
3. **Self-blocking public write:** `writeLeaderboard` collects `entry.medianRun.baseSeed` into the seed list (`:1379-1406,1415`) and then asserts the leaderboard discloses no seed (`:1416`). But `medianRun` is a full `RunResultRecord` that may carry `baseSeed` (`RunResultRecordSchema`, `:262-265`), and `stripPrivateArtifactFields` does not remove it. So a leaderboard containing a baseSeed is rejected by its own hygiene check. `writeLeaderboardStrict` has the same shape (`:1447-1480`).
4. The strict writer is only stricter about the manifest source; both writers share the baseSeed inconsistency.

## How to fix

- Decide whether `baseSeed` is public: if not, strip it from the leaderboard view and add it to the private-key denylist; if yes, do not add it to the disclosure seed list.
- Require a non-empty seed list for public writes (no default `[]` when writing a leaderboard).

## Evidence class

Source-verified. Runtime not re-probed.
