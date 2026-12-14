# Digest C24 - observability
Scope: 13 audits (agent-extra-readiness/observability). Severity totals: C0 H6 M44 L46 I9.
Audits digested: cross-domain-alert-farmer, deadline-horizon-farmer, fidelity-level-farmer, notice-cap, observation-delta-integrity, observation-surface-farmer, opportunity-rotation-farmer, phase-wake-farmer, prompt-budget-truncation, readiness-blind-spot-farmer, stale-observation-farmer, tool-result-truncation-auditability-farmer, zone-observability-farmer

## Clusters

### K1. Seedless prompt observation (H1 M1; 2 findings across 2 audits)
- Root cause: `buildDayPrompt` calls `cachedObservation` without the run seed, so the inline observation uses neutral weather defaults, disarms heat-dome/forecast/herd-THI projections and seed-dependent alert feeds fall back to `'farmbench'`. The same state read through `get_observation` (seed supplied by the dispatcher) yields a different view, breaking the single-projection contract.
- Modules/files: providers/prompt.ts#buildDayPrompt; engine/observe.ts#cachedObservation; engine/observe-views.ts#buildObservationContext; engine/weather.ts#weatherForStateRead
- Representative findings: `observation-surface-farmer#F-01` - Provider prompt builds the observation without the run seed; `cross-domain-alert-farmer#A-04` - Seed- and weather-dependent alert feeds degrade in the prompt path
- Fix sketch: add `readonly seed?: string` to `PromptBuildOptions` and pass `seed: session.run.seed` at prompt.ts:520 (and play.ts where a run seed exists), or build the observation once per phase in the session and share the object.
- Acceptance: prompt and `get_observation` produce identical weather/forecast/seed-derived alerts for the same state; a seedless run keeps today's neutral fallback.
- Priority: P0 - every provider round sees a different world than the tools.

### K2. Zone alert lifecycle: withdrawal never expires and completion never clears (H1 M3 L1; 5 findings across 3 audits)
- Root cause: `buildZoneAlerts` treats any defined `withdrawalUntilDay` as active regardless of the clock, never clears the stamp, and derives pen health only from cohort rows; `ZONE_COMPLETE` re-fires for terminal orders. The withdrawal alert is critical and wake-worthy forever, so multi-day sleeps always wake and `quietDayHint` can never fire.
- Modules/files: engine/zone-observability.ts#buildZoneAlerts; realism/zone-observation.ts#isWakeWorthy; engine/livestock-cohorts.ts#checkAnimalSaleAllowed; engine/food-safety.ts#herdWithdrawalActive; observe-views.ts#herdWithdrawalClocks
- Representative findings: `zone-observability-farmer#ZO-02` - WITHDRAWAL_ACTIVE ignores withdrawal expiry and never clears; `phase-wake-farmer#P-03` - Withdrawal wake fires on expired treatment records; `zone-observability-farmer#ZO-03` - ZONE_COMPLETE alerts never clear on terminal orders; `zone-observability-farmer#ZO-09` - Pen-health alerts read only the cohort table
- Fix sketch: compute `untilTick` from year/day and emit only while `clock.ticks < untilTick`; replace the legacy branch with `herdWithdrawalActive`; skip terminal orders or emit once per `order:zone`; fold individual health into the pen signal; decouple the parlour readout from herd-care rows.
- Acceptance: the withdrawal alert disappears after the expiry tick and a quiet day is possible; an active withdrawal still emits one critical alert and blocks sleep; a completed zoned order stops alerting; an individual-detail herd with infected head emits a pen alert.
- Priority: P0 - a permanent critical alert disables sleep/wake and quiet hints for the rest of the run.

