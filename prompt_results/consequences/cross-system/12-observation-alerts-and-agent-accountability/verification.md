# Verification - observation, alerts and agent accountability

Run identity: seed 1, `realism_v1`, canonical opening, observability `full`, livestock detail recorded as `herd` (prompt default; engine default `individual`), perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeats on seeds 2 and 3 and a 730-day horizon are declared but not executed.

## Source-derived checks performed

Each check is a direct read of current source, labelled by evidence class.

### Observation core

- `src/farmbench/engine/observe.ts:2005-2102` - `AlertObservation` (id, kind, message, severity, requires, enablingTool, data, deadlineDay, lossPerDayCents, expiresAtTick), `NoticeObservation` (id, code, message, day, yearIndex, phase, date, enablingTool), `DeadlineObservation` (dueYearIndex, dueDay, daysUntil, amountCents, enablingTool, severity, affectedIds). **source-verified**
- `src/farmbench/engine/observe.ts:4013-4713` - `buildObservation` assembly: alerts merged by `mergeAlertsById` and sorted by `alertPriority` then `byId`; deadlines = obligations/scheduled (near-term) + named (60-day) + forced window; `settlementBasis` persisted/projection/forecast id sets with a throw on overlap; advisory basis labels. **source-verified**
- `src/farmbench/engine/observe.ts:4287-4303` - forced-window deadline kept only when its enabling tool resolves (OBS-09). **source-verified**
- `src/farmbench/engine/observe.ts:4715-4826` - `buildBriefing` is an alias of `buildObservation`; `observationDelta` diffs fields, herds, work orders, alerts, notices, deadlines, postings and events, with notice-count arithmetic. **source-verified**

### Alert construction

- `src/farmbench/engine/observe-alerts.ts:2863-2877` - `domainAlert` validates its tool and drops an unresolved hint. **source-verified**
- `src/farmbench/engine/observe-alerts.ts:3003-3303` - `domainObservationAlerts` fan-in and per-herd withdrawal/mineral/standstill alerts; forecast-horizon check at 3291 ignores `yearIndex` (OBS-05). **source-verified**
- `src/farmbench/engine/observe-alerts.ts:4146-4340` - `herdDecisionProjection` withdrawal, standstill, mineral/copper, sale gate and advisory fields. **source-verified**
- `src/farmbench/engine/observe-alerts.ts:4562-4738` - `noticeEnablingTool` (alias resolution, no registry validation for notices), `salesAlertEnablingTool`, `finalizeAlert` (registry validation, severity default `medium`), `mergeAlertsById`, `alertPriority` (critical 0 .. unknown 4), `byId` (UTF-16 code units). **source-verified**
- `src/farmbench/engine/observe-alerts.ts:520-1109` - `scheduledDeadline` and `namedDeadlines` across contracts, specialty, options, futures, loans, RMA calendar, policies, certifications, leases, negotiations, obligations, non-crop policies, filings, chain windows, labour filings, payroll, safety, power, tax, FSA/CRP, ecosystem, transition, lender, auctions and service deadlines. **source-verified**
- `src/farmbench/engine/observe-alerts.ts:4520-4555` - `NOTICE_TOOL_BY_CODE` table region. **source-verified**

### Observation views and slicing

- `src/farmbench/engine/observe-views.ts:30` - `MAX_OBSERVED_NOTICES = 100`. **source-verified**
- `src/farmbench/engine/observe-views.ts:4960-5150` - work-order alerts (machine breakdown names `repair_machine`; operator pause names `delegate_work_order`; proposed names `activate_work_order`), review backlog, foreman block, alert fan-in, named-deadline 60-day filter with overdue clamp to `-7`, deadline sort. **source-verified**
- `src/farmbench/engine/observe-views.ts:5184-5234` - notice merge, actionable-first slice with pond priority and passive remainder, `noticesDropped`. **source-verified**

### Enabling-tool integrity

- `src/farmbench/engine/enabling-tool-integrity.ts:1-172` (whole file) - `parseToolReference`, `normalizeToolReference`, `validateToolReference`, `installRegisteredToolNames`, `installedRegisteredToolNames`, `assertRegisteredToolsInstalled`, `validateRegisteredToolReferenceStrict`, `validateRegisteredToolReference`, `isRegisteredToolReference`. **source-verified**
- `src/farmbench/engine/enabling-tool-aliases.ts:1-32` (whole file) - alias map and `enablingToolCoverageReport`. **source-verified**
- Repository-wide search - `validateRegisteredToolReferenceStrict` appears only in its defining file (OBS-03). **source-verified**
- Static notice-table check - 68 distinct tool names in `NOTICE_TOOL_BY_CODE`; against 518 registered `name:` literals, only `get_apiary_status` and `hold_flowers` are unresolved directly, and both are mapped to registered `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts:189`) and `hold_produce` (`src/farmbench/tools/registry/storage.ts:3126`). No dead notice hint found. **source-verified**

### Registry, schema and dispatch

