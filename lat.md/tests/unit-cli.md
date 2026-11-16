---
lat:
  require-code-mention: true
---
# CLI unit tests

Unit tests for CLI argument parsing and single-run command helpers.

## cli args

Verifies cli args: parses known flags and defaults to an empty map; rejects unknown flags with the command label.

Covers [[tests/unit/cli/args.test.ts]] with 5 tests.

## with single run

Verifies with single run: rejects empty and multi-run directories without opening a database; hands the single run to fn and always closes the store.

Covers [[tests/unit/cli/with-single-run.test.ts]] with 2 tests.
