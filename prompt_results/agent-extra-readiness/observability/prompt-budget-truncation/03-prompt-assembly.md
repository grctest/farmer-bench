# Stage 3 - Prompt assembly

## What this stage must prove

Before any trimming, `src/farmbench/providers/prompt.ts#buildDayPrompt` renders the alert
wall, the deadline wall and the `Available tools:` line, against the same observation the
agent's `get_observation` read sees. The contract is
`lat.md/providers.md#Prompt module` and `lat.md/tools.md#Observations`.

## What works

- The first render happens before the trim loop (`let rendered = render(observationForPrompt)`,
  prompt.ts:690), and the rendered body is the full observation JSON (prompt.ts:625-671).
  The observation carries `alerts` and `deadlines` from `src/farmbench/engine/observe.ts#buildObservation`
  (observe.ts:4678-4688), and notices from `src/farmbench/engine/observe-views.ts#buildObservationContext/...Tail`.
- Alerts are deduplicated and severity-ranked before rendering:
  `src/farmbench/providers/prompt.ts#selectPromptAlerts` (prompt.ts:282-290) sorts with
  `src/farmbench/engine/observe-alerts.ts#alertPriority` (observe-alerts.ts:4682-4684) then
  id, and `uniqueBy` keeps the highest-severity row. `critical` = 0, `high` = 1,
  `medium` = 2, `low` = 3, unknown = 4.
- The tool line is built from the same observation:
  `#visibleToolNames(session, observationForPrompt, ...)` (prompt.ts:644-648) walks
  severity-ranked alerts, deadlines, notices and due herd care before expansion and
  information tools (prompt.ts:321-371).
- Memory, today's transcript, the previous batch summary and the stance line are rendered
  into the same prompt (prompt.ts:663-670), and perturbation is applied only at the end
  (`applyPromptPerturbation`, prompt.ts:673-677).
- The observation is cached by state identity plus a key covering seed, systems, NAV,
  rounds and transcript identity (`src/farmbench/engine/observe.ts#cachedObservation` /
  `#observationCacheKey`, observe.ts:787-841), so assembly does not re-derive the world per
  round.

## What is broken or missing for an AI agent

1. **The notice wall is not rendered newest-first and is cut by id** (`PBT-01`). In the
   first trim step, `value.notices.slice(-25)` (prompt.ts:702-708) keeps the lexicographically
   last 25 ids, because `src/farmbench/engine/observe-views.ts` sorts notices with
   `byId`/`compareCodeUnits` at observe-views.ts:5233
   (`src/farmbench/engine/observe-alerts.ts#byId`, observe-alerts.ts:4722-4727). Notice ids
   are event-key strings (`src/farmbench/core/ids.ts#stableNoticeId`), not timestamps, so
   "last by id" is neither "newest" nor "most actionable". The engine's 100-notice cap is
   actionable-first (`MAX_OBSERVED_NOTICES`, observe-views.ts:30, 5200-5234), but the
   prompt's 25-notice cap is not.
2. **The trimmed view keeps the untrimmed `noticeCount`** (`PBT-13`). The notice trim
   builds `{ ...value, notices: ... }` without recomputing `noticeCount` or
   `noticesDropped`, so the prompt JSON can say `noticeCount: 100` beside 25 notices. The
   same inconsistency exists at `delayed` fidelity, which filters notices without
   republishing counts (`src/farmbench/runner/observability.ts#applyObservability`,
   observability.ts:213-240), while the `missing` branch does republish them
   (observability.ts:242-274).
3. **The fixed prompt overhead is a large share of the 12k window** (`PBT-09`). The
   200-name tool line alone measures 3,878 characters from the committed manifest, before
   the 10 protocol lines (`PROMPT_TEMPLATE_LINES`, prompt.ts:143-156), stance, memory and
   transcript lines. The observation is appended last, so it absorbs the remaining budget
   and is the section the floor cut chops.
4. **Several assembly switches have no provider-session caller** (`PBT-16`):
   `preserveDecisionSections`, `promptContentHash`, `signatureSelection` and
   `includeStructuredMemory` are declared on `PromptBuildOptions` (prompt.ts:100-127) but
   `runProviderDay` passes none of them (session.ts:783-805); only the human play parity
   path passes `includeStructuredMemory`/`maxToolNames` (play.ts:306-319).

## How to fix

- Rank the prompt notice slice the way the engine ranks its 100: enabling-tool notices
  first, then deadline/severity, then newest; keep the engine's stable order as the
  tie-break, and record the dropped ids on `PromptWindow` (`PBT-01`).
- Recompute `noticeCount`/`noticeCountDelta`/`noticesDropped` in both trimmed views
  (`PBT-13`).
- Move the `Available tools:` line behind the observation, or keep a compact
  high-priority tool line and put the full list at the end, so the observation's decision
  records are not the first thing the floor cuts (`PBT-09`, `PBT-02`).
- Wire or delete the unused options (`PBT-16`).

## Evidence

Source-verified: prompt.ts:143-156, 282-290, 321-371, 625-690, 702-708;
observe-views.ts:30, 5184-5234; observe-alerts.ts:4722-4727; observe.ts:787-841, 4683-4695;
observability.ts:213-274; session.ts:783-805. Live caller chain:
`src/farmbench/season/attempt.ts#executeAttempt` → `src/farmbench/providers/session.ts#runProviderDay`
→ `src/farmbench/providers/prompt.ts#buildDayPrompt`. No runtime probe was run.
