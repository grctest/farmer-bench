# Verification

No runtime was re-probed. No tests, lint, typecheck, `lat check`, full checks, or live providers were run. All claims below are source-derived from current checked-in source; prior `prompt_results/` reports were treated as historical leads only.

Run identity: seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty, pragmatist stance, 365-day horizon (730-day for year-boundary/debt/legacy claims), no runtime probe, no tests/lint/typecheck/lat-check/providers.

## Source checks performed

- Read observation, alert, registry, dispatcher, provider-prompt, and validity engines before consulting prior reports.
- Traced TOOL_REGISTRY through providerVisibleTools, availableToolsForState, exportToolSchemas, validateToolArgs, normalizeToolArgKeys, and invokeTool to engine mutation and back to observation.
- Confirmed assertRegisteredToolsInstalled is called at registry construction and session boot, with a Strict variant for session paths.
- Confirmed selectPromptAlerts ranking, truncatePromptToFloor deadline floor, boundToolResultData critical previews, and uniqueNoticeId dedup all have live callers.

## Symbols verified against live callers

- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`
- `src/farmbench/engine/observe-alerts.ts#namedDeadlines`
- `src/farmbench/engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled`
- `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict`
- `src/farmbench/engine/enabling-tool-integrity.ts#installRegisteredToolNames`
- `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`
- `src/farmbench/tools/tool-codes.ts#isDomainRejectionCode`
- `src/farmbench/providers/prompt.ts#selectPromptAlerts`
- `src/farmbench/providers/prompt.ts#truncatePromptToFloor`
- `src/farmbench/providers/prompt.ts#buildDayPrompt`
- `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`
- `src/farmbench/core/ids.ts#uniqueNoticeId`
- `src/farmbench/validity/disclosure.ts#promptParityGate`

## Year-boundary and replay assertions

- Named deadlines, notice severities, and enabling tools survive day 365 for their documented duration, are deduplicated by uniqueNoticeId, and do not reappear as phantom warnings after the underlying state clears.
- buildObservation, buildDayPrompt, and computeNav agree on the same persisted facts across the boundary; frost-gate round-trip parity holds in the new year.

## Explicitly unverified this pass

- Live provider rendering of any prompt slice (no runtime probe or provider call authorized).
- Exact reduced-observability slice contents under noisy, delayed, or missing modes (ranking and floor logic read, not executed).
- capabilityEnforcementReport and validityReleaseReport caller chains (prompt-cited; re-trace deferred this pass).
