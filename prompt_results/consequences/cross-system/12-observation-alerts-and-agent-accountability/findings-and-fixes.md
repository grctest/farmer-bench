# Findings and fixes — observation, alerts, and agent accountability

## Critical

None. No state corruption, harness crash, money mint, or core-loop blocker was established from current source.

## High

None. All required disclosure, refusal-coding, dedup, and settlement seams have live callers.

## Medium

### F12-01 — Enabling-tool validation depends on install ordering, not enforcement

Finding: validateRegisteredToolReference flags unregistered names as UNKNOWN_TOOL, and installRegisteredToolNames publishes the known set (src/farmbench/engine/enabling-tool-integrity.ts). Callers in observe.ts, observe-views.ts, observe-alerts.ts, zone-observability.ts, and profit-opportunities.ts validate at read time. If any path validates before installation, live hints would falsely flag UNKNOWN_TOOL (or EMPTY_REFERENCE), turning a correct hint into a dead one. Ordering is conventional, not type-enforced.

Fix: assert installation at session boot (fail closed if uninstalled) or thread the installed set through the observation context so validation cannot run against an empty registry. Add a regression emitting an alert before and after install, asserting resolution only after install.

- Positive regression: installed hints resolve in providerVisibleTools and invoke with the advertised schema.
- Negative regression: pre-install validation flags UNKNOWN_TOOL and the boot assertion refuses to serve observations until installed.

### F12-02 — Beyond-floor truncation drops warnings with counts only

Finding: buildDayPrompt (src/farmbench/providers/prompt.ts) keeps the highest-severity alerts, deduplicates by id, fronts enabling tools in the 200-name slice, and truncates to a floor of 8 critical alerts and 8 nearest deadlines with newest-25 notices (committed-artifact in lat.md/remediation-state.md Agent observability). On a sufficiently busy day under reduced observability, material lower-severity warnings fall outside the floor and only dropped counts report them, so an agent can miss a warning it could have acted on.

Fix: extend the overflow marker with the dropped warnings' affected ids and nearest deadlines (or raise the floor for deadline-bearing alerts), and add a busy-day regression asserting every deadline-bearing alert survives the slice.

- Positive regression: busy-day slice retains all deadline-bearing alerts with enabling tools leading.
- Negative regression: reduced-observability run still surfaces the nearest deadline before it passes.

## Low

### F12-03 — Stray wtmp duplicate of the integrity module risks anchor drift

Finding: src/farmbench/engine/enabling-tool-integrity.ts.wtmp sits beside src/farmbench/engine/enabling-tool-integrity.ts. Any future edit applied to the .wtmp copy instead of the live module would silently diverge from the validated path, and anchor references could point at the wrong file.

Fix: remove the .wtmp copy or move it out of the engine tree, and add a repo-hygiene check rejecting .wtmp files under src/.

- Positive regression: integrity imports resolve to exactly one module file.
- Negative regression: a stray duplicate under src/ fails the hygiene check.

## Verified as current (not findings)

- Observation core: observe.ts buildObservation, observationDelta, buildBriefing.
- Alert aggregate and projections: observe-alerts.ts domainObservationAlerts, fieldDecisionProjection, herdDecisionProjection, pestForecastAlerts, postharvestAlerts, perennialPaybackAlerts, valueAddedAlerts, weedManagementAlerts, environmentalReadinessAlerts, labourComplianceObservation, noticeEnablingTool, namedDeadlines.
- Enabling-tool integrity: enabling-tool-integrity.ts parseToolReference, installRegisteredToolNames, validateRegisteredToolReference, isRegisteredToolReference (callers verified in observe, observe-views, observe-alerts, zone-observability, profit-opportunities, and registry tools).
- Tool result codes: tool-codes.ts DOMAIN_REJECTION_CODES, isDomainRejectionCode, canonicalToolCode, requireToolResultCode.
- Registry and dispatch: registry.ts TOOL_REGISTRY, providerVisibleTools, availableToolsForState, exportToolSchemas; tool-validation.ts validateToolArgs; registry-types.ts normalizeToolArgKeys; dispatcher.ts invokeTool.
- Bounding and prompt surface: dispatcher-transcript.ts boundToolResultData, estimateJsonBytes, decisionCriticalPreview; limits.ts MAX_CRITICAL_RESULT_PREVIEW_CHARS; prompt.ts buildDayPrompt; session.ts runProviderDay.
- Read tools: observability.ts observabilityToolEntries; w3-read-tools.ts w3ReadToolEntries.
- Validity and release: disclosure.ts promptParityGate, assertSeedDisclosure; capabilities.ts capabilityEnforcementReport, capabilityMatrix; gates.ts evaluateValidityGates, validityReleaseReport; publish-gate.ts evaluatePublicationGate.
- Settlement identity: ids.ts uniqueNoticeId; facade.ts stateHash; snapshot-storage.ts writeSnapshotImpl; scoring.ts computeNav.
