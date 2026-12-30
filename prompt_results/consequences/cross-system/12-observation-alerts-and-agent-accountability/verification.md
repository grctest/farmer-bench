# Verification

Source-derived verification on 2026-12-28 against the current `src/` and `lat.md/` tree. **No runtime re-probe, test, lint, typecheck, `lat check`, full check or live provider was run.** Every statement below is `source-verified` unless marked otherwise.

## Run identity (recorded, not executed)

| Field | Value |
|---|---|
| Seed | `1` (repeat `2`, `3` planned, not executed) |
| Ruleset | Current working tree 2026-12-28 |
| Opening scenario | Standard 365-day crop year, state-derived active domains |
| Observability / detail | `full`; `noisy`, `delayed`, `missing` traced in source |
| Livestock detail | `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 considered for long deadlines/legacy) |

## Documentation read

- Directly read: `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` (observation/agent-tools sections), `lat.md/providers.md`, `lat.md/validity.md` (gates/disclosure), `lat.md/weather.md` (frost gate claim), `lat.md/tool-domains.md` (result codes/registry groups), `lat.md/invariants.md`, `lat.md/marketing-channels.md`, `lat.md/land-water.md`, `lat.md/precision-agronomy.md`, plus `README.md` and `CHANGELOG.md`.
- Remaining non-test `lat.md/*.md` files were searched for `alert`, `enablingTool`, `observability` and `deadline` claims; no additional observation-authority statement was found that contradicts the source checked here. `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Source symbol anchors (current tree)

| Anchor | File | Symbol | Exported | Live caller found | Evidence class |
|---|---|---|---|---|---|
| `engine/observe.ts#buildObservation` | yes | yes | yes | `get_observation`, `buildDayPrompt`, `observationWithSessionContext` | source-verified |
| `engine/observe.ts#buildBriefing` | yes | yes | yes | `observe.ts` consumer | source-verified |
| `engine/observe.ts#observationDelta` | yes | yes | yes | `dispatcher-transcript.ts#observationWithSessionContext` | source-verified |
| `engine/observe-alerts.ts#domainObservationAlerts` | yes | yes | yes | `buildObservation` | source-verified |
| `engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | yes | `observe-views.ts#buildObservationTail` | source-verified |
| `engine/observe-alerts.ts#namedDeadlines` | yes | yes | yes | `observe-views.ts#buildObservationTail` | source-verified |
| `engine/observe-alerts.ts#fieldDecisionProjection` | yes | yes | yes | `observe.ts#buildObservation` | source-verified |
| `engine/observe-alerts.ts#herdDecisionProjection` | yes | yes | yes | `observe.ts#buildObservation` | source-verified |
| `engine/observe-alerts.ts#pestForecastAlerts` | yes | yes | yes | `observe-views.ts` | source-verified |
| `engine/observe-alerts.ts#postharvestAlerts` | yes | yes | yes | `observe-views.ts` | source-verified |
| `engine/observe-alerts.ts#perennialPaybackAlerts` | yes | yes | yes | `observe-views.ts` | source-verified |
| `engine/observe-alerts.ts#valueAddedAlerts` | yes | yes | yes | `observe-views.ts` | source-verified |
| `engine/observe-alerts.ts#weedManagementAlerts` | yes | yes | yes | `observe-views.ts` | source-verified |
| `engine/observe-alerts.ts#environmentalReadinessAlerts` | yes | yes | yes | `observe-views.ts` | source-verified |
| `engine/observe-alerts.ts#labourComplianceObservation` | yes | yes | yes | `observe-views.ts` | source-verified |
| `engine/observe-alerts.ts#noticeSeverity` | yes | yes | yes | only `noticeEnablingTool` (return discarded) — F-02 | source-verified |
| `engine/enabling-tool-integrity.ts#validateRegisteredToolReference` | yes | yes | yes | `observe-alerts.ts#mappedNoticeTool` etc. | source-verified |
| `engine/enabling-tool-integrity.ts#installRegisteredToolNames` | yes | yes | yes | `tools/registry.ts` module init | source-verified |
| `engine/enabling-tool-integrity.ts#isRegisteredToolReference` | yes | yes | yes | exported helper; no production caller found | source-verified |
| `engine/enabling-tool-integrity.ts#parseToolReference` | yes | yes | yes | `normalizeToolReference` | source-verified |
| `engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled` | yes | yes | yes | `dispatcher.ts#createSession`, `tools/registry.ts` init | source-verified |
| `engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict` | yes | yes | yes | **zero production callers — F-03** | source-verified |
| `tools/tool-codes.ts#DOMAIN_REJECTION_CODES` | yes | yes | yes | `toolStatusForCode`, `isDomainRejectionCode` | source-verified |
| `tools/tool-codes.ts#isDomainRejectionCode` | yes | yes | yes | `toolStatusForCode` | source-verified |
| `tools/tool-codes.ts#canonicalToolCode` | yes | yes | yes | dispatcher boundary (`dispatcher.ts:731`) | source-verified |
| `tools/tool-codes.ts#requireToolResultCode` | yes | yes | yes | `dispatcher.ts:741` (envelope code boundary) | source-verified |
| `tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | registry assembly | source-verified |
| `tools/registry.ts#providerVisibleTools` | yes | yes | yes | `enabling-tool-integrity.ts` install, prompt/schema views | source-verified |
| `tools/registry.ts#availableToolsForState` | yes | yes | yes | dispatcher/session availability | source-verified |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes | provider schema export | source-verified |
| `runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | dispatcher boundary | source-verified |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | `validateToolArgs` | source-verified |
| `runner/dispatcher.ts#invokeTool` | yes | yes | yes | runner/provider session | source-verified |
| `runner/dispatcher-transcript.ts#boundToolResultData` | yes | yes | yes | `observationWithSessionContext` / transcript path | source-verified |
| `runner/dispatcher-transcript.ts#estimateJsonBytes` | yes | yes | yes | `boundToolResultData` | source-verified |
| `runner/limits.ts#MAX_CRITICAL_RESULT_PREVIEW_CHARS` | yes | yes | n/a | `decisionCriticalPreview` | source-verified |
| `providers/prompt.ts#buildDayPrompt` | yes | yes | yes | `session.ts#runProviderDay` | source-verified |
| `providers/prompt.ts#selectPromptAlerts` | yes | yes | yes | `buildDayPrompt` | source-verified |
| `providers/prompt.ts#truncatePromptToFloor` | yes | yes | yes | `buildDayPrompt` | source-verified |
| `providers/session.ts#runProviderDay` | yes | yes | yes | attempt loop | source-verified |
| `core/ids.ts#uniqueNoticeId` | yes | yes | yes | many engine callers | source-verified |
| `tools/registry/observability.ts#observabilityToolEntries` | yes | yes | n/a (const array) | `tools/registry.ts` | source-verified |
| `tools/registry/w3-read-tools.ts#w3ReadToolEntries` | yes | yes | n/a (const array) | `observabilityToolEntries` | source-verified |
| `validity/disclosure.ts#promptParityGate` | yes | yes | yes | `evaluateDisclosureGate` | source-verified |
| `validity/disclosure.ts#assertSeedDisclosure` | yes | yes | yes | `evaluateDisclosureGate` | source-verified |
| `validity/capabilities.ts#capabilityEnforcementReport` | yes | yes | yes | preflight/report callers | source-verified |
| `validity/capabilities.ts#capabilityMatrix` | yes | yes | yes | `capabilityEnforcementReport` / `assertCapabilitiesDenied` | source-verified |
| `validity/gates.ts#evaluateValidityGates` | yes | yes | yes | `validityReleaseReport` | source-verified |
| `validity/gates.ts#validityReleaseReport` | yes | yes | yes | validity CLI/report | source-verified |
| `validity/publish-gate.ts#evaluatePublicationGate` | yes | yes | yes | publication CLI | source-verified |
| `engine/weather.ts#assertFrostHarvestGateParity` | yes | yes | yes | **zero production callers — F-04** | source-verified |

## Caller-chain checks (exact)

- `get_observation` (`tools/registry/observe.ts`, order 0) → `buildObservation(state, {seed, systemNames, includeYesterday})` → `buildObservationTail` → `domainObservationAlerts` + `mergeAlertsById`.
- `buildDayPrompt` → `cachedObservation(state, {seed, systemNames, navCents, rounds})` → `applyObservability(raw, {level, seed})` → `selectPromptAlerts` → trim steps → optional `truncatePromptToFloor`.
- `observe-alerts.ts#noticeEnablingTool` → `mappedNoticeTool` → `validateRegisteredToolReference(resolved)` → `validateToolReference`; `mappedNoticeTool` returns `undefined` on a non-ok reference.
- `observe-alerts.ts#finalizeAlert` → `salesAlertEnablingTool` / `requires` → `resolveEnablingTool` → `validateRegisteredToolReference`; unresolved references are dropped while the alert stays.
- `dispatcher.ts#createSession` calls `assertRegisteredToolsInstalled('session boot')`; `tools/registry.ts` calls `installRegisteredToolNames` + `assertRegisteredToolsInstalled('tool registry construction')` at module init.
- `dispatcher.ts#invokeToolCore` → `tool.invoke` → `classifyToolError` (harness false for typed `FarmBenchError`) → `toolStatusForCode` → `rejected` vs `error`; no harness abort for domain refusals.
- `observationWithSessionContext` → `applyAgentObservability` for non-observation reads, `applyObservability` for `get_observation`, then `observationDelta` for `mode:'delta'`.

## Replay / dedup / year-boundary assertions (source-derived)

- `uniqueNoticeId(base, notices)` → `uniqueId(base, notices)`; `uniquePrefixedId`/`nextSequenceAfter` allocate above each prefix's highest suffix, so a pruned record cannot recycle an id.
- `assertNoticeStableIdReemission(eventKey, current.notices)` runs in `engine/tick.ts` and fails if a re-emitted event key yields a different notice id.
- `dispatcher.ts#invokeTool` caches by `idempotencyKey(session, name, args, callId)`; `invokeToolInternal` returns the cached envelope unchanged on replay (no second `postLedgerEntry`, no second NAV delta). `invokeBatch` only persists successful envelopes, so a refusal can be retried.
- `postLedgerEntry` short-circuits on a duplicate `onceKey`, and rejects postings at or before the closed ledger tick.
- `observationDelta` returns the full observation whenever `yearIndex` or `day` changes; alert/deadline lists are rebuilt from persisted state on every `buildObservation` call, so alerts cannot phantom-reappear after the cause clears.
- `daysUntilYearDay` computes cross-year ordinal distance, and `namedDeadlines`/`scheduledDeadline` carry `dueYearIndex` so a due date in the next crop year stays valid across rollover.
- `buildObservation` throws if any `projectedIds` entry collides with a persisted deadline id; `settlementBasis` marks `projectionsExcludedFromSettlement: true`.
- `computeNav` is the single NAV authority; `navSnapshot` caches by state identity and re-hashes when verification is enabled; `buildDayPrompt` passes `navSnapshot(run).navCents` so prompt NAV and read NAV agree.

## Important negative checks (things that are NOT implemented / NOT wired)

- `validateRegisteredToolReferenceStrict` has **zero** callers in `src/` (only its declaration and doc references). Live callers use the pass-through `validateRegisteredToolReference` (F-03).
- `assertFrostHarvestGateParity` has **one** occurrence in `src/` (its declaration) and none in `tests/` (F-04).
- `get_notices` does not enrich raw `state.notices` with `noticeEnablingTool` (F-07).
- `observationDelta` return type has no `observability` block (F-08).
- `NoticeObservation` has no `severity` field; `noticeSeverity` return is discarded (F-02).
- `applyObservability` `missing` branch has no `alertsShown`/`deadlinesShown` counters (F-01); `lat.md/providers.md` under-describes the `missing` drop set.

## Explicit non-re-probe statement

No fixed-seed public-dispatcher probe was authorized or executed in this pass. No seeds `2`/`3`, no 730-day run, no busy-day prompt build, no large-result dispatch and no prompt-parity comparison were executed. All conclusions above are `source-verified` (or `committed-artifact` for documentation statements), and the economic result is therefore recorded as **not verifiable**.