### K3. get_zone_detail stamps every field cell with the queried zone (H1; 1 finding across 1 audit)
- Root cause: `getZoneDetail` fabricates `cells` as `0..widthCells*heightCells` all tagged with the requested `zoneId` instead of using the engine's real strip mapping, so zone A and zone B return overlapping ownership; it also allocates the full field cell array to return 25 rows.
- Modules/files: tools/registry/observability.ts#getZoneDetail; engine/spatial/grid-tick.ts#zoneStripsForField; tools/registry/grid.ts#getGridStatus
- Representative findings: `zone-observability-farmer#ZO-01` - get_zone_detail labels every field cell as the queried zone
- Fix sketch: page from `zoneStripsForField(field, acres, zones)[zoneId]`, enumerate only that zone's cells with a stable index, and return `cells: null` plus grid metadata when no grid world exists.
- Acceptance: walking zone A then zone B partitions the field with no overlap; a single-zone field still covers the whole field.
- Priority: P0 - the tool reports false ownership of every cell.

### K4. get_observation delta mode is partial, undiscoverable and diffs projected views (H1 M3 L3; 7 findings across 3 audits)
- Root cause: delta mode has no `inputSchema`/fallback entry, carries only a subset of top-level slices (no readiness, pendingInputs, cashFlow, opportunities, domains), early-returns on year/day only, reconciles notice counts against a capped list without a dropped delta, and is computed after fidelity projection so noisy/missing jitter appears as changes; record equality uses `JSON.stringify`.
- Modules/files: engine/observe.ts#observationDelta; runner/dispatcher-transcript.ts#observationWithSessionContext; runner/observability.ts#applyAgentObservability; tools/registry/observe.ts#getObservation
- Representative findings: `observation-surface-farmer#F-02` - get_observation mode:'delta' hides actionable slices; `observation-delta-integrity#OD-01` - mode:'delta' is not expressible in the published schema; `observation-delta-integrity#OD-02` - Notice count delta cannot reconcile with capped changes.notices; `observation-delta-integrity#OD-03` - Delta is computed after fidelity projection, so view noise appears as changes
- Fix sketch: declare `mode` and `includeProvenanceGapReport` in an input schema plus fallback; include the missing slices or return full when `phase` changes; always publish `noticesDropped` and assert `noticeCountDelta === added - removed + noticesDroppedDelta`; diff a raw baseline then project; use canonical deep equality.
- Acceptance: a delta on unchanged state under noisy/missing has no changes; a notice beyond the cap changes count and dropped consistently; crossing a phase returns every actionable slice.
- Priority: P0 - the agent can silently miss care-due herds, cash-flow walls and opportunities.

### K5. Zone state fields and the stress alert have no production writer (H1 M2; 3 findings across 1 audit)
- Root cause: `zone.pestLevel`/`diseaseLevel` are only redistributed by the spillover producer (never seeded or reduced), `zone.progress` and `zone.lastScouted*` are declared/read/validated but never stamped, and `zoneSpray` has no writer. `ZONE_STRESS_ALERT` is therefore unreachable and unclearable in live play, and detail fields are always empty.
- Modules/files: engine/zone-observability.ts#buildZoneAlerts; engine/crop-zone-commit.ts#applySpilloverProducer; engine/state/realism-contracts.ts; tools/registry/observability.ts#getZoneDetail; tools/registry/field-work.ts#scoutField
- Representative findings: `zone-observability-farmer#ZO-20` - ZONE_STRESS_ALERT is unreachable in live gameplay; `zone-observability-farmer#ZO-04` - zone.progress is surfaced but has no production writer; `zone-observability-farmer#ZO-05` - zone.lastScouted* is surfaced but has no production writer
- Fix sketch: stamp zone pest/disease from `scout_field`, lower them on a zone-scoped spray commit (and write `zoneSpray`), write progress at zone commit, stamp lastScouted on a zone scout; otherwise remove the fields and the alert.
- Acceptance: a stressed zone from a real season emits the alert and treatment clears it; scouting zone Z-01 shows its date; a completed zone reports non-zero progress.
- Priority: P1 - dead signal, but no false action is taken.

