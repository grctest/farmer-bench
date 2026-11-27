# Step 3 — Normalize unknowns

Replace caught-value casts with `errorMessage` so a thrown non-`Error` never becomes `undefined`.

## Source-verified authority

`src/farmbench/core/errors.ts:172-180` defines `errorMessage(error: unknown): string` as `error instanceof Error ? error.message : String(error)`, documented as "the single audited `unknown`-to-`string` conversion used by harness fault records, tool-error classification, and tool handler rejections". `harnessFaultFrom` (`:183-194`) uses it and bounds message/stack; `appendHarnessFault` (`:197-203`) caps at `MAX_HARNESS_FAULTS = 32`. `src/farmbench/tools/tool-codes.ts:941-954` (`classifyToolError`) also uses `errorMessage`.

## Divergence (source-verified)

A grep for the exact inline form `error instanceof Error ? error.message : String(error)` found **33 sites in `src/`** outside `errors.ts:179`, including:

- `src/farmbench/season/orchestration.ts:290,377,531` — harness-failure progress evidence and manifest errors; line 377 stores a `message` that travels into attempt evidence.
- `src/farmbench/providers/session.ts:284,401,442,452,639,695,713` — provider-day transcript errors and telemetry.
- `src/farmbench/engine/spatial/grid-tick.ts:994`, `src/farmbench/engine/compliance.ts:290`, `src/farmbench/engine/crop-operations.ts:709`, `src/farmbench/engine/crop-zone-commit.ts:318,456,563,597`.
- CLI and validity helpers: `cli/commands/timeline.ts:58`, `cli/commands/verify-run.ts:32`, `cli.ts:243`, `validity/metamorphic.ts:244`, `validity/nightly-harness.ts:217`, and others.

All of these handle a non-`Error` correctly today (`String(error)`), so there is **no observed runtime bug**; the defect is that a future change to the audited extractor (e.g. adding BigInt/symbol handling or redaction) would not reach 33 evidence paths. `lat.md/error-model.md:53` and `lat.md/design-decisions.md:87` describe `errorMessage` as the single shared extraction.

## Proposed fixes

F2 in [findings-and-fixes.md](findings-and-fixes.md): import `errorMessage` from `../core/errors.ts` (adjust relative path per file) and replace each inline ternary, starting with the harness/provider evidence paths. No behavior change.
