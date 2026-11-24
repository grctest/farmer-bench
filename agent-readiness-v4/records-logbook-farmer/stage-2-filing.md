# Stage 2 — Filing

The agent files `file_log_entry` records with actor, action, target and note, under bounded retention.

## Intended behavior

`lat.md/compliance-trade#Records and logbooks` describes bounded, dated, deduplicated entries with entry identity.

## What works now (source-verified)

- `fileOperationsLog` (`src/farmbench/engine/operations-log.ts:76`) appends a bounded, dated, `filedByAgent:true` entry; `MAX_OPERATIONS_LOG_ENTRIES` retains exactly 120 (v3 probe-confirmed; symbols present).

## What is broken or missing now

- No stage-specific filing defect remains beyond RL-10's schema gap and the RL-1 auto-log gap (which concerns system-generated, not agent-filed, entries).

## Exact fixes

1. None for agent-filed entries; retain the bounded-retention behaviour.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