### K6. Notice selection and the prompt re-trim discard the engine's prioritization (H1 M2 L4; 7 findings across 2 audits)
- Root cause: notices carry no severity, the cap protects an unbounded pond-only priority set with fragile slice arithmetic, merged synthetic notices are not deduplicated, `actionableNotices` is a pre-cap count, and the prompt then re-slices to the last 25 ids - replacing actionable-first selection with lexicographic order and leaving drop counts stale, silently.
- Modules/files: engine/observe-views.ts#buildObservationTail; providers/prompt.ts#buildDayPrompt; engine/observe.ts#NoticeObservation; state/record-state.ts#NoticeState
- Representative findings: `notice-cap#N-01` - Prompt re-trims the notice list to the last 25 id-sorted entries; `prompt-budget-truncation#PB-01` - Notice trimming keeps the last 25 by id, undoing actionable-first selection; `notice-cap#N-02` - Priority protection is pond-only and unbounded; `notice-cap#N-07` - Fragile slice arithmetic when the priority set exceeds the cap
- Fix sketch: add a severity/critical field at emission and include it in `NoticeObservation`; bound per-class priority; dedupe by id; report visible vs total; do not re-slice at the prompt (or keep engine order and mark the second-stage drop).
- Acceptance: a busy day keeps every actionable notice within the 25-item trim; >100 pond notices plus one withdrawal notice still keep the withdrawal; `noticeCount === notices.length` after filtering.
- Priority: P1 - the agent can lose the withdrawal/disease notice behind routine ones.

### K7. Fidelity-level projection is applied without a consistent policy (M4 L3; 7 findings across 1 audit)
- Root cause: `applyAgentObservability` deletes records without adjusting sibling totals/cursors, applies noisy magnitudes relatively for keys that are additive elsewhere, filters delayed only exact current-day records (not future, other-year or nested ones), empties all postings/events while leaving `noticeCount` stale, and never clamps values; the same level has different key sets on the observation vs read paths.
- Modules/files: runner/observability.ts#applyAgentObservability; runner/dispatcher-transcript.ts#observationWithSessionContext
- Representative findings: `fidelity-level-farmer#FL-01` - Missing projection removes records but keeps totals, cursors and derived counts; `fidelity-level-farmer#FL-02` - Noisy magnitudes are relative for additive-intent keys; `fidelity-level-farmer#FL-03` - Delayed hides only exact current-day records; `fidelity-level-farmer#FL-04` - Delayed clears all postings/events and leaves noticeCount stale
- Fix sketch: rewrite sibling totals/cursors after filtering; tag each noisy key relative vs absolute and clamp to the domain; compute absolute days and recurse fully; filter postings/events by day and recompute counts; share one per-level policy table.
- Acceptance: `alerts.length + omittedCount === total`; health stays 0..100; a tomorrow-dated record is hidden while yesterday's stays; a no-op projection is byte-identical.
- Priority: P1 - fidelity levels are a core evaluation knob and currently distort values.

### K8. Alert and notice merge lacks dedupe, tool validation, cap and a critical severity (M4 L1; 5 findings across 2 audits)
- Root cause: `buildObservation` concatenates all alert feeds with no id set, no registered-tool validation and no cap; `AlertObservation.severity` cannot carry `critical` (zone criticals are downgraded to `high`), and notices have no severity at all, so the documented critical ranking is vacuous.
- Modules/files: engine/observe.ts#buildObservation; engine/observe-views.ts; providers/prompt.ts#selectPromptAlerts; engine/observe-alerts.ts#alertPriority; state/record-state.ts#NoticeState
- Representative findings: `cross-domain-alert-farmer#A-01` - The observation alert list is never de-duplicated; `cross-domain-alert-farmer#A-02` - No merged alert can carry severity critical; `cross-domain-alert-farmer#A-03` - Inferred enabling tools are not validated; `notice-cap#N-03` - Notices carry no severity or critical flag
- Fix sketch: merge through a `Map<id, AlertObservation>` (highest severity wins, deterministic tie-break), validate every enabling tool after all feeds are appended, widen severity to include `critical` (stop downgrading zone criticals), add notice severity, and cap with a dropped-count disclosure.
- Acceptance: alert ids are unique; a zone critical outranks a high; every enabling tool resolves; a burst is capped with a disclosed count.
- Priority: P1 - surfaces disagree and counts/hashes are inflated.

