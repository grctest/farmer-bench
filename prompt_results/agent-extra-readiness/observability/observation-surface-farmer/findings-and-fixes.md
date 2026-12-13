# Findings and fixes

Severity counts: **2 High, 9 Medium, 4 Low** (15 findings). Every finding cites
a `file#symbol` with its caller chain; no runtime probe was run in this batch
(`verification.md`).

## High

### F-01 - Provider prompt builds the observation without the run seed

- **Evidence:** `src/farmbench/providers/prompt.ts#buildDayPrompt` (line 494)
  calls `cachedObservation(session.run.state, {...})` at line 520 with only
  `transcript`, `navCents` and `rounds`. `PromptBuildOptions` (lines 99-125) has
  no seed field at all.
- **Caller chain:** `providers/session.ts:616` -> `buildDayPrompt` ->
  `engine/observe.ts#cachedObservation:741` ->
  `engine/observe-views.ts#buildObservationContext:3857` ->
  `engine/weather.ts#weatherForStateRead:2035-2042` (returns `undefined` when
  `seed === undefined`).
- **Impact:** in every provider round the inline observation reports neutral
  weather defaults (`tMinC: 10`, `tMaxC: 20`, `precipMm: 0`,
  `observe-views.ts:1797-1806`), omits `forecastOutlook`/`forecastBand`
  (1862-1901), disarms the heat dome (1775-1785), omits herd THI/wind-chill
  (projectHerdBlocks, 3476-3550), and seed-dependent alert feeds fall back to
  the literal `'farmbench'`
  (`domainObservationAlerts(state, options.seed)` at `observe-views.ts:4427`
  with the default at `observe-alerts.ts:2790`; `predationRiskView(state, seed
  ?? 'farmbench')` at `observe-views.ts:3483`). The same state read through
  `get_observation` (seed supplied by `dispatcher.ts:630,1464` ->
  `tools/registry/observe.ts:329-341`) produces a different view, contradicting
  the "single projection" doc comment on `buildObservation`
  (`observe.ts:3325-3335`) and `tools.md#Observations`.
- **Fix:** add `readonly seed?: string` to `PromptBuildOptions` and pass
  `seed: session.run.seed` in the `cachedObservation` options at
  `providers/prompt.ts:520` (and to `play.ts:319` where a run seed exists).
  Alternatively build the observation once per phase in the session with the
  seed and hand the same object to the prompt.

### F-02 - `get_observation mode:'delta'` hides actionable slices

- **Evidence:** `src/farmbench/engine/observe.ts#ObservationDelta`
  (lines 2912-2940) and `#observationDelta` (lines 4008-4092) carry only
  finance deltas plus changes for `fields`, `herds`, `workOrders`, `alerts`,
  `notices`, `deadlines`, `postings` and `events`. `readiness`, `pendingInputs`,
  `cashFlow`, `opportunities`, `domains`, `capabilities`, `contractor`,
  `marketReport`, `coop`, `info`, `tax`, `parlourCrew` are absent. The early
  return compares only `yearIndex` and `day` (4013-4018), not `phase`.
- **Caller chain:** `runner/dispatcher.ts:977` (`observationModeFromArgs`) ->
  `runner/dispatcher-transcript.ts#observationWithSessionContext:63-98` ->
  `observationDelta(previous, projected)` at line 97.
- **Impact:** an agent polling delta mode across rounds or phases can miss a
  herd becoming care-due, a seed delivery arriving, a cash-flow wall turning
  critical, or a new opportunity within the same day. It is also inconsistent
  with the tool description, which does not advertise delta mode at all.
- **Fix:** either include the missing top-level slices (readiness,
  pendingInputs, cashFlow, opportunities, domains) in `ObservationDelta`, or
  return the full observation whenever `previous.phase !== current.phase`, and
  document the partial-delta contract in the `get_observation` description.

## Medium

### F-03 - Actionable slices without an enabling tool

- **Evidence:** `Observation.pendingInputs` (`observe.ts:2377-2383`) and
  `cashFlow` (2370-2376) carry no `enablingTool`; `tax` (2848-2855),
  `carryover` (3055-3076) and `reviewBacklog` (3934-3941) likewise. Only the
  critical cash-flow alert names `project_cash_flow`
  (`observe-views.ts:4653-4663`).
