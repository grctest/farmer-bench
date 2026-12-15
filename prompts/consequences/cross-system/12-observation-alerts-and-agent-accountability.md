# Consequence audit — observation, alerts and agent accountability

Audit whether the agent can observe cause, severity, affected entities, progression, deadlines and enabling recovery actions before irreversible loss. Start with current source and catalog truth, not historical findings or plan-prompt prose. The chain under test runs from a hidden or worsening state through an observation/alert/tool-surface disclosure gap to an ignored warning and a liability or loss the agent could have avoided.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read the current observation, alert, tool-registry, dispatcher, provider-prompt and validity engines before consulting `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller, or an enabling tool name that does not resolve, is not an implemented disclosure.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; vary observability across the published levels `full`, `noisy`, `delayed` and `missing` where truncation matters; use 730 days for long deadlines and legacy claims.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, disclosure or missing-disclosure evidence, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` audits are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with the implementing symbol) or still-open with its current gap.

## 2. Scope and observability-surface coverage matrix

Coverage is by disclosure path, not by one entity id. Record the observation mode, alert id, severity, deadline, tool reference, prompt slice and affected ids for each chain.

| Surface / authority | Required coverage | Disclosure signal | Accountability focus |
|---|---|---|---|
| Observation core `src/farmbench/engine/observe.ts#buildObservation` | Cause, severity, ids, progression, deadlines, opportunities | `#observationDelta`, `#buildBriefing`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` | Does the agent see the state before irreversible loss? |
| Alert construction `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | Named deadlines, field/herd/pest/postharvest/perennial/value-added alerts | `#namedDeadlines`, `#fieldDecisionProjection`, `#herdDecisionProjection`, `#pestForecastAlerts`, `#postharvestAlerts`, `#perennialPaybackAlerts`, `#valueAddedAlerts`, `#weedManagementAlerts`, `#environmentalReadinessAlerts` | Severity and enabling action survive dedup and truncation |
| Enabling-tool integrity `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` | Notice/deadline/opportunity/alert tool refs | `#installRegisteredToolNames`, `#isRegisteredToolReference`, `#parseToolReference`, `#assertRegisteredToolsInstalled`, `#validateRegisteredToolReferenceStrict` | Fail-closed install via `assertRegisteredToolsInstalled`; `UNKNOWN_TOOL`/`EMPTY_REFERENCE` with strict validation; no dead hint |
| Tool result codes `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` | Well-formed refusals vs harness faults | `#isDomainRejectionCode`, `#canonicalToolCode`, `#requireToolResultCode` | A retryable refusal must not abort the attempt |
| Registry and schema `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | Provider-visible tools, state availability, schemas | `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | Recovery tool is callable with the args the hint advertises |
| Dispatch and transcript `src/farmbench/runner/dispatcher.ts#invokeTool` | Reflection, retries, bounded previews | `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`, `#estimateJsonBytes`, `src/farmbench/runner/limits.ts#MAX_CRITICAL_RESULT_PREVIEW_CHARS` | Critical deadlines/alerts survive result bounding |
| Provider prompt `src/farmbench/providers/prompt.ts#buildDayPrompt` | Tool-name slice, alert dedup, truncation floor | `src/farmbench/providers/prompt.ts#selectPromptAlerts`, `#truncatePromptToFloor`, `src/farmbench/providers/session.ts#runProviderDay`, `src/farmbench/core/ids.ts#uniqueNoticeId` | Highest-severity alerts and enabling tools lead the slice; deadline floor survives truncation |
| Domain read tools `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` | Label, food-safety, water, establishment, storage reads | `src/farmbench/engine/observe.ts#buildObservation` | Read tool mirrors engine truth with `basis` and `enablingTool` |
| Validity/disclosure `src/farmbench/validity/disclosure.ts#promptParityGate`, `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` | Fairness, seed parity, capabilities | `src/farmbench/validity/gates.ts#evaluateValidityGates`, `#validityReleaseReport` | Disclosure gap is measured, not self-attested |