### K9. Overdue payables are excluded from the payable wall (M2; 2 findings across 2 audits)
- Root cause: `upcomingObligationItems`'s push rejects ordinals before today, so overdue term loans, payroll, property tax and mandatory failure are dropped; `overdueCents` sums only survivors (structurally zero) and `cashFlow.critical` ignores overdue amounts.
- Modules/files: engine/obligations-night.ts#upcomingObligationItems; engine/observe-views.ts; tools/registry/finance.ts
- Representative findings: `deadline-horizon-farmer#D-02` - Overdue payables are excluded from the payable wall; `observation-surface-farmer#F-15` - Overdue payables are excluded from the payable wall
- Fix sketch: include overdue rows regardless of horizon (clamp ordinal to `start`), compute `overdueCents` from the full set, and count overdue amounts in `critical`.
- Acceptance: an overdue loan raises `overdueCents` and the critical cash-flow alert; a no-overdue day is unchanged.
- Priority: P1 - the most urgent payables are invisible.

### K10. Obligation/deadline projections disagree and leave stale rows (M2 L3; 5 findings across 2 audits)
- Root cause: `ObligationState` stores only `dueDay`; `obligationDeadline` pins the current year while `upcomingObligationItems` rolls into next year, so one record is both overdue and upcoming; the near-term merge has no lower bound or cap, the 60-day report is computed then mostly discarded, and paid lease rent keeps its deadline.
- Modules/files: state/finance-state.ts#ObligationState; engine/observe-alerts.ts#obligationDeadline; engine/obligations-night.ts#upcomingObligationItems; engine/observe-views.ts
- Representative findings: `deadline-horizon-farmer#D-03` - Same obligation is overdue in deadlines and upcoming in cashFlow; `observation-surface-farmer#F-14` - Obligation due date disagrees between cash flow and deadlines; `deadline-horizon-farmer#D-04` - No lower bound or cap on the near-term deadline merge; `deadline-horizon-farmer#D-07` - Paid lease rent keeps its deadline
- Fix sketch: persist an explicit year (or share one rollover helper), apply a bounded negative window and cap with disclosure, merge the 60-day report rows with tools, and filter settled installments.
- Acceptance: one record has one due date in both projections across year end; a paid installment clears; the merged list is bounded.
- Priority: P1 - contradictory dates near year end.

### K11. Actionable rows lack an enabling tool and hints skip the ok-gate (M2 L2; 4 findings across 3 audits)
- Root cause: `pendingInputs`, `cashFlow`, `tax`, `carryover`, `reviewBacklog` and named premium/certification deadlines carry no `enablingTool`, while `obligationDeadline` reads `.tool` from `validateRegisteredToolReference` without checking `.ok`.
- Modules/files: engine/observe.ts#Observation; engine/observe-alerts.ts#namedDeadlines; engine/observe-views.ts; engine/enabling-tool-integrity.ts
- Representative findings: `deadline-horizon-farmer#D-01` - Actionable named deadlines without an enabling tool; `observation-surface-farmer#F-03` - Actionable slices without an enabling tool; `deadline-horizon-farmer#D-06` - Obligation deadline hint is not ok-gated; `observation-surface-farmer#F-09` - Obligation deadline hint is published without an ok gate
- Fix sketch: attach a validated tool to every actionable row through `validateRegisteredToolReference` (as the coop/manure slices do), and gate on `ok === true` as `namedDeadlines`' push does.
- Acceptance: every actionable row names a registered tool; a renamed tool yields no hint.
- Priority: P1 - the agent sees a problem but not the action.

