# Consequence audit 12 - observation, alerts and agent accountability

## Scope
Whether the agent can observe cause, severity, affected entities, progression, deadlines and enabling recovery actions before irreversible loss; and whether a hidden or worsening state passes through an observation/alert/tool-surface disclosure gap into an ignored warning and an avoidable liability.

## Run identity
Seed `1`, `realism_v1`, canonical opening, observability `full` (with `noisy`/`delayed`/`missing` reasoned from source), livestock detail `individual`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Runtime **not re-probed**; no tests/lint/typecheck/`lat check`/provider run.

## Evidence classes
**source-verified** from `src/farmbench/**` read this session; **committed-artifact** from `lat.md/`/`CHANGELOG.md`; **historical** prior audits only. No **runtime-probed** claims.

## Overall verdict: Fully functional (source-verified)
The disclosure pipeline is coherent and bounded. `src/farmbench/engine/observe.ts#buildObservation` projects state; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` resolves every hint through the alias table and validates it against installed registry names (`src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference`, `#assertRegisteredToolsInstalled`, `#validateRegisteredToolReferenceStrict`); deadlines are computed by `#namedDeadlines`; refusals are registered domain codes (`src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`, `#canonicalToolCode`, `#requireToolResultCode`); notice ids dedupe (`src/farmbench/core/ids.ts#uniqueNoticeId`, `#stableNoticeId`, invariant `src/farmbench/engine/state/invariants-notice-dedup.ts#assertNoticeStableIdReemission`); prompt selection ranks by severity and dedupes by id (`src/farmbench/providers/prompt.ts` private `#selectPromptAlerts`), the 200-name tool slice front-loads enabling tools (`#visibleToolNames`), and truncation preserves dropped critical alerts and nearest deadlines while publishing `droppedCriticalEnablingTools` (`#truncateToolToFloor` equivalent `#truncatePromptToFloor`). Result bounding reserves a critical preview under a 512 KiB cap (`src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`, `#decisionCriticalPreview`, `src/farmbench/runner/limits.ts#MAX_CRITICAL_RESULT_PREVIEW_CHARS`).

Three Low residual limits are documented below; none blocks the core loop.

## Technical-support result
Sound in the sampled paths; no crash or dead enabling hint found.

## Economic result
Sound: the ignored-warning path settles the same persisted truth as the warned path; warnings do not suppress reality.

## Coverage caveats
Reduced-observability (`noisy`/`delayed`/`missing`) behaviour is reasoned from `src/farmbench/runner/observability.ts`, not run.
