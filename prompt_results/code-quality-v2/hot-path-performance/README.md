# Hot-path performance — re-run audit (current source)

Re-run verdict: **PARTIAL — 3 current findings, 2 previously reported high-severity items fixed.** The two highest-severity items (no-op cached hashing and unsafe in-place session defaulting) are now implemented; the remaining items are bounded-cache/observation-path optimizations. No code was changed, so bit-identity is compared against committed artifacts and repeated runs only.

## Evidence legend
Evidence labels used throughout this folder:
- **[SRC]** source-verified — direct read of current `src/`, `scripts/`, `tests/`, `lat.md/`, or root docs.
- **[RT]** runtime-probed — read-only command (`bun`/`lat`/`bun test`/grep) executed against the current tree.
- **[ART]** committed-artifact — value read from a checked-in file such as `api-manifest.json`, `tests/golden/*.json`, or `scripts/file-size-baseline.json`.
No repository file was modified; every fix below is a prose proposal only.


## Previously reported, now resolved
| Prior finding | Current status | Evidence |
|---|---|---|
| F1 (High): `canonicalHashCached` was a no-op wrapper over uncached `canonicalHash` | **RESOLVED** — `canonical.ts:53-57` now hashes `canonicalStringifyCached(value)` with the same domain prefix; `facade.ts:398-399` `stateHash` now calls it | [SRC] + [RT] (`wire-canonical-helpers` 8 pass; cached==uncached assertions at `zz-todo-v3-contracts.test.ts:1060,1066`; that file has 37 pass / 1 unrelated CLI-leaderboard fail) |
| F2 (High): enabling F1 was unsafe because `createSession` mutated shared run state | **RESOLVED** — `dispatcher.ts:379-388` clones `run` and `run.state` before defaulting `marketRhythm` | [SRC] |

## Current findings
1. **Medium** — `get_observation` still calls `buildObservation` directly, bypassing the bounded FIFO `cachedObservation`. [SRC]
2. **Medium** — rollup cache still has no entry cap and never prunes dead `WeakRef`s. [SRC]
3. **Low** — `drawUniform` still allocates a `Uint8Array`, `DataView` and three encoded byte arrays per draw. [SRC]
4. **Info** — benchmarks improved and stay within budget with an unchanged realism checksum `33.8787`; golden/reference gates currently fail for unrelated committed-artifact drift. [RT] + [ART]

## Document index
- `step-1-profile.md` — measured baseline and hot path map.
- `step-2-hypotheses.md` — hypotheses, including the two now-closed prior hypotheses.
- `step-3-proposed-optimizations.md` — conservative, value-neutral proposals.
- `step-4-equivalence-proof.md` — hash/golden/parity protocol and current results.
- `step-5-resource-bounds.md` — LOD and cache-cap analysis.
- `step-6-validation.md` — benchmark, gate and test evidence.
- `findings-and-fixes.md` — severity-ranked findings with exact fixes.
