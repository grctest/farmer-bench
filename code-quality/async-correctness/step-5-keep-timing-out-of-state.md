# Step 5 — Keep timing out of state and canonical hashes

Wall-clock timing must never enter state or a canonical hash. This document
separates the verified-good state path from the one provenance-hash gap found.
No code was changed.

## 5.1 Design intent

`lat.md/design-decisions.md#Determinism first`: "Every stochastic path is
seed-addressed, and wall-clock time is excluded from state and hashing."
`lat.md/provenance-integrity.md#Canonical hashing`: canonical JSON + SHA-256
gives stable identity independent of key order or locale.
`lat.md/season-workflows.md#Manifests and sealing` and
`season/orchestration.ts:129-130` (`manifestGeneratedAt` "for reproducible
artifact comparisons") show the intended separation: injectable timestamps for
artifacts, seed-addressed values for scored content.

## 5.2 Verified: wall clock is excluded from state and the state hash

- State JSON is serialized with `canonicalStringifyCached(state)` and hashed
  with `sha256HexUtf8(stateJson)` (`run-store.ts:854-855`, `:911-912`,
  `:939`). `new Date().toISOString()` appears only in metadata columns
  (`created_at` on `run_meta`/`run_score`/`run_opening`/`state_snapshot`/
  `provider_turn`/`transcript_entry`, `started_at`/`completed_at` on
  `inference_request`), never inside `state_json` (`:321-336`, `:427-439`,
  `:640-653`, `:973-985`).
- The RNG is seed/stream/day/phase/index addressed
  (`lat.md/design-decisions.md#Determinism first`, `core/rng.ts#uniform`); no
  `Date.now()` or `performance.now()` reaches it.
- Read-only CLI probe at fixed seed (no provider, no repo writes):

```
$ bun run farmbench run --seed 1   (run A)
{"steps":1460,"finalHash":"f7cc8a0ef9ffeb29bc80518202ba0f2758889c5c65ac52faab4adf55785d5d85","navCents":19358948}
$ bun run farmbench run --seed 1   (run B)
{"steps":1460,"finalHash":"f7cc8a0ef9ffeb29bc80518202ba0f2758889c5c65ac52faab4adf55785d5d85","navCents":19358948}
```

The log-line timestamps differed between runs while `finalHash` and `navCents`
were identical — direct evidence that wall clock does not enter state/hash.

- Performance measurement is isolated: `validity/performance.ts:81-114` uses
  `performance.now()` and documents "Date.now() must not be used for budgets"
  (`:81-82`); `checkBudget` validates finite non-negative `elapsedMs` (`:59-73`).
  Budget results are evidence, not state.

## 5.3 Finding: wall-clock latency enters the manifest content hash (F-03, Medium)

**Evidence chain:**

1. `providers/openrouter.ts:100,152` and `providers/ollama.ts:71,126` set
   `latencyMs: Date.now() - started` on `ProviderResponse`.
2. `providers/session.ts:573,657` copies it into successful transcript entries,
   and `:630,698-700` computes `Math.ceil(performance.now() - attemptStartedAt)`
   for failed attempts (`latencyMs: attemptLatencyMs` at `:731`).
3. `season/attempt.ts:506-508` sums `entry.latencyMs` across the day loop into
   the attempt-local `latencyMs` (`:458`), then places it in the manifest core
   at `:551`.
4. `season/manifests.ts:34-42` `attemptContentHash` removes **only** `contentHash`
   from the manifest before `canonicalHash(core)` — so `latencyMs` is hashed.
5. `season/manifests.ts:48-58` `sealManifestContentHashes` folds those hashes
   into `archiveSeal`; `season/attempt.ts:606,666` stores `contentHash` twice
   (pre- and post-archive).

By contrast, `generatedAt` sits on `SeasonManifestBundle`
(`manifests.ts:11-25`) and is injected at `manifests.ts:64,120-126` precisely
so artifact comparison is reproducible; it is **not** part of `attemptContentHash`.

**Effect:** two runs of the same seed and model produce different `contentHash`
and `archiveSeal` whenever real latency differs. The seal therefore cannot
serve the cross-run comparison purpose implied by `manifestGeneratedAt`, and
the broad reading of "wall-clock time is excluded from ... hashing" in
`lat.md/design-decisions.md#Determinism first` is not met for manifest hashes.
The state hash and score remain deterministic (§5.2), so this is strictly a
provenance/manifest issue — rankings and golden runs are unaffected.
Environment-dependent evidence strings (`telemetryErrors`, `observerErrors`,
`attemptWarnings`, `contextError`) are hashed for the same reason and deserve
the same review.

**Proposed fix (text only):** define an explicit scored-core projection used by
`attemptContentHash` (`manifests.ts:34-42`) that includes every ranking/
provenance field (`runId`, `seasonId`, `provider`, `modelKey`, `seed`,
`baseSeed`, `outcome`, `failureClass`, `score`, `navCents`, `navBasis`,
`openingNavCents`, `stateHash`, `usage`, model settings, `promptTemplateHash`,
conduct/stewardship) but excludes non-deterministic telemetry (`latencyMs`, and
after review `attemptWarnings`/`telemetryErrors`/`observerErrors`/`contextError`).
Equivalently, keep `latencyMs` on the manifest but move it into a separate
evidence object omitted from the hash — the same pattern used for `generatedAt`
at the bundle level. Add a regression test next to
`tests/unit/season/manifest-seal.test.ts:115-121` asserting two manifests that
differ only in `latencyMs` hash identically, while a `navCents` change still
changes the hash. Do **not** touch state hashing, `canonicalHash`, or the no-op
golden fixtures.

## 5.4 Other timing uses (no change proposed)

- `types.ts:125` `date - Date.now()` converts an HTTP-date `Retry-After` into a
  delay; this is transport behavior and correctly wall-clock-based, but F-01
  currently drops the resulting hint before backoff.
- `persistence/*`, `season/progress.ts:47`, `season/reports.ts:148`,
  `logging.ts:47` write ISO timestamps as evidence metadata, not hashed content.
  `run-directory.ts:181` records `acquiredAt` in `run.lock`, which is explicitly
  excluded from archive manifests (`persistence-formats.md#Archives and bundles`).

## 5.5 Verdict

The determinism guarantee for **state and scores holds**. One Medium finding
(F-03) concerns the separate manifest seal; its fix is proposed only.
