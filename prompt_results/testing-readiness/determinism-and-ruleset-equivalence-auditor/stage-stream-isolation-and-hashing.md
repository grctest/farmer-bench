# Stage: stream isolation, canonical hashing and call-pattern invariance

Docs: `lat.md/simulation.md#Determinism`, `lat.md/state-model.md`,
`lat.md/provenance-integrity.md`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `uniform`, `canonicalHash` |
| Reachable | Yes | engine-wide |
| Executed | Yes | every stochastic draw and every state hash |
| Effective | Yes | stateless draws, UTF-16 key order |
| Observable | Yes | `finalHash`, snapshot hashes |
| Settled/durable | Yes | persisted hashes |
| Repeatable/economical | Yes | |

## Per-stage trace

- **Streams:** `RNG_STREAMS` is a closed union (`core/rng.ts:7-86`);
  `uniform(seed, stream, day, phase, index)` is stateless
  (`core/rng.ts:96-104`); `rngPhaseCoordinate` folds `[yearIndex, phase,
  entityType, entityId]` into the phase (`:107-120`). One domain cannot read
  another's stream, so a weather change cannot perturb markets.
- **Hashing:** `canonicalHash` prefixes `farmbench-canonical-json-v<N>` and
  serialises with `compareCodeUnits` (UTF-16), never `localeCompare`
  (`core/canonical.ts:56-60`, `:213`).
- **Call-pattern invariance:** `idempotencyKey` is content-addressed
  (`dispatcher.ts:890-908`). In a multi-call batch, a failed call triggers
  `restoreSessionMutable(session, snapshot)` which rolls back the whole batch
  (`dispatcher.ts:1728-1739`), so earlier successful calls in the same batch
  are undone. Invariance therefore holds for all-successful batches only
  (F-12-02).
- **Write-only cache:** `rememberRawCallId` stores under `raw-call-id:<id>`
  but no code reads that key (`dispatcher.ts:877-887`) (F-12-04).
- **Source symbol:** `src/farmbench/core/rng.ts#uniform`,
  `src/farmbench/core/canonical.ts#canonicalHash`,
  `src/farmbench/runner/dispatcher.ts#invokeToolBatch`.
- **Evidence class:** source-verified.
