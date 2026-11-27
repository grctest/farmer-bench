# Step 3 — Normalize messages through `errorMessage`

## 3.1 The canonical extractor (and its bound)

`src/farmbench/core/errors.ts:172-180` declares `errorMessage` the "single
audited `unknown`-to-`string` conversion used by harness fault records, tool-error
classification, and tool handler rejections" and implements it as
`error instanceof Error ? error.message : String(error)`.

`harnessFaultFrom` (`:183-194`) calls it and caps the message at
`MAX_HARNESS_FAULT_MESSAGE_CHARS = 2_048` (`:170`, applied at `:184`); the stack
is separately capped at 1,024 chars (`:187`). `appendHarnessFault` caps list
length at `MAX_HARNESS_FAULTS = 32` (`:167`, `:196-203`). Tests pin all three:
`tests/unit/core/errors.test.ts:62-89` including the long-message slice at
`:69-72` and non-`Error` values at `:83-89`.

`classifyToolError` uses the shared extractor (`tool-codes.ts:666`); its former
duplicated ternary is gone.

## 3.2 Remaining duplication: 34 inline copies

A source-wide grep finds `error instanceof Error ? error.message : String(error)`
at 35 locations — one canonical definition plus **34 call sites** that bypass it.
Grouped by path:

**Attempt / season classification path (highest impact):**
- `season/attempt.ts:109` — `AttemptHarnessFailure` constructor message.
- `season/attempt.ts:202` — `recordHarnessFailure` message persisted to manifest.
- `season/orchestration.ts:290,377,531` — progress/failure messages.
- `season/cli.ts:234,244,262` — CLI season diagnostics.

**Provider path:**
- `providers/types.ts:139` — inside `classifyProviderError` (then redacted).
- `providers/ollama.ts:197`.
- `providers/session.ts:284,401,442,452,639,695,713` — seven sites.

**Engine fallback paths:**
- `engine/compliance.ts:290` — warning message inside `recordFallbackWarning`.
- `engine/crop-operations.ts:611` — warning message inside `recordFallbackWarning`.
- `engine/crop-zone-commit.ts:282,374,481,515` — four rethrow messages.
- `engine/spatial/grid-tick.ts:1000` — warning message.

**Tool handlers:**
- `tools/registry/field-work.ts:889` — failure `reason`.

**CLI / validity diagnostics:**
- `cli.ts:243`, `cli/commands/verify-run.ts:32`, `cli/commands/timeline.ts:58`.
- `validity/nightly-harness.ts:217`, `validity/methodology.ts:177,201`,
  `validity/metamorphic.ts:244`, `validity/engine-exploits.ts:65`,
  `validity/capabilities.ts:151`.

`lat.md/design-decisions.md:61-65` and `lat.md/error-model.md:43` make the
single-extractor and bounded-evidence promises; these 34 sites violate the
former, and the attempt-level sites also violate the latter (they do not apply
the 2,048-char cap that `harnessFaultFrom` applies).

## 3.3 Proposed normalization (TEXT ONLY — not applied)

1. `season/attempt.ts`: import `errorMessage` and
   `MAX_HARNESS_FAULT_MESSAGE_CHARS` from `core/errors.ts`; replace `:109` and
   `:202` with `errorMessage(error).slice(0, MAX_HARNESS_FAULT_MESSAGE_CHARS)`.
   Before: `cause instanceof Error ? cause.message : String(cause)`; after: the
   capped call. This makes `AttemptHarnessFailure.message` and the persisted
   `recordHarnessFailure` message bounded and consistent with `HarnessFault`.
2. `season/orchestration.ts:377`, `season/cli.ts:234,244,262`, `cli.ts:243`,
   `cli/commands/*.ts`, `validity/*.ts`: import `errorMessage`, replace inline
   ternaries. Message content is unchanged for current `Error` throws.
3. `providers/types.ts:139`: before
   `redactProviderText(error instanceof Error ? error.message : String(error))`;
   after `redactProviderText(errorMessage(error))` — keep redaction order.
4. `providers/ollama.ts:197`, `providers/session.ts:284,401,442,452,639,695,713`:
   same replacement.
5. Engine warning sites `engine/compliance.ts:290`,
   `engine/crop-operations.ts:611`, `engine/spatial/grid-tick.ts:1000`, and
   rethrow sites `engine/crop-zone-commit.ts:282,374,481,515`, plus
   `tools/registry/field-work.ts:889`: same replacement.
6. Add a grep/check guard so new
   `instanceof Error ? … : String(...)` copies in `src/farmbench/` are rejected
   (consistent with the existing boundary-code inventory test pattern at
   `tests/unit/tools/boundary.test.ts:289-315`).

No behavior change is intended except bounding the previously unbounded
attempt-level messages.
