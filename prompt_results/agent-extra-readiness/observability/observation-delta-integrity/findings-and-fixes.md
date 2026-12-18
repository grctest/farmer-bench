# Findings and fixes - observation delta integrity

**Verdict: NOT READY for the delta contract** (the full-view `get_observation`
path is READY). The delta projection is a real engine helper reached from one
production caller, but it cannot be invoked through the public tool surface, and
its notice/count/currency output does not reconcile cleanly to
`buildObservation`.

**Counts: Critical 0 - High 2 - Medium 7 - Low 4.**
Evidence: source-verified only; no fixed-seed probe was run under the operator
brief, so each finding below cites a file/symbol pair with its live-caller chain
instead.

---

## High

### H1 - Delta mode is rejected by the tool boundary while the dispatcher still projects it

- **Evidence:** `src/farmbench/tools/registry/observe.ts#observeToolEntries`
  registers `get_observation` with no `inputSchema` (313-362).
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (844-905) generates its schema
  through `fallbackInputSchema`/`readToolArgKeys` (435-465, 346-389), which drops
  `mode` because it is not in `READ_ARG_ALLOWLIST` (304-328), not an id-shaped
  key named in the description, and not an environment-readiness key.
  `src/farmbench/runner/tool-validation.ts#validateToolArgs` (252-327) then
  rejects `mode` against the closed `validationInputSchema`
  (`aliasExpandedSchema(inputSchema)`, registry.ts 882-884).
  `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` (1047-1053) ignores
  that rejection: it still calls `observationModeFromArgs(args)` and
  `observationWithSessionContext`, which stores the failure payload in
  `LAST_PROJECTED_OBSERVATION` (`src/farmbench/runner/dispatcher-transcript.ts`
  46, 95-96). On a second delta call in a later round
  `src/farmbench/engine/observe.ts#observationDelta` reads
  `previous.finance.cashCents` (4739) from `ToolFailureData`
  (`dispatcher.ts` 353-371, no `finance`) and throws.
  `src/farmbench/runner/dispatcher.ts#invokeBatch` (1812-1822) does not catch,
  and `src/farmbench/providers/session.ts#runProviderDay` (1209-1259) records it
  as a harness fault and ends the attempt as `harness_error`.
- **Live-caller chain:** `observeToolEntries` -> `TOOL_REGISTRY` ->
  `invokeToolCore` -> `validateToolArgs` -> `invokeToolDispatch` ->
  `observationWithSessionContext` -> `observationDelta` -> `runProviderDay`.
- **Impact:** the documented delta feature is unusable by an agent; an agent
  that guesses the argument can turn its own attempt into a non-rankable
  harness failure. No test catches it because the delta tests call the helpers
  directly (see L4).
- **Fix:** declare `mode` on the entry (enum `full|delta`) and document it, or
  delete the mode branch. Guard the projection with `result.ok`, never store a
  failure payload as the baseline, and make `observationDelta` defensive against
  a missing `finance`/clock.

### H2 - Notice delta does not reconcile with the visible change set

- **Evidence:** `src/farmbench/engine/observe-views.ts` builds
  `allNotices = mergeNoticesById(state.notices + coldExposure)` (5184-5199), the
  100-cap actionable-first slice (30, 5200-5233), `noticesDropped` (5234) and
  `noticeCount: allNotices.length` (6036-6037).
  `src/farmbench/engine/observe.ts#observationDelta` computes
  `noticeCountDelta = added - removed + noticesDroppedDelta` over the capped
  slice (4760-4769). `src/farmbench/engine/observe-alerts.ts#optionalChanges`
  (2826-2855) supplies the slice diff.
- **Live-caller chain:** `buildObservationTail` -> `buildObservation` ->
  `observationDelta` -> `observationWithSessionContext` -> `invokeToolDispatch`.
