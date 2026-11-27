# Async correctness — analysis-only audit (v2)

This folder is a fresh, source-verified audit of FarmBench's asynchronous paths
against `code-quality-prompts/15-async-correctness.md`. It targets the stated
goal: **every promise awaited or explicitly returned, every rejection mapped to
a typed error, commits/evidence in a fixed order, and wall-clock time out of
state and canonical hashes.**

**READ-ONLY.** No source file, test, config, `lat.md/`, README, CONTRIBUTING,
plan, generated file, or cache was changed — not one line. Every "fix" is a
**proposal in text only** in [findings-and-fixes.md](findings-and-fixes.md).
Command-based validation (Bun, tests, benchmarks, `lat check`) was
**intentionally skipped per operator instruction**; see
[step-6-validation.md](step-6-validation.md).

## Method

- Design intent read first (spec §1): `lat.md/scripts-and-tooling.md`,
  `lat.md/providers.md`, `lat.md/persistence-formats.md`,
  `lat.md/provenance-integrity.md`, `lat.md/design-decisions.md#Determinism
  first`, `lat.md/error-model.md`, `lat.md/runner-internals.md`,
  `lat.md/season-workflows.md`, `lat.md/scheduler.md`, `lat.md/persistence.md`,
  plus root `README.md` and `CONTRIBUTING.md`. `plans/`, `deferred/`,
  `lat.md/tests/**`, and `lat.md/.cache/**` were excluded. Semantic `lat
  search` returned no results (no API key), so direct file reads were used
  for all design-intent citations.
- Async seams traced by reading `async` functions, `Promise`/`await`, `catch`
  blocks, provider calls, abort/timeout paths, and fs/store writes in `src/`
  and `scripts/`. Evidence is `file:line` citations only.
- The earlier `code-quality/async-correctness/` audit was consulted **only as a
  light cross-check**. Its findings were reportedly fixed; each was
  re-verified against current code. Several were indeed fixed; the highest-value
  results here are the **remaining gaps and partial fixes** that verification
  exposed.

## Verdict

The core promise plumbing is clean: no floating promises in current source, all
persistence writes awaited and ordered, parallel attempts re-sorted by `runId`,
and the two most visible earlier defects are genuinely fixed
(`classifyProviderError` short-circuits typed errors at
`providers/types.ts:137`; the async-callback arm of the gate exists at
`scripts/check-floating-promises.ts:102-114`).

**The most important remaining gaps are:**

1. **High — the F-03 determinism fix is incomplete.** `SCORED_ATTEMPT_FIELDS`
   (`season/manifests.ts:27-70`) still puts `archivePath` (an absolute
   data-directory path), `archiveDigest` (a hash of `run.sqlite`, which contains
   wall-clock `created_at` rows), `harnessErrors[].stack`, and transient
   context-discovery fields into `attemptContentHash`. Seals remain
   non-reproducible for persisted/harness-failed runs.
2. **Medium — the F-02 double timeout is deferred, not fixed.** Both adapters
   and the session race `withProviderTimeout` on every scored inference
   (`transport.ts:9-11` documents the deferral).
3. **Medium — `invokeBatch` throw path is not typed.** `session.ts:846-889`
   uses the raw thrown message as `errorCode` and classifies internal dispatcher
   faults as `agent_failure` instead of `harness_error`.
4. **Medium-Low — recovery failures are swallowed.** `attempt.ts:741-769` has
   three bare `catch {}` blocks that discard `failManagedRun`/`close` faults
   without typed evidence.
5. **Low — latent gate/contract gaps.** The gate only recognizes `forEach` on
   known collection receivers; `ProviderTelemetryStore` hooks are typed
   synchronous so an async implementation would float un-awaited.

## Document index

| Step (spec §3) | Document | Status |
|---|---|---|
| 1. Find floating promises | [step-1-find-floating-promises.md](step-1-find-floating-promises.md) | Zero in source; gate now covers `forEach(async …)` but has residual blind spots. |
| 2. Decide the contract | [step-2-decide-the-contract.md](step-2-decide-the-contract.md) | All current seams awaited/returned; two structural contract ambiguities remain. |
| 3. Handle failures | [step-3-handle-failures.md](step-3-handle-failures.md) | Typed error model mostly held; batch-throw path and recovery catches are gaps. |
| 4. Preserve ordering | [step-4-preserve-ordering.md](step-4-preserve-ordering.md) | Commit/archive/evidence order preserved; best-effort recovery can leave locks. |
| 5. Keep timing out of state | [step-5-keep-timing-out-of-state.md](step-5-keep-timing-out-of-state.md) | State hash clean; manifest seal still absorbs wall clock/environment. |
| 6. Validation | [step-6-validation.md](step-6-validation.md) | Command-based validation intentionally skipped per operator instruction. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked A-01…A-09 with exact before/after proposals; in-scope vs blockers separated. |

## Deliverable rule reminder

Documentation only. Do **not** apply `findings-and-fixes.md` to source without a
separate operator request. All fixes are proposals, not edits.
