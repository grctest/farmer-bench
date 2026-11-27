# Code-quality prompt: The concurrency determinism guard

You are improving FarmBench's guarantee that a fixed seed produces the same canonical outcome regardless of how provider sessions and tool calls interleave. The purpose is to make concurrency a performance choice, not a source of hash drift, duplicated transcript lines, or lost commits.
 The focus is canonical-outcome stability under provider-session concurrency.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/concurrency-determinism/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/test", or "consolidate" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/runner-internals.md#Concurrency and commit helpers` — provider semaphores, FIFO acquisition and commit interleaving.
- `lat.md/runner-internals.md#Session snapshots and perturbation` — which mutable seams a session snapshot must capture.
- `lat.md/runner-internals.md#Observation and result caching` — cached views and their invalidation after a concurrent commit.
- `lat.md/code-quality-improvements.md#Determinism and canonical shape` — the fixed-seed byte-identical contract.

From these documents first, understand which state is shared, which is session-local, and where a scheduling decision could leak into a hash or a transcript before proposing any change.

## 2. Adopt the role

Adopt the perspective of a senior TypeScript engineer responsible for the contract under review. You may propose edits to source and backlinks, but you must not change runtime behavior or values in this pass. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the loop

Walk the docs and the source together, checking that each claim has a live implementation owner and that no drift is hidden behind a generated artifact.

1. **Concurrency inventory** — map every provider semaphore, FIFO acquire/release, and commit boundary; confirm no shared mutable state escapes the lock.
2. **Interleaving invariance** — run one seed at different interleavings and compare canonical hashes, transcript slices, and idempotency envelopes for equality.
3. **Checkpoint arithmetic** — confirm checkpoint-id merging and transcript-tail trimming use exact deltas so no line duplicates or disappears.
4. **Sharded versus inline close** — confirm sharded and inline night-close produce bit-identical state and that grid/rollup-cache state is restored consistently.
5. **Validation** — attach repeated-seed diffs, determinism tests, `bun run check`, and `lat check` output as evidence.

## 4. Verify reality against intent in the codebase

Go beyond the doc list into the implementation. Check that every proposed change points at a symbol that actually exists and still owns the behavior the section claims. Specifically verify:

- `src/farmbench/runner/semaphore.ts#ProviderSemaphore` — the primitive whose ordering must be accounted for.
- `src/farmbench/runner/session-commit.ts#commitSessionPhase`, `src/farmbench/runner/session-commit.ts#snapshotSessionGrid` — that commits and snapshots are ordered and complete.
- `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseSync`, `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline` — that both paths converge.
- `src/farmbench/core/canonical.ts#canonicalHash` — the arbiter of bit-identical outcomes.

## 5. Scope guardrails

Keep scope on implementation structure and provenance. Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated — this prompt is not a cleanup pass. Do not edit generated instruction files, `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/concurrency-determinism/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Attach repeated-seed diff output, determinism test results, `bun run check` and `lat check` as evidence that the proposed change preserves behavior.
