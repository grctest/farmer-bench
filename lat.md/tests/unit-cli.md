---
lat:
  require-code-mention: true
---
# CLI unit tests

Unit tests for CLI argument parsing and single-run command helpers.

## cli args

Verifies cli args: parses known flags and defaults to an empty map; rejects unknown flags with the command label.

Covers [[tests/unit/cli/args.test.ts]] with 5 tests.

[[src/farmbench/cli/args.ts#parseCliOptions]] is the single spec-table loop; [[src/farmbench/cli/args.ts#stringFlag]], [[src/farmbench/cli/args.ts#enumFlag]] and [[src/farmbench/cli/args.ts#intFlag]] build per-flag parsers so a numeric token cannot fall through into the next flag (`--seed 2` stays a seed and never sets `years`). Historical rejection messages (128-character seed cap, the two allowed driver values, positive safe-integer years with a ceiling of 100) are asserted verbatim because operators and scripts branch on that text. Unknown flags must include the command label, preventing a typo from being silently ignored. See [[cli-and-operations#Command surface]] and [[error-model#Validation boundaries]].

## scored run persistence writes a complete run

Verifies scored run persistence: a scripted-farm-year run writes a store, `scored_run_completion` phase log, score, manifest and archive.

Covers [[tests/unit/cli/args.test.ts]] with 1 test.

[[src/farmbench/cli/commands/run.ts#persistScoredRun]] is side-effect only; see [[remediation-state#Canonical state and persistence]].

## scored run persistence failure stays side-effect only

Verifies scored run persistence failure: a blocked data directory logs a warn and leaves the CLI exit status and result envelope unchanged.

Covers [[tests/unit/cli/args.test.ts]] with 1 test.

The catch around `persistScoredRun` logs `warn` but never changes the exit status, keeping publication evidence independent of local storage.

## with single run

Verifies with single run: rejects empty and multi-run directories without opening a database; hands the single run to fn and always closes the store.

Covers [[tests/unit/cli/with-single-run.test.ts]] with 2 tests.

[[src/farmbench/cli/with-single-run.ts#withSingleRun]] resolves the only run database via [[src/farmbench/cli/with-single-run.ts#resolveRunDbPath]] and refuses empty or multi-run directories before opening SQLite, so a read-only command cannot silently pick an arbitrary run. It hands a [[src/farmbench/persistence/run-store.ts#RunStoreReader]] slice to the callback and closes the store in a `finally`, preventing an unclosed store (and its lock/statement handles) from leaking even when the callback throws. The guard is what keeps `replay`/`verify-run` from fanning out against the wrong directory. See [[persistence-formats#Run directories and locks]] and [[cli-and-operations#Replay and reporting]].