### K12. Tool-result truncation envelope is not structural or auditable (M2 L6; 8 findings across 4 audits)
- Root cause: bounding runs `canonicalHash` on a JSON-legal payload that canonicalization rejects (can throw and fail the tool call), copies an unbounded critical slice assembled from fat records, retains only high/critical alerts, under-counts objects with `toJSON`, and discards the pre-truncation payload so the digest cannot be verified; the critical preview is char-sliced and `transcript.json` has readers but no writer.
- Modules/files: runner/dispatcher-transcript.ts#boundToolResultData; runner/dispatcher-transcript.ts#decisionCriticalPreview; core/canonical.ts#canonicalHash; runner/limits.ts; cli/commands/timeline.ts
- Representative findings: `tool-result-truncation-auditability-farmer#TR-01` - Digest computation throws on JSON-legal but canonical-illegal values; `tool-result-truncation-auditability-farmer#TR-02` - The critical slice is unbounded; `prompt-budget-truncation#PB-04` - Critical tool-result preview is char-sliced and can cut retained deadlines; `prompt-budget-truncation#PB-03` - transcript.json is consumed by report/timeline but never produced
- Fix sketch: hash a JSON-safe projection inside try/catch; budget the critical slice structurally and keep the first deadline/critical alert; retain deadline-bearing alerts at any severity; charge `toJSON` output; persist the digest input (or document replay); write `transcript.json` or drop the readers.
- Acceptance: an oversized payload containing `NaN`/`undefined` returns an envelope; the envelope is always under the cap and parses; an auditor can verify a digest offline.
- Priority: P1 - a tool call can fail or an agent can lose the critical rows.

### K13. Readiness reason codes are not the care-task ids the tool accepts (M2 L2; 4 findings across 2 audits)
- Root cause: `careStatus` emits `*_due`/`*_empty` reason ids while `CARE_TASKS` accepts `pen_cleaning`/`feed`/`water`; the tool description also omits five accepted tasks and the docs count 15 vs 16.
- Modules/files: engine/care.ts#careStatus; engine/care.ts#CARE_TASKS; tools/registry/animal-care.ts#husbandryTask; engine/observe.ts#HerdCareObservation
- Representative findings: `readiness-blind-spot-farmer#R-01` - Readiness reason codes are not the care-task ids the tool accepts; `observation-surface-farmer#F-11` - Readiness reason codes are not the accepted care-task ids; `readiness-blind-spot-farmer#R-04` - Doc says 15 care tasks, code has 16; `readiness-blind-spot-farmer#R-05` - husbandry_task description omits accepted tasks
- Fix sketch: emit care-task ids (or publish `reasonTask`), generate the description from `CARE_TASKS`, and correct the doc count.
- Acceptance: passing a readiness reason as `task` validates; the description lists every task.
- Priority: P1 - the only id the agent is given is rejected.

### K14. A duplicate same-phase chore charges twice and records nothing (M1; 1 finding across 1 audit)
- Root cause: `husbandry_task` pays supply cost and wage before `recordCareTask`, which silently returns unchanged state when `careTaskClaimedThisTick` is true.
- Modules/files: tools/registry/animal-care.ts#husbandryTask; engine/care.ts#recordCareTask
- Representative findings: `readiness-blind-spot-farmer#R-07` - Duplicate chore in one phase charges twice and records nothing
- Fix sketch: check `careTaskClaimedThisTick` before `payCost` and return a structured `ALREADY_DONE` (or make the handler idempotent by call key).
- Acceptance: a second same-phase call charges nothing and returns an error code; the first call is unchanged.
- Priority: P1 - silent double charge with no feedback.

### K15. Paged observation tools sanitize instead of validating and disagree on caps (M1 L1; 2 findings across 1 audit)
- Root cause: `paginate` maps invalid cursor/limit to defaults, `get_herd_status` defaults to 50 then rejects >25 and never validates the cursor, and `get_livestock_movements` clamps to 200 outside `OBS_PAGE_MAX`.
- Modules/files: engine/zone-observability.ts#paginate; tools/registry/foundation.ts#herdStatus; engine/livestock-movements.ts#movementPage
- Representative findings: `zone-observability-farmer#ZO-06` - get_herd_status default limit violates its own 25 cap; `zone-observability-farmer#ZO-11` - paginate sanitizes instead of validating; movement page bypasses the cap
- Fix sketch: validate cursor/limit in every paged handler (or return a validation error from `paginate`), default to `OBS_PAGE_MAX`, and align the movement ledger with the cap.
- Acceptance: `{detail:'individual'}` returns 25 head; `cursor:-1` returns `VALIDATION_ERROR`; `limit:26` still errors.
- Priority: P1 - the documented default call fails.

