# 11. Exit codes

## Contract
Graph-level rejections exit 1 and argument-shape errors exit 2 (`lat.md/cli-and-operations.md#Command surface`).

## Evidence
- Exit 2 observed: `replay --probe` (unknown flag → "replay requires exactly one run directory"); `replay --strict` ("replay --strict requires --resume").
- Exit 1 observed: `verify-run` missing dir ("No run found."), tampered run ("Run archive or state manifest verification failed."), `export-run` tampered ("Run archive checksum verification failed.").
- Exit 0 observed: catalog check, smoke, report, replay frames, timeline, archive-run, export-run, verify-bundle, compare-archives, import-run, verify-run.
- Code: `runCli` returns 0/1/2; `validity`/`publish` refused decisions return 1 and malformed evidence returns 2.

## What works
- The 1-vs-2 separation is respected on the exercised commands.

## Gaps
- `compare-archives` non-identical returns 0 (see stage 9).
- `replay --probe` is misclassified as a usage error (stage 5).

## Fix
- See stages 5 and 9.

