# Findings and fixes

Re-derived on 2026-12-29 from the current tree with fixed-seed (`seed 1`) probes and the committed seed-1 reference artifacts. Every finding cites a file/symbol pair with its live-caller chain or a probe observation.

## F1 — Medium — the dispatcher's pre-call state-hash witness is dead on the public tool path

- **What the contract claims:** a refusal or read leaves the caller able to prove "state before = after" on the wire; `ToolEnvelopeBase` publishes `stateHashBefore`/`navCentsBefore` "present only when the call left it unchanged" (`src/farmbench/runner/dispatcher.ts:328-331`).
- **What the code does:** `invokeToolDispatch` caches every freshly executed envelope at `dispatcher.ts:1109` (`session.idempotency.set(cacheKey, final)`), then returns it. `invokeToolInternal` decides replay-vs-fresh by reference identity at `dispatcher.ts:1010` (`if (session.idempotency.get(cacheKey) === result) return result;`) — so **every fresh call takes the replay branch** and the decoration at `dispatcher.ts:1025-1030` is unreachable. The same bug applies to `cashBeforeCents`/`cashAfterCents`? No — that block is inside the failure-receipt branch before line 1010? It runs on line 1015-1024; only the "unchanged state" decoration after line 1025 is skipped.
- **Evidence (`runtime-probed`, seed 1):**
  - `get_observation` (read-only, state unchanged): envelope keys are `ok, status, code, data, stateHash, navCents, roundsUsed, roundsLeft, phaseClosing, availableTools`; `stateHashBefore === undefined`, `navCentsBefore === undefined`.
  - `plant_field {}` (`VALIDATION_ERROR`, state unchanged): `stateHashBefore === undefined`.
- **Impact:** an agent that obeys the design cannot prove a rejected action was a no-op from the response; it must call `get_observation` again and hold its own prior hash. This directly weakens the canonical-replay orientation lens.
- **Fix:** in `invokeToolInternal` (`dispatcher.ts:1000-1030`), record whether the call was already cached **before** dispatch (`const wasCached = session.idempotency.has(cacheKey)` before `invokeToolDispatch`) and use that boolean, not object identity, to decide whether to decorate. Or delete the `set` in `invokeToolDispatch` and let `invokeTool` cache after decoration. Cover with a dispatcher test asserting `stateHashBefore === stateHash` on a fresh no-op read and a fresh `VALIDATION_ERROR`.

## F2 — Medium — the 365-day canonical replay was not re-probed, and the committed seed-1 year is not profitable

- **Evidence (`runtime-probed` + `committed-artifact`):**
  - One simulated day (`advance_one_day`, seed 1) measured **15,659 ms** → a 365-day year is ≈95 minutes, impractical here.
  - `docs/reference/scripted-year-baseline.json` seed 1: `outcome completed`, `terminalNavCents 12064668`, `profitCents -23045970`, `profitable false`, `harvestedCropLots 0`, `finalHash 362bcd64…`.
  - `realism/bench/bench.json` seed 1 full-year: `finalStateHash a8713b8e…` (a different driver, so it does not reproduce the scripted reference hash).
- **Impact:** the prompt's stage-8 question ("does a fixed-seed 365-day year show bit-identical replay and manifest verification") has no live proof in this environment, and the only committed seed-1 full-year artifact is an unprofitable year with zero harvests. "Run a profitable canonical replay year" is not supported by shipped evidence.
- **Fix:** ship a committed `--seed 1` canonical-replay fixture (dispatcher scripted year with `stateHash`, manifest bytes hash and replay-frame fingerprint) and/or add a `--horizon-days <n>` flag to the dispatcher runner so a seeded sub-year can be replayed and kept byte-identical in CI. Record the expected hash in `docs/reference/` and assert it in `scripts/check-reference-year.ts`.

## F3 — Low — `verifyRunManifest` does not bind `createdAt`

