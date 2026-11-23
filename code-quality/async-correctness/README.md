# Async correctness — code-quality audit (analysis only)

This folder audits FarmBench's asynchronous code end to end against
`code-quality-prompts/15-async-correctness.md`: every promise awaited or
explicitly returned, every rejection mapped to a typed error, commits and
evidence kept in order, and wall-clock timing kept out of state and canonical
hashes. It follows the six-step trace in spec section 3 and verifies the real
seams named in section 4.

**This is a READ-ONLY audit.** No source file, test, config, `lat.md/`, README,
CONTRIBUTING, plan, deferred, or generated file was changed — not one line.
Every instruction in the spec that says "apply", "await", "return it
explicitly", "map", "extract", or "enrich" is recorded as a **PROPOSED** change
in [findings-and-fixes.md](findings-and-fixes.md), with file path, symbol,
current behavior, concrete replacement, and evidence. Implementation is a
separate, explicit follow-up request from the operator. No live model provider
was invoked; all probes were offline or read-only.

## Scope and method

- Read the non-test design docs first, per spec section 1: the highlighted
  `lat.md` files (`scripts-and-tooling.md`, `providers.md`,
  `persistence-formats.md`, `provenance-integrity.md`,
  `design-decisions.md#Determinism first`) plus `error-model.md`,
  `architecture.md`, `season-workflows.md`, `runner-internals.md`, and the root
  `README.md` / `CONTRIBUTING.md`. Excluded `plans/`, `deferred/`,
  `lat.md/tests/**`, and `lat.md/.cache/**`. `lat search` had no API key, so
  `lat locate`/direct file reads were used instead.
- Verified every section-4 authority against source:
  `src/farmbench/providers/session.ts#runProviderDay`,
  `src/farmbench/providers/types.ts#ProviderError/#classifyProviderError`,
  `src/farmbench/persistence/run-store.ts#openRunStore`,
  `src/farmbench/persistence/archive.ts#writeRunArchiveManifest`,
  `src/farmbench/season/orchestration.ts#orchestrateSeason`,
  `scripts/check-floating-promises.ts`, and `biome.json`.
- Ran read-only validation: `bun run floating-promises`, `bun run types`,
  `bun run lint`, `bun run check`, `bun test`, a focused async/determinism test
  subset, fixed-seed offline CLI probes, and a runtime probe of
  `classifyProviderError`. Output is captured in
  [step-6-validation.md](step-6-validation.md).

## Verdict

**Promise handling itself is clean — the gate passes with zero floating
promises — but the typed failure/retry contract is broken at the one seam that
schedules retries, and wall-clock latency leaks into the provenance seal.**

1. **High — retry hints lost.** `classifyProviderError`
   (`providers/types.ts:129-211`) does not short-circuit on an already-typed
   `ProviderError`. Adapters classify first, then `session.ts:679` classifies
   again: a server `retryAfterMs` becomes `undefined` and a non-retryable abort
   becomes `retryable: true` (both confirmed by a read-only runtime probe).
2. **Medium — double timeout ownership.** Adapter and session each wrap scored
   inference in `withProviderTimeout` (`openrouter.ts:127-132`,
   `ollama.ts:107-112`, `session.ts:632-654`), duplicating timers/listeners and
   leaving the deadline owner undocumented.
3. **Medium — timing in the seal.** Wall-clock `latencyMs`
   (`attempt.ts:506-508,551`) is inside the whole-manifest hash
   (`manifests.ts:34-58`), so `contentHash`/`archiveSeal` are not reproducible
   across runs of one seed. State hashes *are* deterministic (seed-1 probe
   matched twice).
4. **Medium-Low — gate blind spot.** `scripts/check-floating-promises.ts:24-49`
   checks only expression statements; an async callback passed to a
   promise-ignoring API would pass CI. Biome's nursery rule is correctly off.
5. **Low / Info.** HTTP-date retry conversion is correct but coupled to F-01;
   strong existing controls (F-06) and the environment-limited validation
   baseline (F-07) are recorded so fixes do not regress them.

Baseline validation: `floating-promises` **PASS**, `types` **PASS**, `lint`
**PASS** (295 warnings, 0 errors), focused 14-file async/determinism subset
**PASS** (74 pass / 0 fail), fixed-seed CLI determinism **PASS**. Full
`bun test` / `bun run check` hit sandbox timeouts and an unrelated apiary
assertion; `lat check` was unavailable (`lat` CLI absent, MCP tool returned
`Check failed` without detail). None of these failures was caused by this audit.

## Document index

| Step | Document | One-line status |
|---|---|---|
| 1. Find floating promises | [step-1-find-floating-promises.md](step-1-find-floating-promises.md) | Gate PASS: zero floating promises, zero `void promise`, zero `forEach(async`/`.map(async`; residual blind spot noted. |
| 2. Decide the contract | [step-2-decide-the-contract.md](step-2-decide-the-contract.md) | All promise seams awaited or explicitly returned; SQLite/store writes are intentionally synchronous. |
| 3. Handle failures | [step-3-handle-failures.md](step-3-handle-failures.md) | Typed `ProviderError`/`HarnessError` mapping present; F-01 breaks retry-hint preservation, F-02 duplicates timeouts. |
| 4. Preserve ordering | [step-4-preserve-ordering.md](step-4-preserve-ordering.md) | Parallel attempts re-sorted by runId; persistence, archive, lock, and evidence writes strictly ordered. |
| 5. Keep timing out of state | [step-5-keep-timing-out-of-state.md](step-5-keep-timing-out-of-state.md) | State hash deterministic; F-03 puts wall-clock `latencyMs` in the manifest seal. |
| 6. Validation | [step-6-validation.md](step-6-validation.md) | Captured PASS/timeout/blocked output for every required command. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-07 with exact file/symbol PROPOSED fixes and evidence. |

## Cross-cutting facts (source-verified)

- The authoritative gate is `scripts/check-floating-promises.ts` (compiler-
  resolved types, `void promise` accepted); `biome.json:10-29` does not enable
  Biome's nursery rule. `lat.md/scripts-and-tooling.md#Static type and module
  gates` records the `fc.assert` rationale.
- `ProviderError` (`providers/types.ts:56-79`) carries `code`, `provider`,
  `retryable`, and optional `retryAfterMs`; `classifyProviderError` (`:129-211`)
  maps HTTP status and message shapes but does not preserve an existing
  `ProviderError` (F-01).
- `withProviderTimeout` (`providers/transport.ts:48-99`) races a provider
  promise against timeout/abort with retryable/non-retryable `ProviderError`s and
  clears all timers/listeners in `finally`.
- `runProviderDay` (`providers/session.ts:313-961`) awaits every provider call
  and tool batch; `notify('completed')` follows a successful `invokeBatch`
  (`:869-880`).
- `orchestrateSeason` (`season/orchestration.ts:177-484`) runs bounded workers
  under `ProviderSemaphore`, then sorts `outcomes` and `manifests` by runId
  (`:408-414`, `:457-463`) before a single exclusive manifest write.
- `writeRunArchiveManifest` (`persistence/archive.ts:205-216`) builds and
  hashes the tree before `writeFileAtomic`; `openRunStore`
  (`persistence/run-store.ts:261-284`) is synchronous and transactional.

## Deliverable rule reminder

Documentation only. Do **not** apply `findings-and-fixes.md` to source without a
separate operator request. All "fixes" are proposals, not edits.
