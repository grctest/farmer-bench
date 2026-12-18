# Stage 8 - Evidence and settlement

## What this stage must prove

After a busy day, an auditor can answer from stored artifacts: which alerts, deadlines and
enabling tools reached the agent, which were trimmed, and what the agent did in response.
The contract is `lat.md/providers.md#Retries, telemetry, and evidence`,
`lat.md/runner-internals.md#Turn transcripts`,
`lat.md/persistence.md#Run store` and `lat.md/cli-commands.md#Replay, timeline, and diff`,
plus the audit prompt's requirement to capture the per-run `transcript.json`.

## What works

- Every provider round writes a `TranscriptEntry` carrying the prompt fingerprint, channel,
  usage, latency, error code and the window evidence: `trimmedSections`,
  `droppedCriticalAlertIds`, `budgetChars`, `maxPromptChars`, `toolSchemaChars`,
  `outputReserveChars`, `truncated`, `alertsDropped`, `criticalAlertsDropped`,
  `droppedDeadlineAlertIds`, `droppedCriticalEnablingTools` and `contextDegraded`
  (`src/farmbench/providers/session.ts#promptWindowEvidence`, session.ts:524-557;
  `TranscriptEntry`, session.ts:89-150).
- Those turns are persisted through `ProviderTelemetryStore.recordProviderTurn(s)` into the
  `provider_turn` table (`src/farmbench/persistence/run-store.ts`, run-store.ts:672-733),
  and the attempt manifest carries `contextSource`, `contextTokens`, `contextDegraded`,
  `contextError`, `transcriptRounds`, `providerDays`, `phasesCompleted` and usage
  (`src/farmbench/season/attempt.ts#executeAttempt`, attempt.ts:598-620, 640-683).
- The dispatcher transcript (tool name, round, phase, error code) is committed with every
  phase (`src/farmbench/runner/session-commit.ts#commitSessionPhase`,
  session-commit.ts:77-110), so the agent's calls are stored.
- The dashboard prompt-budget view reads the window fields and discloses trimmed/truncated
  turns, capped at `MAX_PROMPT_BUDGET_TURNS` = 50 rows and 12 ids per list
  (`src/_elysia/app/src/prompt-budget.ts`, prompt-budget.ts:7-10, 41-124, 158-187).
- `src/farmbench/runner/narrative.ts#exportTranscript` serializes recorded rounds without
  re-invoking the model (narrative.ts:121).

## What is broken or missing for an AI agent (and its auditor)

1. **`transcript.json` is consumed but never produced** (`PBT-05`).
   `src/farmbench/cli/commands/report.ts#runReport` attaches
   `transcriptPath: <dir>/transcript.json` unconditionally (report.ts:25), and
   `src/farmbench/cli/commands/timeline.ts#runTimeline` tries to read it and falls back to
   the store rows with a warning (timeline.ts:43-70). No run path writes it:
   `exportTranscript` has no caller anywhere in `src/`, and `persistScoredRun`
   (`src/farmbench/cli/commands/run.ts#persistScoredRun`) writes the store, manifest and
   archive only. The audit prompt's stage-8 artifact therefore does not exist.
2. **The prompt itself is never stored** (`PBT-05`, `PBT-06`). `provider_turn` keeps the
   `TranscriptEntry` fields and a bounded tool-arg preview (`recordProviderTurn`,
   session.ts:480-522), not the prompt text or the observation the agent saw. A
   `promptFingerprint` can prove two prompts differed, not what they contained. Rebuilding
   the prompt requires replaying `buildDayPrompt` against a restored snapshot, and no
   replay command does that.
3. **Provider-turn retention drops most of a 365-day season** (`PBT-06`).
   `PROVIDER_TURN_RETENTION` is 5,000 rows per run (run-store.ts:114) and the oldest rows
   are pruned on every insert (run-store.ts:672-733). At 40 rounds/day a full year is up to
   14,600 turns, so early-season window evidence is gone from the archived `run.sqlite`;
   nothing else keeps a copy (`attempt.ts` aggregates the transcript into counters only,
   attempt.ts:598-620).