- **Impact:** `noticeCountDelta` never equals `added - removed`; a consumer must
  know the third term (the existing test
  `tests/unit/engine/wave5-alert-fan-in-notice-delta.test.ts` 53-115 encodes it).
  Worse, `removedIds` cannot be interpreted: some entries are real removals
  (e.g. complaint mitigation in `src/farmbench/tools/registry/community.ts`
  1863-1884), but once more than 100 merged notices exist every new notice
  evicts a survivor from the capped view and that survivor is also reported as
  removed. The delta does not distinguish the two. An evicted notice can later
  re-enter the slice and be reported as `added` again. An agent can therefore
  treat a live alert as resolved, or a familiar alert as new.
- **Fix:** diff over the full merged notice set (`changes.notices` over
  `allNotices`) and publish cap evictions separately (`noticesEvictedIds`), or
  rename the slice fields to `visibleAdded`/`visibleRemovedIds` and add
  `noticeTotalDelta`. Always include a bounded id list for dropped notices.

---

## Medium

### M1 - No discriminant or coverage declaration between full and delta views

- **Evidence:** `src/farmbench/engine/observe.ts#observationDelta` returns
  `Observation | ObservationDelta` (4723-4726); `ObservationDelta` (3475-3503)
  has no `kind`/`mode` tag and its `changes` covers only fields, herds, work
  orders, alerts, notices, deadlines, postings and events. The dispatcher returns
  it through the same `data` slot
  (`src/farmbench/runner/dispatcher-transcript.ts` 97).
- **Live-caller chain:** `observationDelta` -> `observationWithSessionContext` ->
  `invokeToolDispatch`.
- **Impact:** an agent (or a parser) can read a delta as a full observation and
  treat absent inventory, markets, finance or rounds as empty. There is no way to
  know which families a delta can report.
- **Fix:** tag the delta (`kind: 'delta'`) and declare coverage
  (`notReported: readonly string[]` or `complete: false`).

### M2 - The baseline advances at projection time, before the payload is bounded or consumed

- **Evidence:** `src/farmbench/runner/dispatcher-transcript.ts` writes
  `LAST_PROJECTED_OBSERVATION` (95-96) before
  `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` calls
  `boundToolResultData` (1054; cap `MAX_TOOL_RESULT_BYTES` in
  `src/farmbench/runner/limits.ts` 20). Older tool results are then truncated or
  folded away by `src/farmbench/providers/conversation.ts#trimConversation`
  (232-274).
- **Live-caller chain:** `invokeToolDispatch` -> `observationWithSessionContext`
  (baseline write) -> `boundToolResultData` -> provider conversation trim.
- **Impact:** if a delta is truncated, collapsed or simply not acted on, the
  server baseline has already moved. Later deltas are relative to a view the
  agent never processed, so those changes are silently lost - the exact
  "suppressed real change" failure the lens names.
- **Fix:** key the baseline to an acknowledged cursor (caller passes
  `sinceTick`/last seen `toTick`), or replay from persisted observations when a
  delta is missed. At minimum store a digest of the bounded delivered payload,
  not the pre-bound view.

### M3 - NAV delta is silently dropped when either side lacks NAV, and NAV has no basis label

- **Evidence:** `src/farmbench/engine/observe.ts#observationDelta` guards
  `navCents` with `typeof ... === 'number'` on both sides (4754-4758).
  `Observation.finance.navCents` is optional (2810-2815), and
  `src/farmbench/runner/delegation.ts#workerObservation` (118-144) builds a live
  observation whose `finance` omits `navCents` when finance is out of scope.
  `buildObservation` uses the terminal basis (`holding`, or `forced` when
  bankrupt) at 4398-4400.
- **Live-caller chain:** `workerObservation` -> `Observation.finance` ->
  `observationDelta` -> `observationWithSessionContext`.
- **Impact:** absent NAV is indistinguishable from unchanged NAV; and a
  bankruptcy between views turns a basis switch into a large unexplained
  `navCents` delta.
- **Fix:** emit `navCents: number | null` plus `navBasis: 'holding' | 'forced'`
  unconditionally.

### M4 - Work-order removals lose their terminal status