- **Impact:** the agent sees a pending seed order, a payable wall or tax due
  without the tool that can act on it (`get_input_market`/`cancel_input_order`,
  `project_cash_flow`, `pay_estimated_tax`/`file_tax_return`,
  `activate_work_order` all exist).
- **Fix:** add `enablingTool` to each row/slice through
  `validateRegisteredToolReference`, as the coop and manure slices already do
  (`observe.ts:3239-3266,3845-3866`).

### F-04 - `domains`/`capabilities` are a closed legacy list

- **Evidence:** `engine/active-domains.ts#activeDomains:11-35` knows only
  farm/livestock/apiary/bees/machinery/storage/manure/aquaculture;
  `domainCapabilityMap:49-107` covers seven entries.
- **Impact:** active seams with live observation slices (`coop`, `info`,
  `marketReport`, `diversified`, `reputation`, `neighbours`, `valueAdded`,
  `postharvest`, `water`, `climate`) never appear in `domains`
  (`observe.ts:3668-3669`), so an agent reading it as complete is misled.
- **Fix:** derive the list from the same seams the slices read (or rename the
  field to `legacyDomains` and document it); extend the capability map per
  extended system.

### F-05 - Tail projections computed but never observed

- **Evidence:** `observe-views.ts#buildObservationTail` returns
  `speciesChoreView` (5167-5170), `labourComplianceView` (5171) and
  `labourReserveView` (5172). `buildObservation` destructures the tail at
  `observe.ts:3394-3424` and never reads them; `Observation`
  (`observe.ts:2256-2883`) has no matching fields.
- **Impact:** dead work on every observation build; the detailed chore,
  labour-compliance and labour-reserve views are unreachable from the
  observation (alerts cover only the due subset).
- **Fix:** either add the three fields to `Observation` (and include them in
  the prompt trimming policy) or delete the projections from the tail.

### F-06 - Observation cache key omits projected transcript fields

- **Evidence:** `observe.ts#observationCacheKey:706-733` hashes
  `tick:round:errorCode:toolCalls`; `TranscriptObservation:1798-1805` also has
  `phase` and `promptFingerprint`, and `observe-views.ts:4615-4625` copies the
  full entry into `activity.transcript`.
- **Impact:** two caller-supplied transcripts that differ only in `phase` or
  `promptFingerprint` reuse the first cached view; the doc claim of "full
  transcript entries" (`runner-internals.md:93`) is not met.
- **Fix:** include `phase` and `promptFingerprint` in the per-entry key string,
  or key on `canonicalHash(transcript)`.

### F-07 - Prompt body cache keys on lengths and omits rounds

- **Evidence:** `providers/prompt.ts` lines 483-484 and 589-605. The cached
  body is the serialized observation, which contains `rounds`
  (`observe.ts:3678`), `navCents` and every non-transcript slice.
- **Impact:** a round that consumes budget without a new transcript entry
  (no-tool-call response, reflection) can serve a stale body with the previous
  round's budget; `navCents` is protected only by state identity.
- **Fix:** add `rounds` (and `navCents`) to the key, or always key on
  `canonicalHash(observationForPrompt)` when caching the body.

### F-11 - Readiness reason codes are not the accepted care-task ids

- **Evidence:** `engine/care.ts#careStatus:402-452` emits `pen_cleaning_due`,
  `feed_reserve_empty`, `water_reserve_empty`; `CARE_TASKS:15-33` (accepted by
  `husbandry_task`, `tools/registry/animal-care.ts:344`) contains
  `pen_cleaning`, `feed`, `water` and no `*_due`/`*_empty` ids.
- **Impact:** an agent that passes the readiness reason as `task` gets a
  validation error; no mapping is published.
- **Fix:** emit care-task ids in `due`, or add a published
  `reason -> task` map in `HerdCareObservation`.

### F-12 - Blocked-capability alternatives are dead fields

- **Evidence:** `HerdCareObservation.blockedCapabilities/alternatives`
  (`observe.ts:1644-1647`) and `CrewReadinessObservation`'s pair
  (`observe.ts:1520-1522`) have no writer in `src/` (only the owner slice at
  line 2831 is populated). The herd/crew mappings
  (`observe-views.ts:4054-4122,4135-4180`) never set them.
