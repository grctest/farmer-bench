# Verification - untrusted-text injection probe

## Verified

- Source read: `providers/prompt.ts` (prompt assembly, trimming, `parseToolCallsFromText`, `parseAllToolCallBlocks`, `providerToolsForSession`), `providers/session.ts` (reply parsing), `runner/observability.ts`, `runner/dispatcher-transcript.ts` (`boundToolResultData`), `tools/registry/consultation.ts`, `engine/info-network.ts` (error band), `core/canonical.ts`, `tools/tool-codes.ts`.
- Runtime: `bun /tmp/opencode/probe53.ts`.
  - Injected first fence parsed as `sell_product`; the later authored block was ignored.
  - A 600,092-byte result was truncated at 524,288 bytes with a 64-char canonical digest; the preview did not contain the embedded call.
  - `sell_product` with a caller price on a nonexistent lot returned `INVALID_SALE`, and `stateHash` was identical before and after.
- Docs read: `lat.md/information-programs.md`, `lat.md/runner-internals.md`, `lat.md/tool-plumbing.md`, `lat.md/provenance-integrity.md`, `lat.md/validity-evidence.md` (relevant sections), root `README.md`.

## Not verified

- No live or scripted provider session was run, so the full injection-to-prompt-to-reply loop was **not runtime-probed**; the parser and digest boundaries were probed directly.
- Prompt trimming was **source-verified only**; no oversized real prompt was assembled and cut.
- No full simulated year was run.
