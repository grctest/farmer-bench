# Gate 6 - Observable and actionable

**Verdict: PASS WITH CAVEATS**

For the core alert contract, cause, severity, affected ids, progression, deadline and enabling tool are present before irreversible loss, and the enabling tool resolves against the provider-visible registry. Three caveats keep this from a clean pass: the strict validator named by the audit prompt has no caller (OBS-03), a forced-window deadline is dropped when its tool does not resolve (OBS-09), and the severity type omits a value the zone path actually emits (OBS-04).

## Chain under test

Every alert emitted on one observation: `AlertObservation` shape -> `finalizeAlert` registry check -> prompt ranking -> visible tool slice -> dispatcher call of the enabling tool.

## Trace tuple

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | Enabling tools are ordinary registry tools invoked through `src/farmbench/runner/dispatcher.ts#invokeTool`; the alert carries the name, and `parseToolReference` splits `tool action: foo` | source-verified (`enabling-tool-integrity.ts:31-44`) |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#providerVisibleTools` = admitted registry tools plus aliases; installed at module load (`registry.ts:973`); `#availableToolsForState` narrows by phase/state | source-verified |
| Handler | Dispatcher `invokeToolCore` runs the resolved tool or rejects with a structured envelope | source-verified (`dispatcher.ts:1084-1716`) |
| Engine mutation | Tool-dependent; the enabling tool is validated before it is advertised | source-verified |
| Scheduler/Night caller | `assertRegisteredToolsInstalled('session boot')` in `createSession` (`dispatcher.ts:415`) | source-verified |
| Persisted state | `AlertObservation` fields: `id`, `kind`, `message`, `severity`, `status`, `requires`, `enablingTool`, `data`, `deadlineDay`, `lossPerDayCents`, `responseScore`, `expiresAtTick` | source-verified (`observe.ts:2005-2041`) |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` resolves aliases for notices; `#finalizeAlert` keeps `enablingTool` only when `validateRegisteredToolReference(reference).ok`; `#domainAlert` does the same and drops an unresolvable hint | source-verified (`observe-alerts.ts:4562-4738,2863-2877`) |
| Recovery action | `#visibleToolNames` front-loads enabling tools of severity-ranked alerts, deadlines, notices and herd care into the 200-name text slice (`prompt.ts:321-371`) | source-verified |
| Buyer/disposal gate | Gates are independent of the alert; see gate 8 | source-verified |
| Ledger/NAV settlement | No alert path posts to the ledger; recovery is an ordinary tool call | source-verified |
| Exact source symbols | `AlertObservation`, `alertPriority`, `finalizeAlert`, `domainAlert`, `noticeEnablingTool`, `resolveEnablingTool`, `validateRegisteredToolReference`, `validateRegisteredToolReferenceStrict`, `assertRegisteredToolsInstalled`, `visibleToolNames` | source-verified |
| Evidence class | source-verified | - |

## Proof

- Cause and ids: each alert has a stable id and a message; structured ids/kinds travel in `data` (`observe.ts:2019-2020`), and projections such as `herdDecisionProjection` attach `enablingId`/`data` (for example the egg-lay entry, `observe-alerts.ts:4245-4252`).
- Severity: `finalizeAlert` defaults an unspecified severity to `medium` (`observe-alerts.ts:4706-4708`), so no alert is severity-less at the observation boundary.
- Deadline and progression: `deadlineDay`, `lossPerDayCents`, `arrivalDay`, `expiresAtTick` and countdown fields are part of the interface; withdrawal and money countdowns are derived from persisted clocks.
- Enabling tool integrity in a live session: the registry installs provider-visible names before any session is created; `domainAlert` and `finalizeAlert` validate against that set and drop only unresolved hints (no dead hint). The notice table was checked statically: of its 68 distinct tool names, all resolve to registered tools after the two documented aliases (`get_apiary_status` -> `get_apiary_quality`, `hold_flowers` -> `hold_produce`), and both targets are registered (`src/farmbench/tools/registry/foundation.ts:189`, `src/farmbench/tools/registry/storage.ts:3126`).
- The audit-prompt claim "`validateRegisteredToolReferenceStrict` flags `UNKNOWN_TOOL`" is true of the function but not of the live path: the function has no caller outside its own definition (`enabling-tool-integrity.ts:137-144`), so fail-closed behaviour in a session rests on `assertRegisteredToolsInstalled` at registry construction and session boot plus the non-strict check.

## Gaps

- **OBS-03 (Low)** - strict validation is dead code; the pre-install pass-through remains reachable for bare engine state builders.
- **OBS-09 (Low)** - `buildObservation` keeps a forced-window deadline only when its enabling tool resolves; otherwise the whole deadline disappears (`observe.ts:4287-4303`), which hides the deadline rather than only the hint.
- **OBS-04 (Low)** - `AlertObservation.severity` is typed `EventState['severity']` (`low|medium|high`, `src/farmbench/engine/state/record-state.ts:131`) but `zoneBriefingAlerts` writes `'critical'` through a cast (`zone-observation.ts:50-55`); `isCriticalAlert` and `alertPriority` handle it at runtime, so the code is correct but untyped.