- `src/farmbench/tools/registry.ts:844-1000` - registry construction; `973-975` installs provider-visible names and asserts the install. **source-verified**
- `src/farmbench/tools/registry.ts:1002-1088` - `findTool` (aliases first), `enablingToolCoverageReport`, `availableToolsForState` (phase, `available`, prerequisite, external labour, livestock-only + value-added `sell_product`). **source-verified**
- `src/farmbench/tools/registry.ts:1090-1218` - `providerVisibleTools` (admitted + aliases) and `exportToolSchemas` from the same admission authority. **source-verified**
- `src/farmbench/runner/tool-validation.ts:1-333` (whole file) - Ajv closed-schema validation, dry-run admission, ignored/echoed/unsupported argument policy, strict-schema env flag. **source-verified**
- `src/farmbench/runner/dispatcher.ts:707-753` - envelope shape and `requireToolResultCode(canonicalToolCode(code))`. **source-verified**
- `src/farmbench/runner/dispatcher.ts:921-1071` - content-addressed idempotency key (name, args, phase, day, year; callId or roundsUsed), cached replay, observability projection for reads, result bounding, transcript entry. **source-verified**
- `src/farmbench/runner/dispatcher.ts:1084-1716` - guard order (round budget, JSON args, args bytes, unknown tool + 3-strike lock, phase, external labour, dry-run, undefined args, night non-interactive, prerequisite, bankruptcy, state availability, failure lock, shape, schema), handler exception classification, invariant and catalog-reference commit checks, phase advance/sleep, failure counters. **source-verified**
- `src/farmbench/tools/registry-types.ts:434-452` - `toolStatusForCode` maps harness faults to `error` and every known non-harness code to `rejected`. **source-verified**

### Result codes

- `src/farmbench/tools/tool-codes.ts:20-45,706-933` - canonical error core, `TOOL_RESULT_CODES`, `DOMAIN_REJECTION_CODES` and the boundary/handler unions. **source-verified**
- `src/farmbench/tools/tool-codes.ts:935-1030` - `isDomainRejectionCode`, `isHarnessFaultCode`, `requireToolResultCode` (throws on unregistered), `canonicalToolCode` (legacy aliases), `isKnownToolCode`, `classifyToolError` (validation vs domain vs harness). **source-verified**

### Ids and notice dedup

- `src/farmbench/core/ids.ts:271-280,315-407` - `uniqueId` suffixes on collision; `stableNoticeId` returns the event key; `uniqueNoticeId` delegates to `uniqueId`; `uniquePrefixedId`/`nextSequenceAfter` use high-water marks. **source-verified**
- `src/farmbench/engine/state/invariants-notice-dedup.ts:1-95` (whole file) - `noticeDedupReport` groups by trailing-digit-stripped id; `assertNoticeStableIdReemission` checks one supplied event key. **source-verified**
- `src/farmbench/engine/tick.ts:105-119` - summary invariants always run; the notice check runs only under `FARMBENCH_VALIDATE_SUMMARY=1` with the synthetic `SUMMARY-...` key (OBS-01). **source-verified**

### Buyer/disposal gates and recovery

- `src/farmbench/engine/livestock-sale-gate.ts:74-124,255-263,471-750` - gate codes, enabling-tool map and gate branches (standstill, control zone, quarantine, withdrawal, traceability, deadstock, certificate, immature batch, clinical sickness) located by search: `LIVESTOCK_SALE_GATE_CODES` at 74, `livestockSaleEnablingTool` at 124, `livestockSaleGate` at 471, and per-code `enablingTool` branches at 255-263 and 511-750. **source-verified (symbol and branch locations; not a full-file read)**
- Live outlet callers - `src/farmbench/tools/livestock/registry-livestock.ts:2648`, `registry-livestock-sales.ts:419,1392`, `registry-livestock-depth.ts:285`, `src/farmbench/tools/registry/markets.ts:1533`, `src/farmbench/tools/registry/animal-care.ts:1283`. **source-verified**
- `src/farmbench/engine/value-added-processing.ts:625` - `finishedGoodSaleGate`, called at `src/farmbench/tools/registry/markets.ts:185,239`, `markets-specialty.ts:963`, `market-channels.ts:877`, `src/farmbench/engine/market-system.ts:1612`, `src/farmbench/engine/community.ts:429`. **source-verified**
- `src/farmbench/engine/market-sale-paths.ts:242-247,570-624` - `refusedSaleDisposal` and the `settledLotPriceCents` refusal branch returning zero price, refusal and disposal. **source-verified**
- `src/farmbench/engine/livestock-health.ts:140-235` - withdrawal completion/remaining, `recordTreatment`, `checkLivestockSaleAllowed`. **source-verified**
- `src/farmbench/engine/food-safety.ts:50-130` - `herdWithdrawalActive`, `matchingResidueHerds`, `matchingWithdrawalActive`, `lotWithdrawalClock`. **source-verified**

### Prompt, bounding and session

