# Invariant 2 — Canonical hashing

**Verdict: PARTIAL.** Canonical JSON is stable across key insertion order, processes and locales, and the golden/reference hashes reproduce exactly. But the *identity-keyed cache* used by `stateHash` returns a stale digest after `createSession` mutates state in place, so two processes that hash the same logical state at different points can report different hashes.

## Intent (docs)

- `lat.md/state-model.md#Canonical envelopes` — `toCanonical`/`hashCanonical`/`parseCanonicalEnvelope`/`roundTripCanonical` wrap payloads with a kind tag.
- `lat.md/provenance-integrity.md#Canonical hashing` — canonical JSON + SHA-256 gives stable identity independent of key order or locale; `stateHash` hashes whole farm state.
- `lat.md/design-decisions.md#Immutable state` — "Engine state is treated as immutable, which makes caching by identity safe"; `snapshot` caches by state identity.
- `lat.md/design-decisions.md#Hash order` — anything reaching a hash has fixed, explicit order; `compareCodeUnits` never `localeCompare`.
- `lat.md/testing.md#Golden runs` — golden no-op hashes pin whole-run identity.

## Reality (source)

- `src/farmbench/core/canonical.ts#canonicalHash` (`:37-45`) — `sha256("farmbench-canonical-json-v1\0" + canonicalStringify(value))`; single-vendor `@noble/hashes`.
- `src/farmbench/core/canonical.ts#encode` (`:64-164`) — sorts object keys with `compareCodeUnits` (`:147`, `:166-169`, `:180-182`); rejects non-finite/unsafe integers (`:77-87`), `undefined`/function/symbol (`:89-93`), cycles (`:95-97`), accessors (`:150-155`); frames `Map`/`Set` deterministically (`:107-128`).
- `src/farmbench/core/canonical.ts#canonicalStringifyCached` (`:25-27`) / `canonicalHashCached` (`:48-56`) reuse a `WeakMap<object,string>` keyed on object identity (`:16`, `:99-100`, `:159`).
- `src/farmbench/engine/facade.ts#stateHash` (`:324-325`) calls `canonicalHashCached`; `#snapshot` (`:308-320`) and `#navSnapshot` (`:295-306`) also cache by state identity.
- `src/farmbench/engine/state/canonical.ts:17-67` and `src/farmbench/engine/state/model-canonical.ts:49-78` — envelope/model variants reuse the same core function.
- `src/farmbench/catalog/loader.ts#hashCatalogBundle` (`:337-…`) hashes an explicit ordered list of bundle tables with `canonicalHash` (uncached).
- `src/farmbench/persistence/archive.ts#buildRunArchive` (`:130-151`) sorts entries by path (`:139-141`) and hashes `{runId, entries}` (`:142-149`); `verifyRunArchive` (`:243-250`) rehashes.
- `src/farmbench/version.ts:4-8` — `VERSION`/`ENGINE_VERSION` `0.1.0`, `SCHEMA_VERSION` `1`.

## Runtime evidence (seed 1)

| Probe | Result |
|---|---|
| Key-order variant `{z,a{y,b},arr}` vs reordered object | `canonicalStringify` equal; `canonicalHash` equal `256fd8ac52cb4bc1bf075d8e45ef6fb5429598484d7dec8dc192486a3ba6d3a4` |
| `hashCatalogBundle` vs `run.catalogHash` | `34a211f2965ba32d4b6610c17ccd48bc522aed51ebd187e5447a104aeedfdfdf` (equal) |
| `stateHash(createRun({seed:'1'}).state)` | `a103cd896d9459bcb67780936c0fec45a184653d6e3ff3b7cf8cc7361586d3f3` (equals golden `initialStateHash`) |
| Same, after 4 `endPhase` ticks | `5561beeaad1ee0668d88df38cbca360da30becde7a628b6aab9605e74bce026b`; `snapshot` agrees |
| Four separate processes with `LANG/LC_ALL ∈ {C, en_US.UTF-8, de_DE.UTF-8, tr_TR.UTF-8}` | all four hashes above byte-identical |
| Full 1,460-tick golden replay (`probe-golden-reference.ts`) | 1,460/1,460 shard hashes match; catalog hash matches; final clock `1:1:morning:1460` |

