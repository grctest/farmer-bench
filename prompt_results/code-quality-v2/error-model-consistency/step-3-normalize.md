# Step 3 — Normalize messages

Replace casts with `errorMessage` and keep harness fault records bounded.

## Source-verified authority and bounds

`src/farmbench/core/errors.ts:172-180` `errorMessage(unknown): string`; `:183-194` `harnessFaultFrom` truncates message to 2,048 chars and stack to 1,024; `:197-203` `appendHarnessFault` drops the oldest when length ≥ 32. `lat.md/error-model.md:49-55` documents these as typed, bounded evidence rather than loose values.

## Divergence (source-verified, runtime-probed grep)

33 `src/` sites re-implement the same ternary instead of importing `errorMessage`:

- `src/farmbench/season/orchestration.ts:290,377,531` — harness failure progress/manifest evidence. Line 377 stores `message:` for a caught error during season scheduling; this is precisely a harness-fault-adjacent path.
- `src/farmbench/providers/session.ts:284,401,442,452,639,695,713` — transcript error strings and telemetry diagnostics.
- `src/farmbench/engine/spatial/grid-tick.ts:994`, `engine/compliance.ts:290`, `engine/crop-operations.ts:709`, `engine/crop-zone-commit.ts:318,456,563,597` — tool/engine rejection reasons.
- `src/farmbench/validity/metamorphic.ts:244`, `validity/nightly-harness.ts:217`, `validity/methodology.ts:177,201`, `validity/engine-exploits.ts:65`, `validity/capabilities.ts:151`; CLI: `cli.ts:243`, `cli/commands/timeline.ts:58`, `cli/commands/verify-run.ts:32`, `season/cli.ts:234,244,262`; `season/attempt.ts:109,202`; `providers/ollama.ts:197`.

All produce the same string as `errorMessage` for `Error` and non-`Error` values today, so no message-level bug is observed. The defect is governance: `lat.md/design-decisions.md:87` and `lat.md/error-model.md:53` call `errorMessage` the single audited extraction, but a change to it would not reach these 33 paths.

## Proposed fixes

F1 in [findings-and-fixes.md](findings-and-fixes.md). No bound needs changing: `MAX_HARNESS_FAULTS`/`MAX_HARNESS_FAULT_MESSAGE_CHARS` already enforce the documented limits.
