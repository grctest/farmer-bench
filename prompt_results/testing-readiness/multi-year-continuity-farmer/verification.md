# Verification: multi-year continuity

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. **Runtime: not re-probed** (no `bun test`, check chain, model provider
or lat CLI was run; no dispatcher probe was authorized).

## What was verified (source-verified)

- `absoluteRunDay` is a validated, monotonic cross-year coordinate
  (`src/farmbench/core/calendar.ts:94`).
- `runScriptedFarmYears` exists and is reachable from the CLI
  (`src/farmbench/runner/scripted.ts:231`, `cli/commands/run.ts:286`).
- Carry-over paused/overdue ages use absolute days, not day-of-year
  (`engine/scheduler/carry-over.ts:390-391,532`); caps are 5/21/21/7 days
  (`:93,96,114,123`).
- Stored quality ages on `yearIndex * 365 + day` (`engine/crop-quality.ts:1223`).
- Perennial age comes from `yearIndex` and yield history is bounded
  (`engine/perennial-blocks.ts:1284,560-599`).
- Lease notice recurrence handles terms beyond 365 days
  (`engine/lease-shared.ts:25-30`).
- Stewardship report is a pure opening-vs-terminal read
  (`runner/stewardship.ts:44`).
- Snapshots are addressable by year/day/phase and nightly mode keeps the year
  boundary (`persistence/run-store.ts:259,271`,
  `persistence/snapshot-storage.ts:84-96`).
- Retention only replaces verified harness errors on the same seed
  (`validity/retention.ts:74-97`).

## What was not verified

- No live 2–3 year run, so no assertion that every seam persists rather than
  resets at day 365.
- Upkeep debt economics under the current ruleset.
- Archive chain validity after a multi-year run.
- Actual certification/lease renewal settlement amounts.

## Queries used

- `grep` over `lat.md` for `multi-year|carry-over|perennial|certification|lease renewal|upkeep debt|stewardship|year boundary|absoluteRunDay`.
- `grep` over `src/farmbench` for the prompt's named symbols
  (`runScriptedFarmYears`, carry-over constants, `advanceStoredCropQuality`,
  `perennialBlockFactor`, `certificationDaysRemaining`,
  `missedNoticeRecurrenceDay`, `buildStewardshipReport`).
- Targeted reads of `core/calendar.ts`, `runner/scripted.ts`,
  `scheduler/carry-over.ts`, `crop-quality.ts`, `perennial-blocks.ts`,
  `lease-shared.ts`, `runner/stewardship.ts`, `persistence/run-store.ts`,
  `validity/retention.ts`.

## Evidence summary

Most prompt-named symbols exist and are year-index aware. One stale symbol
location was found (lease notice recurrence). No multi-year golden artifact
exists to guard against resets.
