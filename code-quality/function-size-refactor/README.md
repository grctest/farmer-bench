# Function-size refactor — analysis deliverables

This folder is the **read-only audit** requested by `code-quality-prompts/06-function-size-refactor.md`. No source, test, config, `lat.md/`, plan, deferred, generated, or README file was changed. Every "fix" in these pages is a **proposal** to be implemented only after a separate, explicit operator request.

## Scope

The audit traces the refactor loop against the actual tree:

1. [step-1-identify-oversized-functions.md](step-1-identify-oversized-functions.md) — gate semantics, offenders, and the near-threshold list.
2. [step-2-map-responsibilities.md](step-2-map-responsibilities.md) — phase maps for each pressure point, pure vs stateful.
3. [step-3-extract-helpers.md](step-3-extract-helpers.md) — exact proposed helper contracts and call sites.
4. [step-4-preserve-order-and-draws.md](step-4-preserve-order-and-draws.md) — RNG, canonical-order, and Night-subsystem invariants that constrain extraction.
5. [step-5-cover-the-helpers.md](step-5-cover-the-helpers.md) — unit-test and `// @lat:` backlink plan.
6. [step-6-validation.md](step-6-validation.md) — command output captured before any change, plus environment blockers.

The ranked findings, with exact file/symbol-level proposals, live in [findings-and-fixes.md](findings-and-fixes.md).

## Headline result

`bun run function-size` **passes**: 574 source files, 8,834 functions, 0 violations, 0 ratcheted exceptions. The authoritative limit is 800 lines (`scripts/check-function-length.ts:5`) with empty exception maps (`:6`, `:9`). No function currently exceeds it, so there is nothing to "fix" for the gate today.

The real result of the audit is a **maintainability-risk ranking**:

- The largest function is 791 lines — **9 lines of headroom** from a blocking `check` gate.
- 12 functions are at or above 700 lines; 3 are at or above 780.
- The spec's named targets (`runTick`, `endPhase`, `scoreFarmRun`, `buildObservation`, `invokeTool`) are 27–190 lines and already factored; the pressure is in tool handlers, per-tick engine systems, observation view builders, and provider/script loops.

## Runtime and evidence notes

- Bun was not on `PATH`; all commands used `/workspace/.tools/bun` (Bun 1.3.14), the same version pinned in `package.json`.
- `/tmp` is a full 200 MB tmpfs, so probe scripts were run inline with `bun -e` and long outputs were piped through `tail`.
- No live model provider was invoked; all work was fixed-seed / provider-free.
