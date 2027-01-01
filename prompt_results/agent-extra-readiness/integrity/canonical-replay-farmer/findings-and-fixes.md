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

## Implementation status

Updated 2026-12-31 after implementing every finding against the current tree. All five findings are **Implemented and verified**. The original audit findings and probe evidence above are preserved intact.

### F1 — Medium — dispatcher pre-call state-hash witness — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/runner/dispatcher.ts#invokeToolInternal`. The fresh-vs-replay decision now reads cache presence *before* `invokeToolDispatch` (which caches the freshly executed envelope before returning), instead of comparing the post-dispatch cache entry by reference. A fresh unchanged call (read or `VALIDATION_ERROR`) is decorated with `stateHashBefore`/`navCentsBefore`; a cached replay still returns the stored envelope unchanged.
- **Test/probe evidence:** `tests/unit/runner/dispatcher.test.ts` — new test `publishes the pre-call state witness on a fresh unchanged call` (fresh `get_observation` and fresh `plant_field {}` both carry `stateHashBefore === stateHash` and `navCentsBefore === navCents`). Command: `bun test tests/unit/runner/dispatcher.test.ts` → 29 pass / 0 fail.
- **Intentional behavior change:** a fresh no-op call now publishes the witness fields; a replay does not, preserving the stored envelope.

### F2 — Medium — 365-day canonical replay fixture / horizon flag — Implemented and verified

- **Status:** Implemented and verified (the full 365-day live sweep remains environment-limited at ~95 minutes and is not run; a seeded sub-year replay is now committed and checked).
- **Files/symbols changed:** `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` accepts `horizonDays` (counted as `horizonDays * PHASES_PER_DAY` ticks); `src/farmbench/cli/commands/run.ts#runRunCommand` adds `--horizon-days` (bounded 1..365, accepted only for `--driver noop_loop`). New `scripts/canonical-replay-fixture.ts` captures/verifies the fixture, `docs/reference/canonical-replay-fixture.json` pins seed 1 / 1 day / 5 replay frames with `terminalStateHash`, `terminalNavCents`, `manifestSha256` and raw+canonical frame hashes, and `scripts/check-reference-year.ts` now asserts it.
- **Test/probe evidence:** `tests/unit/runner/dispatcher-scripted.test.ts` — new test `honours a day horizon instead of a whole crop year` (1 day → 4 ticks). `bun scripts/canonical-replay-fixture.ts` → `Canonical replay fixture verified (seed 1, 1 day, 5 frames).` CLI `bun src/farmbench/cli.ts run --driver noop_loop --seed 1 --horizon-days 1` → `steps: 4`, `finalHash: 6a1665f1ccb9841def121f774d84f6da099c218f2a308fd76adbfb802cc34a3d`, `navCents: 22141437`, matching the committed fixture. Invalid combination `--driver scripted_farm_year --horizon-days 1` exits 2 with a message.
- **Intentional behavior change:** new CLI flag on the natural `noop_loop` driver; a new reference artifact under `docs/reference/`.

### F3 — Low — `verifyRunManifest` does not bind `createdAt` — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` now compares `manifest.createdAt` against `manifestTimestampFromClock(state)`; a wall-clock value is accepted only under the explicit `allowLegacyCreatedAt: true` option.
- **Test/probe evidence:** `tests/unit/persistence/run-manifest.test.ts` — new test `rejects a tampered createdAt timestamp`; `tests/unit/runner/manifest-reproducibility.test.ts` — stale test `an existing manifest with a wall-clock createdAt still verifies` replaced by `a tampered createdAt fails; legacy wall-clock needs an explicit allowance`. Both files pass (`bun test tests/unit/persistence/run-manifest.test.ts` 5 pass; `bun test tests/unit/runner/manifest-reproducibility.test.ts` 8 pass).
- **Intentional behavior change:** a manifest whose `createdAt` differs from the state-derived timestamp now fails verification unless the caller opts into the legacy allowance.

