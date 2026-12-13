# Stage 4 - Cache invalidation

Objective: an observation cache must be invalidated when the underlying state changes. The adversarial case is the in-place mutation from this prompt: same state object identity, different content.

Design references: `lat.md/runner-internals.md#Observation and result caching`, `lat.md/design-decisions.md#Immutable state`, `lat.md/provenance-integrity.md#Canonical hashing`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | Caches are internal: canonical subtree cache (`src/farmbench/core/canonical.ts:16`), NAV cache (`src/farmbench/engine/facade.ts:44-45`), dispatch snapshot/tool-name caches (`src/farmbench/runner/dispatcher.ts:305-318`), observation cache (`src/farmbench/engine/observe.ts:701-703`), prompt-body cache (`src/farmbench/providers/prompt.ts:484`). |
| Reachable | Yes | Every snapshot, prompt and observation read traverses at least one of them. |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Partial | Under `FARMBENCH_VERIFY_CACHE=1` the canonical cache re-encodes hits and throws on drift (`canonical.ts:120-131`), NAV re-hashes (`facade.ts:408-432`), the dispatch snapshot cache is invalidated on digest change (`dispatcher.ts:549-557`, `:655-681`) and the tool-name cache checks its hash (`dispatcher.ts:1632-1653`). Neither observation cache consults the flag. |
| Observable/recoverable | Partial | `CanonicalCacheMutationError` (`CANONICAL_CACHE_MUTATION`) covers canonical/NAV only. A stale observation or prompt body has no error path. |
| Settled/durable | N/A | All caches are in-memory WeakMaps. |
| Repeatable/economical | Yes | Identity keys avoid re-serialization. |

## Trace (source-verified)

- `src/farmbench/engine/observe.ts#cachedObservation` (741-760): `OBSERVATION_CACHE` is a `WeakMap<FarmState, Map<string, Observation>>` keyed by state identity; the secondary key covers seed, yesterday, systems, NAV, rounds and full transcript entries (`:706-732`). A comment states "state identity changes on every mutation" - true by engine contract, not enforced for an in-place mutation.
- `src/farmbench/providers/prompt.ts#buildDayPrompt` (494-943): `OBSERVATION_BODY_CACHE` is keyed by `session.run.state` identity plus `observationCacheKey` (`:589-605`, `:606-620`). That key contains observability, perturbation, `options.transcript?.length`, `session.transcript.length`, and a content hash only when `options.promptContentHash === true`.
- Inputs missing from that key: `rounds` (projected into the view at `observe.ts:3678`), `navCents`, transcript content (only lengths are keyed), and the observability seed (`prompt.ts:532-535`).
- Rollback: `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` clears `snapshotCache` (`:150`) but cannot clear the module-level observation/prompt caches keyed by the restored state object.
- Canonical cache's one production consumer is `src/farmbench/runner/reflection.ts:59` (`canonicalStringifyCached`); `canonicalHashCached` itself has no production caller.

## Observed state changes, rejection codes, score effects

| Path | In-place mutation | Rejection code | Score effect |
| --- | --- | --- | --- |
| `stateHash` / snapshot writer | Detected (recomputed) | none | none |
| `canonicalHashCached` (tests only) | Stale unless verify flag | `CanonicalCacheMutationError` under flag | none |
| `navSnapshot` | Stale unless verify flag; flag throws on drift | `CanonicalCacheMutationError` under flag | NAV display only |
| dispatcher `snapshotCached` | Stale unless verify flag; flag clears | none (cache reset) | envelope evidence only |
| `availableTools` | Stale unless verify flag | none | tool availability evidence |
| `cachedObservation` | Stale view, no flag check | none | observation shown to agent |
| `OBSERVATION_BODY_CACHE` | Stale prompt body, no flag check | none | prompt shown to agent |

## Result

**Partial.** The caches that feed hashes and envelopes are checkable under the opt-in flag. The two caches that build the agent-visible observation/prompt body are identity-keyed and outside it, so the prompt's in-place-mutation test can produce a stale observation with no error. See F-50-2.