### K16. Wake and quiet-day policy read only zone alerts (M2 L2; 4 findings across 1 audit)
- Root cause: `criticalAlertIds` and `quietDayHint` consult only zone/pen alerts, ignoring critical cash-flow, disease, fire/weather and incident alerts; wake is evaluated only at day boundaries and `buildZoneAlerts` is recomputed for the reason.
- Modules/files: runner/phase-controller.ts#criticalAlertIds; realism/zone-observation.ts#isWakeWorthy; realism/zone-observation.ts#quietDayHint; runner/phase-advance.ts#advanceSleepDays
- Representative findings: `phase-wake-farmer#P-01` - Wake ignores every non-zone critical alert; `phase-wake-farmer#P-02` - quietDayHint only checks zone alerts; `phase-wake-farmer#P-04` - Wake is only evaluated at day boundaries; `phase-wake-farmer#P-05` - buildZoneAlerts is recomputed for the wake reason
- Fix sketch: feed the merged alert list (severity-ranked) into wake/quiet, document which alerts can wake and the day granularity, and pass the already-computed alerts into the reason builder.
- Acceptance: a critical cash-flow wall wakes a multi-day sleep; "Quiet day" is not shown while a critical non-zone alert is active.
- Priority: P1 - the agent sleeps through emergencies.

### K17. Prompt body cache keys are incomplete and the floor cut is unreported (M3 L1; 4 findings across 2 audits)
- Root cause: the observation cache key hashes only `tick:round:errorCode:toolCalls` (not `phase`/`promptFingerprint`) and the prompt body cache keys on lengths without `rounds`, so a round can serve a stale body; when the ordered trim steps cannot reach the budget, `truncatePromptToFloor` cuts at character level but `trimmedSections` reports only the named steps applied before it, and the forced due-today deadline is appended unsorted after the 8-item floor.
- Modules/files: engine/observe.ts#observationCacheKey; providers/prompt.ts#buildDayPrompt; providers/prompt.ts#truncatePromptToFloor
- Representative findings: `observation-surface-farmer#F-06` - Observation cache key omits projected transcript fields; `observation-surface-farmer#F-07` - Prompt body cache keys on lengths and omits rounds; `prompt-budget-truncation#PB-02` - Final floor truncation is not reported in window.trimmedSections; `prompt-budget-truncation#PB-05` - Deadline preservation caps at 8 and the forced-window deadline is appended unsorted
- Fix sketch: include `phase`, `promptFingerprint`, `rounds` and `navCents` in keys (or key on `canonicalHash`), push a `floor-truncation` entry with retained/dropped ids, and sort `publishedDeadlines` after concatenation (or prepend the forced deadline).
- Acceptance: two transcripts differing only in phase do not share a view; the window distinguishes step reduction from hard cut; the forced deadline is always in the floor payload.
- Priority: P2 - bounded staleness, hard to trigger.

### K18. Readiness detail, alternatives and tail views are incomplete or unobserved (M3 L2; 5 findings across 2 audits)
- Root cause: `HerdCareObservation.due` collapses all reasons to one due day, blocked-capability alternatives have no writer, and `buildObservationTail` computes species-chore/labour-compliance/labour-reserve views that `buildObservation` never reads.
- Modules/files: engine/observe.ts#HerdCareObservation; engine/observe-views.ts#buildObservationTail; engine/care.ts#careStatus; engine/observe.ts#Observation
- Representative findings: `observation-surface-farmer#F-05` - Tail projections computed but never observed; `observation-surface-farmer#F-12` - Blocked-capability alternatives are dead fields; `observation-surface-farmer#F-13` - One aggregate due day, no per-reason detail; `readiness-blind-spot-farmer#R-02` - Blocked-capability alternatives are declared but never populated
- Fix sketch: project a per-reason `{reason, dueDay, task}` list plus `last*Days`, populate alternatives from existing blockers, and either add the tail views to `Observation` or delete them.
- Acceptance: a blocked chore names a usable alternative; each reason has its own due day; no dead projection work remains.
- Priority: P2 - detail loss, no false action.