- **What the code does:** `writeRunManifest` writes `createdAt: manifestTimestampFromClock(state)` (`src/farmbench/persistence/run-manifest.ts:88-101`), but `verifyRunManifest` only shape-checks `typeof record.createdAt === 'string'` (`run-manifest.ts:50-58,146-158`) and never recomputes it.
- **Evidence (`runtime-probed`, seed 1):** rewriting `createdAt` to `1999-01-01T00:00:00.000Z` still returns `verifyRunManifest === true`.
- **Impact:** the "sealed" manifest's timestamp is not sealed; a manifest can be silently edited while still verifying.
- **Fix:** in `verifyRunManifest`, compare `manifest.createdAt === manifestTimestampFromClock(state)` (legacy manifests that hold a wall-clock value can be accepted only under an explicit legacy allowance). Add a unit test in `tests/unit/persistence/run-manifest.test.ts`.

## F4 — Low — observation and replay frames expose opposite hash families with no crosswalk

- **What the code does:** `get_observation` returns the domain-prefixed canonical hash (`tools/registry/observe.ts:362`), while `openReplayCursor` frames carry the raw SHA-256 family (`runner/replay-cursor.ts:98`, written by `snapshot-storage.ts:75-76`). `validity/state-identity.ts` documents the two families and `STATE_HASH_SURFACES`, but neither surface carries the other family.
- **Evidence (`runtime-probed`, seed 1):** observation envelope `stateHash = 2fd19c9d…`; replay frame `stateHash = b5d9a0e5…` and `framesHashIsRawSha256 = true`, `framesHashIsCanonical = false`. `canonicalHash` (`2fd19c9d…`) ≠ `sha256HexUtf8(canonicalStringify(state))` (`c328fa…`).
- **Impact:** an agent or verifier comparing an observation hash with a replay-frame hash sees a mismatch on an unchanged state and may conclude the replay diverged.
- **Fix:** add `canonicalStateHash` (or `stateHashFamily`) to `ReplayFrame` in `runner/replay-cursor.ts`, and/or include `stateHashFamily: 'canonical'` in the `get_observation` data. Alternatively expose `stateIdentity` on both.

## F5 — Low — `buildFullReplayTimeline` has no agent-facing tool

- **What the code does:** the only production caller is the `timeline` CLI (`src/farmbench/cli/commands/timeline.ts:83`); the other occurrences are `tests/unit/runner/replay-viewer.test.ts`.
- **Impact:** an agent playing a season cannot itself verify the replay timeline through the public tool surface; it relies on an out-of-band CLI. The documented helper is reachable by operators, not by the farmer.
- **Fix:** if in-season replay verification is part of the contract, expose a read-only `get_replay_timeline` / `get_replay_frame` tool over the persisted store (or document that replay verification is an operator/CLI-only guarantee). At minimum, record in `lat.md/runner-internals.md` that `buildFullReplayTimeline` is operator-only by design.

## Non-findings (verified good)

- **No divergent state-hash path.** `facade.stateHash` (`facade.ts:447-449`) is a direct `return canonicalHash(state);` with no cache; `snapshot()`, `envelopeStateHash` (`dispatcher.ts:682-684`) and `get_observation` (`observe.ts:362`) all reach it. `canonicalHashCached` is `@intentional-unwired` (`canonical.ts:74-81`) and its digest equals the uncached path.
- **No hash-valid/domain-invalid acceptance.** `verifyRunManifest` calls `assertStateInvariants(state)` (`run-manifest.ts:119`) and returns `false` on failure; the snapshot read path also calls it (`snapshot-storage.ts:378`). Probe: a ledger/cash-inconsistent but canonically hashed state is rejected on both paths.
- **Manifest tamper detection.** Wrong `runId`, wrong `catalogHash`, changed state, rewritten `stateHash`, missing and malformed manifests all return `false` (probe).
- **Replay determinism.** `buildFullReplayTimeline` is order-stable across repeated calls in one session and merges by tick → seq → id (`replay-cursor.ts:329-337`); frames carry the exact snapshot state hash.
- **Re-run determinism.** Two independent seed-1 runs with the same action script produced identical step hashes, terminal hash, snapshot hash and byte-identical manifest JSON.
- **Schema fallbacks are not permissive.** 526 tools total; 111 hand-written / 415 generated schemas, 0 permissive, 0 unknown (`get_validity_status` probe).

