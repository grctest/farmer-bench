# Step 1 — Inventory throws and codes

Find raw throws, string-returned codes, and catch blocks that cast the caught value.

## Source-verified taxonomy

`src/farmbench/core/errors.ts:18-58` — `ERROR_CODES` has 39 stable codes; `:64-104` `ERROR_MESSAGES` has one string per code; `:114-134` `FarmBenchError`; `:137-146` `FarmBenchValidationError` (fixed `VALIDATION_ERROR`); `:149-157` `ToolInputError`; `:159-170` `HarnessFault`/`MAX_HARNESS_FAULTS = 32`/`MAX_HARNESS_FAULT_MESSAGE_CHARS = 2048`; `:206-216` `HarnessError`.

## Runtime-probed inventory

- `grep -rn "@ts-ignore\|@ts-expect-error" src tests scripts` → 1 intentional negative type test (`tests/unit/core/ids.test.ts:33`). No `as Error` casts were found in catch blocks by the scanned patterns; the dominant pattern is an inline ternary (next step).
- `grep -rn "catch (error)" src --include=*.ts` → **143 catch blocks**.
- `grep -rn "error instanceof Error ? error.message : String(error)" src --include=*.ts` → **33 sites** outside the definition at `errors.ts:179`.
- Tool handler codes are registered: `src/farmbench/tools/tool-codes.ts:149-664` `TOOL_RESULT_CODES` is a generated literal tuple, and the boundary test re-extracts `code: '...'` literals from `src/farmbench/tools` (documented at `:12-17`). No unregistered code was observed in the sampled handlers; the dispatcher fails closed at `dispatcher.ts:1457-1470`.

## Source-verified loose seam

`src/farmbench/tools/registry-types.ts:35-41` — `ToolInvocationResult.code: string` (and optional `status?`). `lat.md/error-model.md:21` describes this as deliberate: engine helpers return `string`, and `requireToolResultCode` narrows at the dispatcher. `dispatcher.ts:631` performs that narrowing; `:1457` verifies registration before envelope construction.

## Proposed changes

F1 (inline extractors) and F2 (loose handler code seam) in [findings-and-fixes.md](findings-and-fixes.md).