### K19. Zone tool payloads and inputs lose or misread structured data (L6; 6 findings across 1 audit)
- Root cause: the briefing mapping drops `causeChain`/`zoneId`/`fieldId` into message text, `get_zone_detail` reports field stand instead of zone stand/`zoneSoils`, `get_field_status` zone rows omit the advertised soil/stand summary, `get_zone_alerts` accepts an arbitrary `type`, `lotZoneIdFromId` mis-parses the canonical lot id, and `get_grid_status` reads process-global tick stats instead of the session world.
- Modules/files: realism/zone-observation.ts#zoneBriefingAlerts; tools/registry/observability.ts#getZoneDetail; tools/registry/observability.ts#getFieldStatus; engine/zone-observability.ts#lotZoneIdFromId; tools/registry/grid.ts#getGridStatus
- Representative findings: `zone-observability-farmer#ZO-10` - Briefing mapping drops structured cause-chain and zone fields; `zone-observability-farmer#ZO-14` - get_zone_detail reports field stand, not zone stand/soil; `zone-observability-farmer#ZO-12` - get_zone_alerts accepts an arbitrary type string; `zone-observability-farmer#ZO-16` - get_grid_status reads process-global tick stats, not the session world
- Fix sketch: populate `AlertObservation.data`; report zone stand and `zoneSoils`; validate `type`; parse `Z-\d+`; pass `context.gridWorld`.
- Acceptance: an agent can pass `data.zoneId` to `scout_field`; two zones with different stands report different stages; a typo type is rejected; telemetry matches the session world.
- Priority: P2 - bounded tool-surface defects.

### K20. Expiry and staleness semantics are inverted or conflated (M2 L3; 5 findings across 2 audits)
- Root cause: imagery expiry treats an expired order as `low` and a still-fresh one as `medium`, counts both as stale, and legacy orders without a stored year wrap early; sensors describe expired devices as tightening reads. Imagery orders are capped at 12 append-only with no eviction, and applying a prescription twice charges twice with no applied marker.
- Modules/files: engine/imagery.ts#imageryAlerts; engine/imagery.ts#imageryExpiry; engine/imagery.ts#applyImageryPrescription; engine/zone-observability.ts#sensorScopeNote; engine/info-sensors.ts#sensorNoiseMultiplier
- Representative findings: `stale-observation-farmer#SO-01` - Imagery orders are capped at 12 with no eviction; `stale-observation-farmer#SO-02` - Stale/expiring severity is inverted and the stale count conflates both; `stale-observation-farmer#SO-03` - Legacy orders without validUntilYearIndex expire early; `zone-observability-farmer#ZO-07` - Expired sensors are still described as tightening reads
- Fix sketch: evict expired orders before the cap check (monotonic ids); severity `days < 0 ? 'high' : 'medium'` with split `expired`/`expiringSoon`; recompute legacy expiry from the order date; pass `activeSensors` to `sensorScopeNote`; record applied order ids.
- Acceptance: an expired order outranks an expiring one; the 13th order succeeds after pruning; after sensor expiry the note says full noise applies; a second apply does not charge.
- Priority: P2 - bounded, mostly cosmetic to the agent.

### K21. Opportunity selection is neither fair nor fully valid (M2 L5; 7 findings across 2 audits)
- Root cause: the top-eight slice is relevance-sorted with a hoisted reserved lever and no rotation guarantee or test; zero-relevance levers fill slots; levers with unvalidated tools are silently dropped; and `domains` is a closed legacy list that does not drive relevance.
- Modules/files: engine/observe.ts#selectObservedOpportunities; engine/profit-opportunities.ts#visibleProfitOpportunities; engine/active-domains.ts#activeDomains
- Representative findings: `opportunity-rotation-farmer#O-01` - Rotation is possible but neither guaranteed nor tested; `observation-surface-farmer#F-04` - domains/capabilities are a closed legacy list; `opportunity-rotation-farmer#O-03` - domains is not the rotation trigger; `opportunity-rotation-farmer#O-05` - Levers with unvalidated tools are dropped silently
- Fix sketch: add a rotation test or an explicit least-recently-shown tie-break, keep the global relevance order with the reserved slot as fallback, filter zero relevance, keep a fallback tool or emit a notice, and derive domains from the live seams.
- Acceptance: a newly active domain's lever enters the eight over a season; a bad tool does not make a lever vanish silently; `domains` matches the live slices.
- Priority: P2 - opportunity quality, not state correctness.