### Divergence found: stale cached hash after in-place mutation

`src/farmbench/runner/dispatcher.ts#createSession` (`:285-302`) mutates `run.state.extendedSystems` in place, inserting `marketRhythm: {appliedReports: []}` when absent (`:291-302`). `stateHash` uses the identity cache, so a state hashed *before* `createSession` keeps its old digest:

| Sequence | `stateHash` (cached) | `canonicalHash` (fresh) |
|---|---|---|
| `createRun` → `stateHash` → `createSession` → `stateHash` | `a103cd896d…d3f3` | `e218760234e37124fc86254ba96f3943664690951a73ac068e85f9d6155838ac` |
| `createRun` → `canonicalHash` (primes no cache) → `createSession` → `stateHash` | `e218760234e…` | `e218760234e…` |
| `createRun` → `createSession` → `stateHash` (never hashed before) | `e218760234e…` | `e218760234e…` |

So **the reported state identity depends on whether `stateHash` was called before session creation**, directly contradicting `lat.md/design-decisions.md#Immutable state` and the cross-process identity claim. Note that both are valid states (the seam is intended), but the cache must not mask the change.

Secondary: `canonicalHash` throws a raw `TypeError: Canonical JSON does not allow values of type undefined` (`:89-93`) if any nested arg is `undefined`. `src/farmbench/runner/dispatcher.ts#stripUndefinedValues` (`:659-674`) now sanitizes tool args before `idempotencyKey` hashes them (`:699-707`), so `invokeTool(session,'manage_forage',{action:'budget',targetHeadDays:undefined})` returns `VALIDATION_ERROR` in the current tree. This defect was recorded in `agent-readiness-v2/forage-hay-enterprise-farmer/stage-1-orientation.md:21` and `agent-readiness-v2/large-crew-multi-foreman-farmer/stage-5-task-lifecycle.md:20`; it is **fixed since those docs** (concurrent edit; dispatcher mtime 2026-11-21 06:17).

## Cross-relevance to agent-readiness-v2

- `agent-readiness-v2/crops-only-farmer/findings-and-fixes.md:132-136` (F-14) and `stage-7-profit.md:42` — explicit standard flags change hashes (see `ruleset-contract.md`).
- `agent-readiness-v2/integrated-two-enterprise-farmer/stage-5-work-order-interaction.md:37` — moving a `trafficable` write or reordering livestock/apiary "changes golden hashes"; confirms the project treats golden hashes as the comparability tripwire.
- `lat.md/validity-evidence.md#Baselines` still claims the shipped script is "profitable on one of the three seeds" while also calling all three unprofitable (`:11`); stale doc, mirrored by `agent-readiness-v2/pure-tenant-farmer/stage-7-profit.md:24`.

## Proposed fixes (prose only)

1. In `src/farmbench/runner/dispatcher.ts#createSession`, build the `marketRhythm` seam on a **cloned** `FarmRun`/`FarmState` (spread `state` and `extendedSystems`) instead of assigning into `run.state` at `:291-302`; or initialize the seam in `createRun` so sessions never mutate state.
2. Invalidate/avoid the identity caches (`SNAPSHOT_CACHE`, `NAV_CACHE` in `facade.ts`, `CANONICAL_STRING_CACHE` in `core/canonical.ts`) whenever a state object is mutated; alternatively make `stateHash` use uncached `canonicalHash` for the root object.
3. Decide a single behavior for `undefined` in `canonicalHash`: either serialize it (e.g. as `null`) or throw a typed `FarmBenchValidationError`; keep dispatcher sanitization as defense in depth and add a regression for deep `undefined`.
4. Add a cross-process hash job to the nightly harness (see `evidence.md`) so a stale cache could not pass a single-process double-run check.