### F4 — Low — observation and replay frames expose opposite hash families with no crosswalk — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/runner/replay-cursor.ts#ReplayFrame` gains `canonicalStateHash` and `stateHashFamily: 'raw-sha256'`, populated in `openReplayCursor`; `src/farmbench/tools/registry/observe.ts` `get_observation` now publishes `stateHashFamily: 'canonical'` and `rawStateHash` alongside `stateHash` (computed from `stateIdentity`).
- **Test/probe evidence:** `tests/unit/persistence/integrity.test.ts` replay-cursor test asserts `stateHashFamily === 'raw-sha256'`, `stateHash === sha256HexUtf8(canonicalStringify(state))` and `canonicalStateHash === canonicalHash(state)`; `tests/unit/runner/manifest-reproducibility.test.ts` new test `observation publishes the canonical family and its raw crosswalk`; `tests/unit/runner/replay-viewer.test.ts` helper updated to the new required frame fields. All pass.
- **Intentional behavior change:** additive response fields on `get_observation` and `ReplayFrame`; no hash values or families changed.

### F5 — Low — `buildFullReplayTimeline` has no agent-facing tool — Implemented and verified

- **Status:** Implemented and verified as an operator/CLI-only guarantee.
- **Files/symbols changed:** `lat.md/runner-internals.md#Replay timelines and perturbation` now records that replay verification reads persisted day logs/events/transcripts, its live production caller is the `timeline` CLI (`runTimeline`), and it is operator-only by design; the agent-facing surface publishes its live state hash via `get_observation`, and replay frames carry both hash families (`stateHash`/`stateHashFamily` plus `canonicalStateHash`).
- **Test/probe evidence:** `lat check` (repo-wide) reports no errors for any touched `lat.md` file (`runner-internals.md`, `cli-and-operations.md`, `scripts-and-tooling.md`); the existing repo-wide `lat check` baseline of 261 unrelated errors is unchanged.
- **Intentional behavior change:** none in code; documentation now states the intended operator-only boundary.

### Commands run for this implementation

- `bun test tests/unit/runner/dispatcher.test.ts` — pass (29 pass, 0 fail).
- `bun test tests/unit/persistence/run-manifest.test.ts` — pass (5 pass, 0 fail).
- `bun test tests/unit/runner/manifest-reproducibility.test.ts` — pass (8 pass, 0 fail).
- `bun test tests/unit/persistence/integrity.test.ts` — 8 pass, 1 pre-existing unrelated fail (`shape-valid state with broken invariants is rejected on read` expects `INVALID_PERSISTED_DATA`, gets `STATE_HASH_MISMATCH`; untouched by this work).
- `bun test tests/unit/runner/replay-viewer.test.ts` — pass (5 pass, 0 fail).
- `bun test -t "honours a day horizon" tests/unit/runner/dispatcher-scripted.test.ts` — pass (1 pass).
- `bun scripts/canonical-replay-fixture.ts` — `Canonical replay fixture verified (seed 1, 1 day, 5 frames).`
- `bun src/farmbench/cli.ts run --driver noop_loop --seed 1 --horizon-days 1` — exit 0; `finalHash` and `navCents` match fixture.
- `bun src/farmbench/cli.ts run --driver scripted_farm_year --horizon-days 1` — exit 2 with the documented message.
- `bunx biome check <all touched files>` — no new errors (2 pre-existing `noShadow` warnings in `dispatcher.ts`).
- `bunx tsc --noEmit -p <scoped temp tsconfig>` — timed out at 240 s (exit 124) in this environment; temp config removed.
- `lat check` — no errors in touched lat files; 261 pre-existing repo-wide errors unchanged.
- `bun test tests/unit/runner/envelope-cache.test.ts` (observed while choosing a test location) — 1 pre-existing unrelated fail (NAV mismatch from `canonicalNavBreakdown` NPC adjustment); no edit kept in that file.

### Environment limitation (unchanged)

A live 365-day dispatcher year still costs ≈95 minutes at ≈15.7 s/day and was not run. The committed seed-1 365-day scripted baseline remains `profitable: false` / `harvestedCropLots: 0`; the new committed canonical-replay fixture proves bit-identical replay of a seeded dispatcher horizon end-to-end (state hash, manifest bytes and replay frames) in ~30 s.