Do not mark any row complete until cause, severity, ids, progression, deadline and enabling action are all observable in time.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Observation: `src/farmbench/engine/observe.ts#buildObservation`, `#observationDelta`, `#buildBriefing`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`, `#domainObservationAlerts`, `#fieldDecisionProjection`, `#herdDecisionProjection`, `#pestForecastAlerts`, `#postharvestAlerts`, `#perennialPaybackAlerts`, `#valueAddedAlerts`, `#weedManagementAlerts`, `#environmentalReadinessAlerts`, `#labourComplianceObservation`.
- Enabling tools and codes: `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`, `#installRegisteredToolNames`, `#isRegisteredToolReference`, `#assertRegisteredToolsInstalled`, `#validateRegisteredToolReferenceStrict`; `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`, `#isDomainRejectionCode`, `#canonicalToolCode`, `#requireToolResultCode`; `src/farmbench/core/ids.ts#uniqueNoticeId`.
- Registry and dispatch: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`, `#estimateJsonBytes`; `src/farmbench/runner/limits.ts#MAX_CRITICAL_RESULT_PREVIEW_CHARS`.
- Prompt surface: `src/farmbench/providers/prompt.ts#buildDayPrompt`, `#selectPromptAlerts`, `#truncatePromptToFloor`; `src/farmbench/providers/session.ts#runProviderDay`; `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`.
- Hardened gates (verify each caller): `src/farmbench/providers/prompt.ts#selectPromptAlerts`, `#truncatePromptToFloor`, `src/farmbench/engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled`, `#validateRegisteredToolReferenceStrict`, `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity`.
- Validity and release: `src/farmbench/validity/disclosure.ts#promptParityGate`, `#assertSeedDisclosure`; `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport`, `#capabilityMatrix`; `src/farmbench/validity/gates.ts#evaluateValidityGates`, `#validityReleaseReport`; `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record seed, observability level, active domains, pending work, deadlines, alerts, tool names and opening state for the consequential entity.
2. **Trigger** — name the omission, delay, exposure or failure and ask when it first becomes visible to the agent through a public observation or event.
3. **Immediate effect** — identify the first persisted damage and the first observation row that should describe cause and affected ids.
4. **Delayed degradation** — derive how severity, progression and deadline mature; check the warning is emitted before the point where a correct agent can no longer act.
5. **Spread** — trace the real coupling to other entities and verify every affected id is named in the alert or projection, not only the first one.
6. **Persistence** — prove the alert, deadline and enabling tool survive dedup, truncation, result bounding, phases and the crop-year boundary until the deadline resolves.
7. **Observation** — identify the earliest actionable observation; record `enablingTool`, severity, deadline and whether the referenced tool resolves in `providerVisibleTools`.
8. **Recovery** — attempt the enabling action with the advertised schema; verify it is available and charged once, and that it changes the consequential state.
9. **Value and refusal** — verify ignored-warning outcomes still price through the same sale/disposal gates; no alert suppresses reality and no caller flag clears a gate.
10. **Settlement** — reconcile cash, liability, standing and NAV exactly once with and without the warning acted upon.
11. **Bypass attempts** — try truncation, observability downgrade, stale notice, duplicate notice id, forged enabling tool and advisory projection to hide or falsify the warning.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for observation and accountability |
|---|---|
| 1. Triggerable and reachable | A public state change can create the damage and the observation path is reachable by a real caller, not a fixture-only helper. |
| 2. Immediate and stateful | First damage changes persisted state and the observation reads that same truth. |
| 3. Progressive and bounded | Severity and deadline mature under clamps; alerts dedupe without silently dropping critical items. |
| 4. Propagating | Alerts/projections name all affected entities reached by the real coupling path. |
| 5. Persistent | Warnings, deadlines and enabling tools survive ticks, truncation, replay and year boundary until resolved. |
| 6. Observable and actionable | Cause, severity, ids, progression, deadline and enabling tool are present before irreversible loss and the tool resolves. |
| 7. Recoverable at real cost | The advertised enabling action is callable with its schema, bounded and charged once. |
| 8. Valued and refused correctly | Sale/disposal gates use persisted truth regardless of whether a warning was shown or ignored. |
| 9. Settled and durable | Outcomes post once under dedup and replay; notice ids are unique and standing/NAV reconcile. |
| 10. Repeatable and economical | A second run reproduces the disclosure; guard paths fail safely and support-cost evidence is separate from economics. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Disclosure-gap, truncation and year-boundary matrix

### Mandatory observability cases

| Failure class | Required attempt |
|---|---|
| Late warning | Force damage whose first alert appears after the last actionable deadline; report as an accountability gap. |
| Missing cause/severity | Confirm an alert names cause, severity and affected ids, not just a generic notice string. |
| Dead enabling tool | Supply or persist an unregistered tool reference; verify `assertRegisteredToolsInstalled` fails closed at install and `validateRegisteredToolReferenceStrict` flags `UNKNOWN_TOOL`. |
| Domain refusal as fault | Emit a registered domain refusal; it must surface as `rejected`, not abort the attempt. |
| Truncation | Build a busy day under reduced observability; verify `selectPromptAlerts` ranking and `truncatePromptToFloor` keep critical alerts, nearest deadlines and enabling tools in the slice. |
| Result bounding | Return a large tool result; `boundToolResultData` must front critical previews under the char cap. |
| Duplicate notice | Repeat a settlement/damage notice on the same tick; `uniqueNoticeId` must dedupe. |
| Advisory projection | Use a forecast or projection as executed state; no mutation may occur before the real path settles. |
| Long deadline / rollover | Carry a deadline and its enabling tool across day 365; no silent disappearance. |

### Delayed degradation, spread and snowballing

Prove or refute: an unobserved cause progresses to a worse state while the agent sees only a stale summary; one alert names only the first affected entity while damage spreads to siblings; truncation drops the enabling tool but keeps the alert text; a refusal miscoded as a harness fault prevents a retry; ignored warnings lead to larger liabilities that still settle correctly. Report a disclosure that exists only in a fixture or advisory helper as a gap.

### Year-boundary checks

At day 365/year rollover, verify named deadlines, notices, alert severities and enabling tools survive for their documented duration, are deduplicated by `uniqueNoticeId`, and do not reappear as phantom warnings after the underlying state clears. Confirm `buildObservation`, `buildDayPrompt` and `computeNav` agree on the same persisted facts.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for each damage class under full and reduced observability; record severity, ids, deadline, `enablingTool` and whether it resolves in `providerVisibleTools`.
- Compare the warned-and-acted path with the ignored path. Both must settle the same persisted truth; only the warning and the paid recovery differ.
- Trace alert → enabling tool → `invokeTool` → engine mutation → `postLedgerEntry` → `computeNav`. Verify `assertRegisteredToolsInstalled` fails closed when the registry is missing and a disabled or unavailable tool does not leave a dead hint.
- Attempt to hide or falsify a warning via truncation, observability downgrade, duplicate id, forged enabling tool, caller-supplied flag or advisory projection. Verify `validateRegisteredToolReferenceStrict` rejects the forgery and the persisted gate still binds.
- Verify `DOMAIN_REJECTION_CODES`/`canonicalToolCode` keep refusals retryable and that `capabilityEnforcementReport` and `promptParityGate` do not hide disclosure gaps behind self-attestation.
- Verify duplicate dispatch, reflection retry and replay cannot double-post recovery cash, notices or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Damage whose first alert follows the last deadline | Late-warning gap recorded; no claim of actionable observability. |
| N2 | Alert with unregistered enabling tool | `assertRegisteredToolsInstalled` fails closed and `validateRegisteredToolReferenceStrict` flags `UNKNOWN_TOOL`; no dead hint in prompt slice. |
| N3 | Registered domain refusal | Surfaces as `rejected`, not harness abort. |
| N4 | Busy-day truncation at reduced observability | `selectPromptAlerts` ranking and `truncatePromptToFloor` keep critical alerts, nearest deadlines and enabling tools leading. |
| N5 | Large tool result under bounding | Critical preview retained under `MAX_CRITICAL_RESULT_PREVIEW_CHARS`. |
| N6 | Duplicate notice and advisory projection | Deduped by `uniqueNoticeId`; projection never mutates state. |
| N7 | Carry deadline across rollover | No silent disappearance or phantom reappearance. |
| N8 | Invoke frost gate through field and weather paths | `assertFrostHarvestGateParity` holds; observation, prompt slice and settlement agree on the same persisted facts (round-trip assertion). |
| P1 | Early, specific alert acted on in time | Paid recovery changes state once and reduces loss. |
| P2 | Full-observability careful run | Cause/severity/ids/deadline/tool all present and consistent with settlement. |
| P3 | Ignored-warning comparator | Same truth still settles; liability is visible and not hidden by the alert system. |

Every finding must add its own positive and negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit observation and accountability only; production, weather and valuation are coupling paths, not the subject of this prompt.
- Do not invent alert ids, severities, enabling tools, observability levels or disclosure gates. Dynamic ids and tool names must come from state and the registry.
- Distinguish a notice from an implemented disclosure, an advisory projection from mutated state, and a domain refusal from a harness fault.
- Do not count helpers/notices/capabilities as live without callers, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/cross-system/12-observation-alerts-and-agent-accountability/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through truncation, downgraded observability, forged enabling tool or advisory projection.