- `src/farmbench/providers/prompt.ts:213-230` - `MAX_PROMPT_TOOL_NAMES` 200, `MAX_PROMPT_ALERTS` 25, `MAX_PROMPT_DEADLINE_ALERT_FLOOR` 8, `MAX_DROPPED_CRITICAL_ALERT_IDS` 8, `MAX_DROPPED_DEADLINE_ALERT_IDS` 8. **source-verified**
- `src/farmbench/providers/prompt.ts:270-371` - `isCriticalAlert`, `selectPromptAlerts`, `visibleToolNames`. **source-verified**
- `src/farmbench/providers/prompt.ts:378-484` - `truncatePromptToFloor` critical payload. **source-verified**
- `src/farmbench/providers/prompt.ts:497-951` - `buildDayPrompt`, unobservable critical disclosure, trim steps, truncation call, window fields. **source-verified**
- `src/farmbench/runner/limits.ts:1-32` (whole file) - args cap, call-id cap, transcript cap, 512 KiB result cap, 2,000/1,200 preview caps. **source-verified**
- `src/farmbench/runner/dispatcher-transcript.ts:1-281` (whole file) - day transcript suffix, delta baseline, read observability, transcript trim, `estimateJsonBytes`, `decisionCriticalPreview`, `boundToolResultData`. **source-verified**
- `src/farmbench/runner/observability.ts:1-514` (whole file) - four levels, `noisy`/`delayed`/`missing` transforms, report key, read projection. **source-verified**
- `src/farmbench/providers/session.ts:587-625,760-869` - discovered window, 4,000-char floor, output reserve, `buildDayPrompt` options (`minPromptChars`, `toolSchemaChars`, `outputTokenReserve`), overflow -> `context_overflow` day outcome. **source-verified**

### Frost parity

- `src/farmbench/engine/weather.ts:1528-1556` - `assertFrostHarvestGateParity` recomputes `frostHarvestGate(input)`.
- `src/farmbench/engine/water-operations.ts:811-850` - `frostHarvestGateForField` passes a candidate computed from the identical input (OBS-02). **source-verified**

### Validity/disclosure surfaces

- `src/farmbench/validity/disclosure.ts:78-108,150-200` - `assertSeedDisclosure`, `assertSeedDisclosureStrict`, `promptParityGate`, `evaluateDisclosureGate`.
- `src/farmbench/validity/capabilities.ts:300-378` - `measureLiveToolBoundary` (from `providerVisibleTools`/`exportToolSchemas`), `capabilityEnforcementReport` (fails closed without declared and exposed tools; advisory authority/architecture/errata fields do not affect `pass`). **source-verified**
- `src/farmbench/validity/gates.ts:478,609` - `evaluateValidityGates` and `validityReleaseReport` exist at those symbols. **source-verified (definition)**

## Authorized probe evidence

None. No probe was authorized for this audit, so no fixed-seed dispatcher call was made and no probe digest or hash is recorded. The engine's probe capture is opt-in by design (`src/farmbench/engine/authorized-probe.ts#assertProbeAuthorized`, committed-artifact) and was not used.

## Replay / year-boundary assertions

These are source-derived assertions to be checked on a replay, not results of one:

- A `DeadlineObservation` crossing day 365 keeps its identity because `daysUntilYearDay` uses `(dueYearIndex - yearIndex) * 365 + dueDay - day` (`src/farmbench/engine/observe-alerts.ts:575-582`).
- A notice from a previous year is not treated as current at `delayed` because the filter compares `notice.yearIndex * 365 + notice.day` with the current absolute day (`src/farmbench/runner/observability.ts:213-220`).
- A replayed call cannot re-post because the idempotency key includes `yearIndex`, `day` and `phase` (`src/farmbench/runner/dispatcher.ts:921-940`) and the cached envelope is returned without invoking the handler.
- No phantom alert reappears after its state clears, because every alert is recomputed from current state each round (`src/farmbench/engine/observe.ts:4018-4019` calls the context/tail builders) rather than accumulated.
- `buildObservation`, `buildDayPrompt` and `computeNav` agree on the same persisted facts in the audited paths: the prompt builds from `cachedObservation(session.run.state, ...)` (`prompt.ts:523-539`), and the observation's `finance.navCents` comes from the same `terminalNavCents` rule scoring uses (`observe.ts:4398-4401`).
- OBS-05 is the one confirmed break of a year-boundary assertion: forecast ageing does not use the year.

## Explicit non-re-probed statements

- No tests, lint, typecheck, `lat check`, full check, golden/reference regeneration, dispatcher probe or live model provider was run in this audit.
- Reduced observability (`noisy`, `delayed`, `missing`) was reasoned from `src/farmbench/runner/observability.ts`, not executed.
- Seed repeats 2 and 3 and the 730-day horizon were not executed; they are recorded for replay only.
- No archive or run directory was opened, so no persisted before/after state was measured at runtime; before/after claims are derived from source branches.
- Every verdict in this audit is source-derived or committed-artifact; no claim is runtime-probed.