### K22. NAV breakdown shares one cursor and misattributes mixed zones (M1 L1; 2 findings across 1 audit)
- Root cause: `get_nav_breakdown` paginates zones, lots and heads with one cursor/limit despite different totals, and `zoneGrowingLines` apportions the whole field by acres when only some zones carry direct stands.
- Modules/files: tools/registry/observability.ts#getNavBreakdown; engine/zone-observability.ts#zoneGrowingLines; engine/scoring.ts#computeDetailedNav
- Representative findings: `zone-observability-farmer#ZO-08` - One cursor drives zones, lots and heads in get_nav_breakdown; `zone-observability-farmer#ZO-18` - zoneGrowingLines misattributes mixed direct/apportioned zones
- Fix sketch: accept per-section cursors or return one `nextCursor` only when all requested sections are exhausted, plus per-section `hasMore`; value direct zones directly then apportion the remainder.
- Acceptance: walking lots to the end returns every lot regardless of zone count; a half-direct field reports the direct zone's own value.
- Priority: P2 - a careful caller can work around it.

## Cross-cutting root causes
- Divergent observation construction paths - the prompt, `get_observation` and delta mode build the same view with different inputs at different layers (K1, K4, K7, K17).
- No shared severity/criticality taxonomy - alerts and notices cannot express critical, so caps, wake and quiet hints cannot rank (K2, K6, K8, K16).
- Enabling-tool references are not one validated pipeline - rows miss tools, inferred tools go unvalidated, hints ignore the ok-gate, levers are dropped (K8, K11, K21).
- List invariants absent - no dedupe, cap or count reconciliation across alerts, notices, deltas and truncation envelopes (K6, K8, K9, K10, K12).
- Zone-level state is declared and read but not written or lifecycle-managed (K2, K5, K19).
- Limits are enforced after construction - char slicing and row caps instead of structural budgets (K12, K15).

## Backlog overlap hints
- observe - K1, K4, K6, K7, K8, K12, K16, K17, K22 (observation, prompt, delta, fidelity, truncation).
- weather - K1 (seed-dependent weather and alerts).
- finance, leases, insurance, programs - K9, K10 (obligations, payables, deadlines).
- livestock-husbandry, livestock-health, labour-system - K2, K13, K14, K18 (care, readiness, withdrawal).
- info-sensors, automation, infrastructure-assets - K5, K19, K20, K22 (zone, grid, sensor, imagery reads).
- compliance-system, flower-enterprise - K6/K8 (notices) and K20 (flower cut/vase life).

## Context notes
- Evidence class: all 13 audits are source-verified only; no dispatcher probe or test run was executed in this batch, so runtime behaviour is not re-probed. ZO-19 is explicitly a source-level test contradiction, not a claimed failure.
- Richest audits: zone-observability-farmer (20 findings, 3 High), observation-surface-farmer (15, 2 High), fidelity-level-farmer (9).
- Cross-audit duplicates that independently confirm each other: F-01/A-04, F-04/O-03, F-08/O-05, F-09/D-06, F-11/R-01, F-12/R-02, F-13/R-03, F-14/D-03, F-15/D-02, N-01/PB-01.
- Info-only, not clustered: FL-08 (mutations bypass projection by design), FL-09 (full level carries no report key), OD-06 (delta helper is live - suspicion disproven), PB-06 (enabling-tool survival is stronger than suspected), PB-07 (degraded 12k window is recorded), SO-05 (imagery alert message omits the tool name), TR-06 (512 KiB cap not advertised), TR-07 (envelope omits canonicalization version), ZO-19 (legacy-shape test contradicts unconditional opening zones).
- Owner decisions: ZO-20 wire pest/disease producers vs remove ZONE_STRESS_ALERT; F-02/OD-01 whether delta mode is a supported contract; ZO-04/ZO-05, F-12/R-02 and F-05 keep-and-populate vs delete; O-01 and R-04 correct the doc claims (rotation guarantee, care-task count).
