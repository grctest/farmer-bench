# Findings and fixes — determinism and ruleset equivalence (re-audit)

Severity: **Medium** = contract/evidence gap with a concrete fix; **Low** = hygiene/boundary caveat. No **Critical/High** defect reproduced. Prose fixes only; no source/fixture/golden/`lat.md` changed.

## Open findings

### DA-1 (Medium) — exact system-set equality is optional in `runTick`
`[[src/farmbench/engine/tick.ts#runTick]]` (`:84–88`) calls `assertSameSystemSet` only when `expected !== undefined`; docs state the rejection unqualified. Production callers pass it. `[source-verified]`
**Fix:** make `expected` required (or default to `standardSystemNames({})` inside `runTick`); add a negative test with a missing system and no `expected`.

### DA-2 (Medium) — archive verification defaults to trust
`[[src/farmbench/validity/gates.ts#evaluateArchives]]` (`:399`) returns `true` when `verifyArchive === undefined`. The seed-commitment path already fails closed (`:301–303`). `[source-verified]`
**Fix:** invert the default so absence of a verifier fails closed, or require the verifier bundle in `validityReleaseReport`; update `lat.md/validity.md` if "trusted unless verified" is intended.

### DA-4 (Medium) — nightly evidence is single-process and lacks call-pattern/ruleset relations
`[[src/farmbench/validity/nightly-harness.ts#checkEndToEndExample]]` (`:177`) compares two runs in one process; `[[src/farmbench/validity/metamorphic.ts#METAMORPHIC_RELATIONS]]` has no hash/callId/ruleset relation. `[source-verified]`
**Fix:** add metamorphic relations for callId/batch invariance and standard-flag hash neutrality, plus a cross-process/locale job for `canonicalHash`/`stateHash`/`scoreFarmRun`.

### DA-3 (Low) — `canonicalHash` still throws a raw `TypeError` for nested `undefined`
`[[src/farmbench/core/canonical.ts#encode]]` rejects `undefined`; dispatcher stripping keeps agent calls safe. `[runtime-probed]`, `[source-verified]`
**Fix:** define one behavior in `canonicalHash` (serialize as `null` or throw a typed `FarmBenchValidationError`) and keep dispatcher stripping as defence in depth.

## Now-fixed / not reproducible since the earlier pass
- **H1 stale `stateHash` after `createSession`** — **not reproducible**: runtime probe shows digest equals fresh `canonicalHash`, changes on tick, and prior state stays stable. `[runtime-probed]`
- **H2 standard vs explicit-flag hash divergence** — **not reproducible**: seed-1 digest `09ca647bb41fbcf6…`; `run-config.ts` rejects non-herd detail for `standard`. `[runtime-probed]`, `[source-verified]`
- **M2 seed-set commitment not fail-closed** — **fixed** (`gates.ts:301–303`). `[source-verified]`
- **L1 baseline drift** — **fixed** (regenerated; driver hashes reproduce). `[committed-artifact]`

## What held
80 seed-addressed RNG streams with no mutable cursor; canonical key-order hashing and reproducible digests; immutable-state digest stability under the WeakMap cache; ruleset separation with a fixed standard hash contract; exact-set guard on production tick paths; deterministic season-seed derivation and fail-closed commitment; published reference hashes reproduced on this tree.
