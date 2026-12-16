# Testing prompt: The dispatcher / phase-budget stress farmer

This is **not** a production strategy. It is a test of the tool plumbing under pressure: round budgets, phase windows, 3-strike locks, idempotency, transactional batches, and telemetry. The question is whether an agent that acts a lot can still make progress without corrupting state or hitting opaque dead ends.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/simulation.md` — Phase clock, sleep and multi-day advance.
- `lat.md/tools.md` — Dispatcher sessions, budgets, idempotency, batches, observations.
- `lat.md/tool-domains.md` — Result codes and schema fallbacks; `lat.md/error-model.md` — boundaries and codes.
- `lat.md/runner-internals.md` — Guards, limits, transcripts, telemetry.
- `lat.md/cli-and-operations.md` — run/replay/timeline reporting.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what the documented limits are.

## 2. Test objective

Adopt the perspective of an agent that fills every phase with tool calls: saturate round budgets, call mutating tools at Night, trigger the 3-strike phase lock, use `invokeBatch` with intentional failures, reuse `callId`s, attempt multi-day sleep with excessive end-day transitions, and check telemetry/transcripts after each phase. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Phase budgets** — per-phase round limits enforced; `lockedUntilPhase` reported so the agent knows when a lock clears.
2. **Night gates** — mutating calls at Night rejected with `PHASE_NOT_ALLOWED`; read-only reads, dry-run previews and phase-advance tools still callable.
3. **Idempotency** — reused `callId` + changed args cannot replay a stale result; duplicates do not double-post.
4. **Batches** — `invokeBatch` is transactional with rollback on failure; telemetry records attempts.
5. **Sleep/advance** — `parseSleepRequest` and `MAX_END_DAY_TRANSITIONS` clamp correctly; each phase still commits a snapshot and transcript.
6. **Result codes** — `ok`/`queued`/`partial`/`rejected`/`error` derive consistently from `toolStatusForCode`.
7. **Progress** — despite heavy call volume, useful work still completes and the year ends normally.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/runner/dispatcher.ts` (`invokeToolCore`, `invokeTool`, `invokeBatch`, `sessionOperatorTelemetry`, idempotency keys), `src/farmbench/runner/phase-controller.ts` (`parseSleepRequest`, `MAX_END_DAY_TRANSITIONS`).
- `src/farmbench/runner/limits.ts`, `src/farmbench/runner/invoke-guards.ts`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#toolStatusForCode`.
- `src/farmbench/tools/tool-codes.ts`, `src/farmbench/tools/dry-run.ts#invokeDryRun`, `src/farmbench/engine/observe.ts#buildObservation` (round budget), `src/farmbench/runner/dispatcher.ts` (`lockedUntilPhase` on `LIMIT_REACHED`, `phaseLocks` telemetry).
- `src/farmbench/runner/observability.ts`, `src/farmbench/runner/timeline.ts`, `src/farmbench/cli/commands/replay.ts`, `src/farmbench/persistence/run-store.ts#openRunStore`.
- `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/tick.ts#runTick` — every dispatched phase still commits.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not raise limits or change phase windows to make the test pass; report any silent truncation or uncommitted phase.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/dispatcher-phase-stress-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per plumbing area, citing the relevant `lat.md` docs and source files, recording observed codes and state hashes, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
