# Stage 5 — Logged actions (verification-ready, v4)

Filing a log still works; the automatic log seam does not exist.

**Works.** `fileLogEntry`/`file_log_entry` and `operationsLogCoverage` (`src/farmbench/engine/operations-log.ts`) still produce bounded `filedByAgent:true` rows and coverage percentages, and chain audits can now be written explicitly (stage 3).

**Still broken (VRF-4).** `src/farmbench/engine/commands.ts:1` remains `@intentional-unwired`, and `completeWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1053`) has no `appendOperationsLogEntry`/`RECORDABLE_OPERATIONS` call, so a completed recordable work order never closes its own log gap. The agent must file every entry manually. Source-verified, runtime not re-probed.