- **Evidence:** `src/farmbench/engine/observe-views.ts` filters terminal orders
  (`complete`/`cancelled`/`failed`, 35-39, 4820-4821), so
  `changes.workOrders.removedIds` (`src/farmbench/engine/observe.ts` 3471,
  `observe-alerts.ts` 2848-2850) carries only an id. The terminal record itself
  is never shown.
- **Live-caller chain:** `buildObservationTail` -> `buildObservation` ->
  `observationDelta`.
- **Impact:** an agent cannot tell whether a work order finished successfully,
  was cancelled, or failed - three very different operational facts - and
  `workOrderCountDelta` (-1) does not distinguish them either.
- **Fix:** include terminal records in a `terminal` list (id, operation, status,
  progress) or keep the removed record with its final status in `removed`.

### M5 - Clock-derived fairness fields make every queued order "changed" on every tick

- **Evidence:** `src/farmbench/engine/observe-views.ts` projects
  `fairness: { waitTicks: queueWaitTicks(order, clock.ticks), starvationWaitTicks, longestWaiting }`
  (4834-4842), and `src/farmbench/engine/scheduler/work-orders.ts#queueWaitTicks`
  is `max(0, currentTick - createdTick)` (1691-1699).
- **Live-caller chain:** `queueWaitTicks` -> `WorkOrderObservation` ->
  `optionalChanges('workOrders', ...)` -> `observationDelta`.
- **Impact:** any phase advance with a queued order produces a non-empty
  `changes.workOrders.changed` set even when nothing about the order changed.
  This defeats the delta's purpose and can make an agent think an order was
  re-dispatched or modified. `longestWaiting` also flips between orders as they
  age. The same class of clock-derived field appears elsewhere (e.g., raw
  withdrawal ticks in herd views), so the fix belongs in the change comparison,
  not in one field.
- **Fix:** exclude clock-derived fields from the change comparison (compare a
  stable projection), or publish them in a separate `queueAge` block.

### M6 - Observability transforms break the notice identity the delta arithmetic assumes

- **Evidence:** `src/farmbench/runner/observability.ts#applyObservability`:
  `delayed` filters current-day notices but leaves `noticeCount` and
  `noticesDropped` unchanged (213-240); `missing` filters notices and recomputes
  `noticeCount` but leaves `noticesDropped` stale (242-265).
  `src/farmbench/engine/observe.ts#observationDelta` (4760-4769) computes the
  notice delta from the slice plus dropped count as if
  `noticeCount = notices.length + noticesDropped` always held.
- **Live-caller chain:** `applyObservability` (inside
  `observationWithSessionContext`) -> `observationDelta`.
- **Impact:** under `delayed` (hard/stress difficulty,
  `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`) a notice can
  raise the count with no change entry and later appear as `added` with no count
  move. Under `missing`, a cap rotation can move `noticesDroppedDelta` while
  `noticeCount` was recomputed from the filtered list, double-counting the drop.
- **Fix:** keep the notice accounting invariant (`noticeCount = notices.length + noticesDropped`)
  after every transform, or compute the delta on untransformed state and apply
  observability only to displayed values.

### M7 - Finance deltas carry no posting or NAV-bucket evidence

- **Evidence:** `src/farmbench/engine/observe.ts#observationDelta` derives
  `financeDelta` from `finance` fields only (4735-4759) and `changes.postings`
  from today's ledger postings (`src/farmbench/engine/observe-views.ts`
  5253-5270). `applyObservability` clears postings/events under `delayed`
  (221-225).
- **Live-caller chain:** `postWorkOrderCosts`/Night finance -> ledger postings ->
  `buildObservation` -> `observationDelta`.
- **Impact:** a cash delta can arrive with an empty posting diff (delayed mode
  by construction), and a NAV delta has no bucket attribution at all. The agent
  sees money move without evidence of what moved it.
- **Fix:** attach the net cash effect and posting ids to `financeDelta`, and add
  a bounded NAV-bucket delta from
  `src/farmbench/engine/scoring.ts#computeDetailedNav`.

