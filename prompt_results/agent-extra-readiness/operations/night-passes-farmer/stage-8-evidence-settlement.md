# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that nightly execution holds, or is it cosmetic?

## What works

- The Night's execution log is persisted: `extendedSystems.lastAutomationNight = {yearIndex, day, executions}` (`src/farmbench/engine/automation.ts:806-820`), with one entry per rule/asset outcome (`applied`, `reason`, optional `enablingTool`, `activationTargetId`, `fieldId`).
- All downstream effects are real state: inventory/herd changes from `applyAutomationEffect` (`src/farmbench/engine/automation-effects.ts:801-845`), asset wear and condition (`useAutomationAsset`), ledger postings for maintenance and labour (`automation.ts:514-515`), power outage/fuel (`advancePowerNight`), and the proposed/activated irrigation work order - all in the canonical state, snapshots and hash (`src/farmbench/persistence/run-store.ts#commitPhaseImpl`).
- Notices carry deterministic, day-scoped ids (`appendAutomationNotice`, `automation.ts:129-155`), so advisory and power failures are auditable per day.
- `get_automation_status` exposes the current rule/asset state to the agent.

## What is broken or missing

- **Only the last Night survives.** `lastAutomationNight` is overwritten every Night, so a season archive cannot show the year's execution history - just the final entry plus whatever notices are still in the bounded notice list. There is no per-attempt automation summary in the manifest.
- **`applied` is not state-change evidence** (`FB-08-03`): notice-only executions are logged as applied, so the log cannot prove a capital rule did anything.
- **The `security` kind has no state effect** (`FB-08-01`), so a year with that rule can show 365 "applied" executions and no change.
- No counter asserts that a completed 365-day attempt had exactly 365 Night passes (stage 4).
- Runtime behavior for a fixed-seed year was **not re-probed**.

## How to fix

- Append to a bounded per-run `automationHistory` (or emit a phase-resolution record each Night) instead of overwriting a single entry; include it in the attempt manifest.
- Record `stateChanged: effect.state !== state` beside `applied`, and aggregate per season (`rulesExecuted`, `assetsUsed`, `workOrdersProposed`, `advisories`, `powerFailures`).
- Add the Night-pass counter assertion.

## Evidence

- `src/farmbench/engine/automation.ts:129-155,188-215,498-820`; `src/farmbench/engine/automation-effects.ts:801-845`; `src/farmbench/persistence/run-store.ts:1178-1235`; `src/farmbench/tools/registry/operations.ts:779+`.
- `lat.md/scheduler.md#Standing night automations`; `lat.md/scheduler.md#Capital automation`.
- Runtime: not re-probed.
