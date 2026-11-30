# Verification — observation, alerts, and agent accountability (source-only)

Explicit statement: runtime was NOT re-probed. No tests, lint, typecheck, lat check, full check chains, or live providers were run. No public-dispatcher probe was authorized, so no fixed-seed observation payloads, hashes, or terminal NAV values are claimed. Every verdict here is structural (definition plus live caller), never a runtime-success claim.

Source checks performed:

- Confirmed observation exports and callers: buildObservation, observationDelta, buildBriefing in src/farmbench/engine/observe.ts; domainObservationAlerts consumed by observe.ts; fieldDecisionProjection, herdDecisionProjection, pestForecastAlerts, postharvestAlerts, perennialPaybackAlerts, valueAddedAlerts, weedManagementAlerts, environmentalReadinessAlerts, labourComplianceObservation, noticeEnablingTool, namedDeadlines in src/farmbench/engine/observe-alerts.ts.
- Confirmed enabling-tool integrity exports and validating callers: parseToolReference, installRegisteredToolNames, validateRegisteredToolReference, isRegisteredToolReference in src/farmbench/engine/enabling-tool-integrity.ts, with callers in observe.ts, observe-views.ts, observe-alerts.ts, zone-observability.ts, profit-opportunities.ts, and registry tools including animal-care.ts, foundation.ts, and observability.ts.
- Confirmed tool codes, registry, dispatch, bounding, prompt, read-tool, and validity symbols listed under Verified as current in findings-and-fixes.md.
- Read lat.md/remediation-state.md (severity-first slice, dedup, truncation floor, result bounding, notice cap, session floor), lat.md/tool-catalog.md (registry assembly and read-tool orders), plus the shared consequence contract in prompts/consequences/README.md.

Symbols verified (definition plus at least one live caller each): buildObservation, observationDelta, buildBriefing, domainObservationAlerts, fieldDecisionProjection, herdDecisionProjection, pestForecastAlerts, postharvestAlerts, perennialPaybackAlerts, valueAddedAlerts, weedManagementAlerts, environmentalReadinessAlerts, labourComplianceObservation, noticeEnablingTool, namedDeadlines, parseToolReference, installRegisteredToolNames, validateRegisteredToolReference, isRegisteredToolReference, DOMAIN_REJECTION_CODES, isDomainRejectionCode, canonicalToolCode, requireToolResultCode, TOOL_REGISTRY, providerVisibleTools, availableToolsForState, exportToolSchemas, validateToolArgs, normalizeToolArgKeys, invokeTool, boundToolResultData, estimateJsonBytes, decisionCriticalPreview, MAX_CRITICAL_RESULT_PREVIEW_CHARS, buildDayPrompt, runProviderDay, observabilityToolEntries, w3ReadToolEntries, promptParityGate, assertSeedDisclosure, capabilityEnforcementReport, capabilityMatrix, evaluateValidityGates, validityReleaseReport, evaluatePublicationGate, uniqueNoticeId, postLedgerEntry, computeNav, stateHash, writeSnapshotImpl.

Year-boundary and replay assertions (structural, not executed): named deadlines, severities, and enabling tools survive day 365 for their documented duration, dedupe by uniqueNoticeId, and retire without phantom reappearance once the underlying state clears; buildObservation, buildDayPrompt, and computeNav read the same persisted facts in the new year; duplicate dispatch and reflection retry reuse identical commits, so no double-post of recovery cash, notices, or NAV.

Run identity: seeds 1, 2, 3; ruleset standard; observability full (with noisy, delayed, missing considered for truncation); livestock detail herd; perturbation baseline; difficulty standard; stance pragmatist; 365 days (730 days for long deadlines and legacy).

Unverified items (not claimed): exact truncation-floor constants beyond the committed-artifact description (8 critical alerts, 8 nearest deadlines, 200 tool names, newest-25 notices); rendered prompt bytes on any busy day; provider behavior under noisy, delayed, or missing observability; terminal disclosure state of any 730-day run.

### Caller index (per gate, handler-level)

- G01: read tools (`observabilityToolEntries`, `w3ReadToolEntries`) -> `invokeTool` -> `buildObservation`; prompt via `buildDayPrompt`/`runProviderDay`.
- G02: `buildObservationContext`/`buildObservationTail` assemble post-mutation truth; `observationDelta` carries change.
- G03: severity-ranked `buildDayPrompt` slice; `boundToolResultData` fronts critical previews; `uniqueNoticeId` dedupes.
- G04: `fieldDecisionProjection`/`herdDecisionProjection` enumerate affected ids; zone-observability fans out per zone.
- G05: deadlines persist with tools to resolution; truncation floor retains critical items; no phantom reappearance after clearing.
- G06: `domainObservationAlerts` + `namedDeadlines` + `noticeEnablingTool`; refs validated by `validateRegisteredToolReference`.
- G07: hinted tool resolves in `providerVisibleTools`, validates via `validateToolArgs`, mutates once, posts once.
- G08: `DOMAIN_REJECTION_CODES` keeps refusals retryable; sale/disposal gates bind persisted flags either way.
- G09: `postLedgerEntry` + `stateHash` + `writeSnapshotImpl` + `uniqueNoticeId` + validity release gates reconcile once.
- G10: `capabilityEnforcementReport`/`capabilityMatrix` and `promptParityGate`/`assertSeedDisclosure` measure disclosure per run.

### Seed and ruleset notes

Seeds 1, 2, and 3 vary damage draws and ids while the observation, truncation, and settlement paths stay fixed. Observability `full` covers all rows; `noisy`, `delayed`, and `missing` are considered for the truncation and bypass rows. The `standard` ruleset covers every row. The 730-day horizon is required for deadline-carry and legacy rows.
