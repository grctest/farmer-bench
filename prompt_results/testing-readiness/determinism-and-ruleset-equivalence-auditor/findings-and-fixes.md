# Findings and fixes — determinism and ruleset equivalence

Severity: **Medium** = contract/evidence gap with a concrete fix; **Low** = hygiene or boundary caveat. **No Critical/High defects reproduced** in this pass. All fixes are proposals only; no source, fixture, golden or `lat.md/` file was changed.

## Medium

### DA-1 — Exact system-set equality is optional in `runTick`
`src/farmbench/engine/tick.ts#runTick:84–88` calls `assertSameSystemSet` only when `expected !== undefined`; the docs (`lat.md/simulation.md#Tick ordering`, `lat.md/architecture.md#Rulesets and comparability`) state the rejection unqualified. Production callers pass it, so no live divergence was observed. **Fix:** make `expected` required (or default it to `standardSystemNames({})` inside `runTick`) and keep `validate:false` only for the documented Night-close cadence. Add a negative test with a missing system and no `expected`.

### DA-2 — Archive verification still defaults to trust when no verifier is given
`src/farmbench/validity/gates.ts#evaluateArchives:388` returns `true` for `verifyArchive === undefined`. The seed-commitment path was fixed (`:301–303` now requires a non-null expected hash), but the archive path was not. **Fix:** invert the default so absence of a verifier fails closed, or require the verifier bundle in `validityReleaseReport`; update `lat.md/validity.md#Independent verifiers` if "trusted unless verified" is actually intended.

### DA-4 — Nightly evidence is single-process and does not test call-pattern/ruleset invariance
`src/farmbench/validity/nightly-harness.ts#checkEndToEndExample:177` and `#runNightlyHarness:250` compare two runs in one process; `metamorphic.ts#METAMORPHIC_RELATIONS` has no hash/callId/ruleset relation. **Fix:** add metamorphic relations for callId/batch invariance and standard-flag hash neutrality, and a cross-process/locale job for `canonicalHash`/`stateHash`/`scoreFarmRun`.

## Low

### DA-3 — `canonicalHash` still throws a raw `TypeError` for nested `undefined`
`src/farmbench/core/canonical.ts#encode` is intolerant of `undefined`; the dispatcher strips undefined values for idempotency keys, so agent calls are safe. **Fix:** define one behavior in `canonicalHash` (serialize as `null` or throw a typed `FarmBenchValidationError`) and keep dispatcher stripping as defence in depth.

## Stale claims from the earlier audit (verified fixed here)

- **H1 stale:** `createSession` no longer leaves a stale `stateHash` — **R** after-session digest equals a fresh `canonicalHash` (`99ff83615bcb6e16…`).
- **H2 stale:** `standard` default and explicit `standard` (`cellM:10`, `livestockDetail:'herd'`) hash identically — **R** `09ca647bb41fbcf6…`; `run-config.ts` rejects non-herd detail for `standard`.
- **M2 partly stale:** fairness now fails closed on a tampered/missing seed-set commitment (`:301–303`); only the archive verifier default remains (DA-2).
- **L1 stale:** the scripted baseline was regenerated (seeds 1–3: −20,105,289 / −26,548,381 / −13,077,812¢) and `runScriptedFarmYear('1'|'2')` reproduces its hashes.

## What held

80 seed-addressed RNG streams with no mutable cursor; canonical key-order hashing and reproducible no-op/scripted digests across CLI and dispatcher call styles; ruleset separation with an exact standard hash contract; exact-set guard on all production tick paths; deterministic season-seed derivation and fail-closed seed-set commitment; published reference hashes reproduced on this tree.