4. **Reduced-observability losses are not recorded** (`PBT-04`).
   `PromptWindow.unobservableCriticalAlerts` (prompt.ts:76-92, 545-561, 937-939) is not in
   `promptWindowEvidence` and has no `TranscriptEntry` field, so a critical alert removed by
   `--observability delayed|missing` (a live season flag, season/cli.ts:104, 769) leaves no
   trace in the run artifacts.
5. **Tool results are truncated in the conversation and never persisted**
   (`PBT-07`). `src/farmbench/providers/conversation.ts#toolResultContent` slices every
   result to `MAX_TOOL_RESULT_PREVIEW_CHARS` = 2,000 characters (conversation.ts:122-145;
   limits.ts:23), while `boundToolResultData` only guarantees a front-loaded critical
   section for results over 512 KiB (`src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`,
   dispatcher-transcript.ts:246-281). Older rounds are then collapsed to 240 characters
   and folded into summaries by `#trimConversation` (conversation.ts:238-304). The full
   result is not written to the store, so once the conversation is trimmed it is
   unrecoverable.
6. **The bounded preview can lose its own critical tail** (`PBT-08`).
   `#decisionCriticalPreview` preserves `alerts`/`deadlines` (top-level and under
   `changes`) but not `notices`, work-order pauses or herd care objects
   (dispatcher-transcript.ts:185-243). `criticalText` is then sliced to
   `MAX_CRITICAL_RESULT_PREVIEW_CHARS` = 1,200 (dispatcher-transcript.ts:263-269;
   limits.ts:26), which can cut the critical JSON mid-object, and the 2,000-character
   conversation slice can cut it again.
7. **Settlement is not linked to the prompt decision.** Transcript rows record the tool
   names the agent called (session.ts:1294-1296) and the state changes settle normally, but
   no artifact joins "deadline/alert shown in prompt N" to "tool called in round M" to
   "ledger posting P". The dropped-id fields are the only bridge, and they exist only for
   alerts.

## How to fix

- Wire `exportTranscript` into `persistScoredRun`/`finishManagedRun` (and the human session
  finalizer) so `<runDir>/transcript.json` exists before `report`/`timeline` read it, or
  remove the reads and publish the store path (`PBT-05`).
- Persist a compact per-turn prompt evidence record (window fields, prompt hash, trimmed
  section counts, dropped ids, unobservable records) in the archive, not only in a
  pruned SQLite table (`PBT-04`, `PBT-06`).
- Add `unobservableCriticalAlerts` and `contextFloorChars` to `TranscriptEntry`/the
  manifest (`PBT-04`, `PBT-15`).
- Apply the decision-critical preview before the 2,000-character cut for every oversized
  result and persist a digest or the bounded preview with the phase commit (`PBT-07`,
  `PBT-08`).
- Emit per-turn `promptContentHash` (`PromptBuildOptions.promptContentHash`, prompt.ts:123-124)
  so an archived prompt can at least be verified against a replay (`PBT-16`).

## Evidence

Source-verified: session.ts:89-150, 480-557, 1294-1296; prompt.ts:76-92, 123-124,
545-561, 937-939; conversation.ts:122-145, 238-304; dispatcher-transcript.ts:185-281;
limits.ts:23-26; run-store.ts:114, 672-733; session-commit.ts:77-110; attempt.ts:598-683;
report.ts:25; timeline.ts:43-70; narrative.ts:121; season/cli.ts:104, 769;
prompt-budget.ts:7-10, 41-124, 158-187.
Live caller chain: `season/orchestration.ts#orchestrateSeason` →
`season/attempt.ts#executeAttempt` → `providers/session.ts#runProviderDay`; persistence via
`runner/session-commit.ts#commitSessionPhase` and `persistence/run-store.ts#recordProviderTurn`.
No runtime probe was run; per the runner brief this audit is static.