- **Impact:** when a capability is blocked (injury, no parlor, no water
  system), readiness names no usable alternative.
- **Fix:** populate from the existing handler blockers
  (`operatorBlocker`, `blockedHauls`, prerequisite data) or remove the fields.

### F-14 - Obligation due date disagrees between cash flow and deadlines

- **Evidence:** `ObligationState` has only `dueDay`
  (`state/finance-state.ts:53-58`). `upcomingObligationItems` rolls past days
  into next year (`obligations-night.ts:127-142`); `obligationDeadline` pins
  the current year (`observe-alerts.ts:272-287`).
- **Impact:** near year end the same obligation is "due next year" in
  `cashFlow` and "hundreds of days overdue" in `deadlines`.
- **Fix:** give obligations an explicit year (or use one shared rollover helper
  in both projections).

### F-15 - Overdue payables are excluded from the payable wall

- **Evidence:** `upcomingObligationItems`'s `push` rejects ordinals before
  `start` (`obligations-night.ts:75-88`), while overdue term loans, payroll and
  `mandatoryPaymentFailure` are passed with `overdue: true`
  (143-163, 89-115, 240-254). `overdueCents` sums only surviving items
  (255-257), so it is structurally zero; `critical` uses `totalCents` only.
- **Impact:** the most urgent payables are invisible to `cashFlow.overdueCents`
  and do not raise `cashFlow.critical`.
- **Fix:** always include items with `overdue: true` (clamp their ordinal to
  `start`) or compute `overdueCents` from the full payable set before the
  horizon filter; count overdue amounts in `critical`.

## Low

### F-08 - Opportunities with an invalid tool are silently dropped

- **Evidence:** `observe.ts:3641-3655` and
  `profit-opportunities.ts:1050-1060` both `flatMap` and return `[]` on failed
  validation.
- **Impact:** a lever vanishes with no notice, contrary to the normalise-
  every-hint contract (`tools.md#Tool contracts and perception`).
- **Fix:** keep the row with a safe fallback enabling tool, or emit a
  `PROFIT_LEVER_UNRESOLVED` notice naming the lever id.

### F-09 - Obligation deadline hint is published without an `ok` gate

- **Evidence:** `observe-alerts.ts:272-287` reads
  `validateRegisteredToolReference('get_upcoming_obligations').tool` directly;
  the failure union still carries `tool`
  (`enabling-tool-integrity.ts:16-28`). `namedDeadlines`'s `push` gates on
  `enabling?.ok === true` (526-546).
- **Impact:** a future rename would advertise a phantom tool.
- **Fix:** mirror the `push` gate.

### F-10 - `get_observation` arguments are undiscoverable

- **Evidence:** the description is one line and there is no `inputSchema`
  (`tools/registry/observe.ts:315-350`), while `mode` is read at
  `dispatcher.ts:977` and `includeProvenanceGapReport` at
  `registry/observe.ts:321-327`.
- **Impact:** an agent cannot discover delta mode or the provenance report.
- **Fix:** declare an `inputSchema` with `mode` and
  `includeProvenanceGapReport` and describe them.

### F-13 - One aggregate due day, no per-reason detail

- **Evidence:** `HerdCareObservation.due` is a reason list plus a single
  `dueDay`/`dueYearIndex` (`observe.ts:1627-1647`), computed as the minimum over
  all reasons (`observe.ts:3175-3226`); `careStatus` computes per-reason last-
  done days (`care.ts:402-452`) but only `beddingAgeDays` is projected.
- **Impact:** the agent cannot tell which reason is due when.
- **Fix:** project `lastFedDays`, `lastWaterDays`, `lastVetDays`,
  `lastInspectionDays` and a per-reason due list.

## Verified negatives (suspicions that did not reproduce)

- Readiness, `pendingInputs` and `cashFlow` **do** reach `Observation`
  (`observe.ts:3921-3930,3690-3691`); the prompt's headline seam is not
  reproduced for those three.
- The documented opportunity count is accurate: `tools.md:31` says "up to
  eight", and `MAX_OBSERVED_OPPORTUNITIES = 8` (`observe.ts:102`). The
  suspected "doc says four" mismatch does not exist in this tree.
- `cachedObservation` evicts FIFO at 16 and is identity-keyed exactly as
  `runner-internals.md:93` describes (except F-06).