---

## Low

### L1 - `noticesDropped` is absolute inside a delta payload

- **Evidence:** `src/farmbench/engine/observe.ts#observationDelta` copies
  `current.noticesDropped` (4802-4804) beside the relative
  `noticesDroppedDelta` (4805-4809); `noticesDropped` is omitted upstream at zero
  (`buildObservation`, 4384), while `noticesDroppedDelta: 0` is emitted whenever
  `noticeCountDelta` is non-zero.
- **Live-caller chain:** `buildObservation` -> `observationDelta` ->
  `observationWithSessionContext` -> `invokeToolDispatch`.
- **Impact:** an agent can read an absolute total as "dropped since last view",
  and zero-delta emission is inconsistent with the other fields.
- **Fix:** drop the absolute field or rename it; apply one zero-omission rule.

### L2 - `get_observation` surface metadata and arguments

- **Evidence:** the entry has no `readOnly: true`
  (`src/farmbench/tools/registry/observe.ts` 313-362; siblings set it at
  372-373, 427-428), reads `includeProvenanceGapReport` (323-329) although it is
  absent from the generated schema and has no caller, and the generated schema
  keeps paging/date/zone keys the handler never reads; the ignored-argument
  policy treats them as honoured because `handlerArgSurfaceFor`
  (`src/farmbench/tools/input-schema-fallbacks.ts` 680-698) derives the surface
  from the same fallback table as the schema (`src/farmbench/runner/tool-validation.ts`
  134-160).
- **Live-caller chain:** `observeToolEntries` -> `TOOL_REGISTRY`
  (`fallbackInputSchema`) -> `validateToolArgs` -> `invokeToolCore` ->
  `get_observation` handler.
- **Impact:** an undeclared-but-documented opt-in is unreachable; declared
  arguments are silently ignored, contradicting
  `lat.md/tool-domains.md#Ignored argument policy`. Behaviour is otherwise safe
  because `isReadOnlyTool` falls back to the `get_` prefix
  (`src/farmbench/tools/registry-types.ts` 131-134).
- **Fix:** set `readOnly: true`, remove or wire the provenance opt-in, and trim
  unread keys from the generated observation schema or classify them in
  `AUDITED_TOOL_ARG_KEYS`.

### L3 - Failed `get_observation` calls overwrite the delta baseline

- **Evidence:** `src/farmbench/runner/dispatcher-transcript.ts` stores the
  projection regardless of the envelope outcome (95-96);
  `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` runs it on every
  `get_observation` result (1048-1053), including `VALIDATION_ERROR`.
- **Live-caller chain:** `invokeToolDispatch` -> `observationWithSessionContext`
  (baseline write) -> next `observationDelta`.
- **Impact:** a later delta is computed against an error payload (and can throw,
  H1) instead of the last good view.
- **Fix:** update the baseline only when the call succeeded.

### L4 - No end-to-end delta test through `invokeTool`

- **Evidence:** `tests/unit/engine/p0-observation-pipeline.test.ts` (133-167)
  calls `observationModeFromArgs`/`observationWithSessionContext` directly;
  `tests/unit/engine/wave5-alert-fan-in-notice-delta.test.ts` (53-115) and
  `tests/unit/engine/wave4-observation-fixes.test.ts` (179-225) call
  `observationDelta` on hand-built observations; `tests/unit/tools/leakage.test.ts`
  (195-241) likewise. None drives `mode` through `src/farmbench/runner/dispatcher.ts#invokeTool`.
- **Live-caller chain (of the untested path):** `invokeTool` -> `invokeToolInternal`
  -> `invokeToolDispatch` -> `observationWithSessionContext` -> `observationDelta`.
- **Impact:** the schema rejection in H1 is invisible to the suite; the delta is
  "tested" only as a pure helper.
- **Fix:** add one dispatcher-level test with a real session, a real mutation and
  a delta call, asserting reconciliation against the two full observations.
