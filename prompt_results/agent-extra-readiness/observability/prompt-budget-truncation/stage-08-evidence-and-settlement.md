# Stage 8 - Evidence and settlement

Does `transcript.json` show the agent received, and acted on, the
deadline/tool - or was it dropped?

No scripted run was executed: the batch rules forbid dispatcher probes and
source-only audits must not run the app. All runtime statements are
*not re-probed*.

## What the source shows (verified)

- The window record is the per-round evidence: `maxObservationChars`,
  `maxPromptChars`, `estimatedChars`, `overflow`, `truncated`,
  `trimmedSections`, `alertsDropped`, `criticalAlertsDropped`,
  `droppedCriticalAlertIds`, `droppedDeadlineAlertIds`,
  `droppedCriticalEnablingTools`, `unobservableCriticalAlerts` and the
  report key (`src/farmbench/providers/prompt.ts:57-92,915-944`).
  `runProviderDay` copies `trimmedSections` and `droppedCriticalAlertIds` into
  each transcript entry (`src/farmbench/providers/session.ts:641-651,671-679`).
- The persisted transcript is available from the run store
  (`store.listTranscriptEntries`, `src/farmbench/cli/commands/timeline.ts:36`),
  and the timeline falls back to it when the sidecar file is absent
  (`:47-86`).

## Defect

- **PB-03 (Medium)** - the per-run `transcript.json` artifact the prompt asks
  for is **consumed but never produced**: `src/farmbench/cli/commands/report.ts:25`
  builds its path and `src/farmbench/cli/commands/timeline.ts:47-60` tries to
  read it, but no runner or persistence writer creates it (repo-wide search for
  `transcript.json` finds only those two readers). The store transcript is the
  real artifact. Without it, the stage-8 evidence question can only be answered
  from the store, not from the requested file.

## Verdict

**Trimming evidence is recorded in the window/transcript records; the requested `transcript.json` artifact does not exist.**
