# Findings and fixes

Severity-ranked findings for the fidelity-level audit. Counts: **Critical 0 · High 4 · Medium 9 · Low 4** (17 total).

Evidence convention: every finding cites a file/symbol pair plus its live-caller chain. No tests or simulations were run (runner brief); the fixed-seed probe in the prompt was replaced by static caller chains.

---

## High

### FB-01 — Delayed fidelity leaks current-day records through root-array read tools

**Stage:** 5. **Evidence:** `src/farmbench/runner/observability.ts#applyAgentObservability` → `#projectValue` filters arrays only when the enclosing key is in `#CURRENT_DAY_KEYS` (`notices`, `postings`, `events`, `transcript`, `activity`). At the root of a payload the key is `'root'`. `src/farmbench/tools/registry/observe.ts#observeToolEntries` returns bare arrays for `get_notices`, `get_fields`, `get_work_orders` and `get_inventory` via `#optionalPage`, so under `delayed` an agent can read today's notices from `get_notices` even though `get_observation` correctly hides them.

**Live-caller chain:** `invokeTool` (`runner/dispatcher.ts`) → `invokeToolDispatch` → `invokeToolCore` → `tool.invoke` (`observeToolEntries`) → `observationWithSessionContext` (`runner/dispatcher-transcript.ts`) → `applyAgentObservability` → `projectValue`.

**Impact:** the delayed guarantee is trivially bypassable and the same record is withheld on one surface and shown on another. Object-wrapped lists (`{items: […]}`) have the same hole because recursion only descends into `CURRENT_DAY_KEYS` values.

**Fix:** in `projectValue`, apply a date-based predicate to every record at every depth instead of keying on property names: compute the record's absolute day from `yearIndex`/`day` (defaulting a missing year only when the record has an explicit date) and drop it when it is later than the session's current absolute day. Keep `CURRENT_DAY_KEYS` as a fast path only. Add the current absolute day to `ProjectionContext` and a regression test that a today-dated notice under `get_notices` is absent at `delayed`.

### FB-02 — Missing fidelity is bypassed by root-array reads and desyncs totals on paged reads

**Stage:** 6. **Evidence:** `observability.ts#applyAgentObservability` → `projectValue` filters arrays only when the leaf key is in `#MISSING_RECORD_KEYS`; a root array has leaf `'root'`. Paged payloads from `observe.ts#optionalPage` are `{items, total, nextCursor, limit}`: `items` is filtered but `total`/`nextCursor` are not, and the root note states "sibling totals remain as originally reported".

**Live-caller chain:** as FB-01.

**Impact:** `get_fields`/`get_notices`/`get_work_orders`/`get_inventory` (unpaged) show every record under `missing`; paged reads claim more rows than they return. The documented "20% chance per id" is only true for a subset of payload shapes.

**Fix:** reconcile each filtered container after omission (`total = projected.length`, recompute `nextCursor`) or return an explicit `{items, omittedIds, totalBefore}` envelope; apply the same per-entity draw to root arrays by giving them a stable key; alternatively scope `missing` to the canonical observation and document that dedicated reads are unaffected. Add a test for `get_fields` both paged and unpaged at `missing`.

### FB-03 — Missing omission is keyed by tick, so records flicker every phase

**Stage:** 6. **Evidence:** `observability.ts#withoutRecord` hashes `${baseKey}:missing:${level}:${record.id}` where `baseKey` starts from `#observationKey`, which includes `observation.tick` (year, run day, phase, tick).

**Live-caller chain:** `runProviderDay` → `buildDayPrompt` → `applyObservability` → `observationKey` → `withoutRecord`; and `invokeTool` → … → `observationWithSessionContext` → `applyObservability`.

**Impact:** at 20% per tick, a record survives all 1,460 ticks of a year with probability `0.8^1460 ≈ 0`; at any moment the view is a random subset that changes four times a day. Planning against a flickering field/herd/order list is impossible, and the docs' "per id" wording is false.

**Fix:** derive the omission key from `seed + level + record.id` only (optionally plus `day` for a daily dropout), never from tick/phase. Cache the omitted-id set per day if the draw is daily.

### FB-04 — No executed evidence that fidelity is view-only; the named probe is a stub

**Stage:** 8. **Evidence:** `src/farmbench/validity/exploits.ts#observabilityNeutralityCheck` only sums the caller-supplied booleans `hiddenStateVisible` and `stateChangedByObservation`; `#runAdvancedSystemsExploitChecks` defaults both to `false`; the only production caller `#collectDominanceEvidence` passes only `option`. No reference artifact or test runs the same seed under two levels and compares state hashes or NAV (`docs/reference/scripted-year-baseline.json` has zero `observability` occurrences).

**Live-caller chain:** `collectDominanceEvidence` → `runAdvancedSystemsExploitChecks` → `observabilityNeutralityCheck`; `collectExploitSuiteEvidence` → `runAdvancedSystemsExploitChecks`.

**Impact:** the V6 "observability-state-neutrality" row passes without exercising the transform, so the four-level taxonomy is unverified despite being a scored benchmark dimension.

**Fix:** replace the stub with an executed probe: create a fixed-seed run, run a deterministic call script under each of the four levels through `createSession`/`invokeTool`, and compare `snapshot(run).stateHash`, NAV and ledger totals; feed the real booleans (or a typed result) into the check. Publish a small committed reference artifact (e.g. `docs/reference/observability-baseline.json`) and verify it from a script, so the claim has an artifact, not prose.

---

## Medium

### FB-05 — `missing` cannot be represented in sealed result provenance

**Stage:** 8. **Evidence:** `src/farmbench/runner/results.ts#ResultProvenanceSchema` restricts `observability` to `full|noisy|delayed`; `src/farmbench/season/attempt.ts#buildAttemptProvenance` omits the field when `dayOptions.observability === 'missing'`, while `#attemptRunConfigIdentity` keeps it and `modelSettings` embeds it.

**Live-caller chain:** `executeAttemptInner` → `buildAttemptProvenance` → `buildResultProvenance` → `ResultProvenanceSchema`; `orchestrateSeason` → `attemptRunConfigIdentity` → `AttemptManifest.runConfigIdentity`.

**Impact:** a scored `missing` attempt's card reads as if no fidelity reduction happened; only a nested JSON string records it. Grouping/audit by fidelity is unreliable, and consumers that default absent to `full` mislabel the run. The identity hash is no help either: `attemptRunConfigIdentity` excludes `missing` from `resolveRunConfig`, so `rulesHash` is identical to a full-fidelity run and only the separate `observability` string (which leaderboard identity does not consume) distinguishes them.

**Fix:** widen the union in `ResultProvenanceSchema` to four levels (and in any downstream validators), then remove the `missing` exclusion in `attempt.ts`. Recompute the provenance fingerprint and update the schema-version note if required.

### FB-06 — Explicit observability labels are lost in persisted scripted-run manifests

**Stage:** 8. **Evidence:** `src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState` stores labels on a non-enumerable property (`STATE_PROVENANCE_KEY`). `src/farmbench/runner/market-rhythm.ts#enableMarketRhythm` returns a spread copy at `createSession`, and every immutable state update spreads again, so the property disappears. `src/farmbench/persistence/run-manifest.ts#writeRunManifest` then calls `#runProvenanceFromState`, which falls back to `runConfig.observability` (three-level, usually `full`).

**Live-caller chain:** `runRunCommand` (`cli/commands/run.ts`) → `runScriptedFarmYears({observability})` → `createScriptedFarmSession` → `createSession`; `persistScoredRun` → `writeRunManifest` → `runProvenanceFromState` → `runProvenanceFromConfig`.

**Impact:** `farmbench run --driver scripted_farm_year --observability noisy|delayed|missing` executes the session at the requested level but persists a manifest labelled `full`. The in-memory CLI result is correct; the durable evidence is not.

**Fix:** do not rely on a non-enumerable seam surviving immutable updates. Pass the resolved labels explicitly to `writeRunManifest`/`persistScoredRun`, or persist the three-level label into `runConfig` (and `missing` into an explicit manifest field). Add a regression test that a scripted run with `--observability delayed` writes `observabilityLevel: 'delayed'`.

### FB-07 — Catalog/run-config fidelity knobs have no consumer

**Stage:** 2 (affects 4–6). **Evidence:** `src/farmbench/engine/run-config.ts#resolveRunConfig` resolves `noisePct`, `delayHours`, `missingRecordPct`, `ambiguousAlertPct` from `catalog/data/run-modes/modes.json` and `#applyRunConfigToState` persists them; `engine/state/invariants-advanced-systems.ts#assertRunConfig` validates them. A grep over `src/` shows no other reader. `runner/observability.ts#applyObservability` hard-codes its own bands (8% water, 3% GDD, 3 health points, 1 °C, 5% feed), a 20% missing rate and a 50% ambiguity roll, applies no noise/missing/ambiguity at `delayed`, and has no catalog row for the four-level `missing` level.

**Live-caller chain:** `createRun` (`engine/facade.ts`) → `resolveRunConfig` → `applyRunConfigToState` → `state.runConfig`; `createSession` (`runner/dispatcher.ts`) reads only `runConfig.observability`.

**Impact:** the published observability knobs are decorative; hard/stress difficulties and catalog edits cannot change the perturbation magnitudes, and the implemented `delayed` behaviour contradicts the catalog (5% noise, 24 h delay, 10% missing, 25% ambiguity).

**Fix:** add the four knobs to `ObservabilityOptions`, thread them from `createSession`/`buildDayPrompt` out of `runConfig`, and use them in `applyObservability`/`applyAgentObservability` (with a documented default for `missing`). Otherwise delete the fields from `RunConfigState`, `modes.json` and the invariant, and update the docs.

### FB-08 — Missing fidelity leaves dependent counts and derived fields stale

**Stage:** 6. **Evidence:** `observability.ts#applyObservability` missing branch rewrites only `fieldCount`, `workOrderIds`, `workOrderCount` and `noticeCount`. In the same payload: `capacity` is computed from unfiltered work orders (`engine/observe-views.ts`, lines 5323–5336), `actionableNotices`/`noticesDropped` describe the unfiltered notice list (lines 5234, 6036–6038), `advisoryProjection.fieldIds`/`herdIds` list all ids (`engine/observe.ts` buildObservation), and `readiness.herdCare`, `speciesChoreView`, `parlourCrew`, `poultryNextActions`, `alerts` and `deadlines` can reference dropped records.

**Live-caller chain:** `runProviderDay` → `buildDayPrompt` → `applyObservability`; `invokeTool` → … → `observationWithSessionContext` → `applyObservability`.

**Impact:** the view contradicts itself: a capacity badge for orders the agent cannot see, herd-care rows for absent herds, deadlines for absent orders, and a `noticeCount` that no longer equals total notices (it is now the capped-slice length) while `noticesDropped` is unchanged. Independent per-record draws also break field↔order referential integrity. Because `providers/prompt.ts#visibleToolNames` ranks enabling tools from the projected observation, a dropped actionable notice can push its enabling tool out of the 200-name text slice (native schemas still carry it).

**Fix:** derive every dependent field from the filtered view (or label it with the unfiltered value plus `omittedIds`): recompute `capacity`, `actionableNotices`, `readiness`, `speciesChoreView`, `parlourCrew`; filter `advisoryProjection` id lists; keep the original `noticeCount` and add `noticesShown`. Drop correlated records together (field + its orders + its alerts) or disclose the omission set.

### FB-09 — Noisy fidelity creates contradictory copies of the same quantity

**Stage:** 4. **Evidence:** `observability.ts#transformHerds` changes top-level `healthPct`/`feedReserveKg` but spreads `detail` unchanged; `detail` was built from the unperturbed herd by `engine/observe.ts#buildObservation` → `engine/observe-views.ts#herdDetailView`. `#transformFields` changes `soilWaterMm`/`gddAccrued`/`soilTemperatureC` at field level but leaves `field.zones[]` untouched. `soilTemperatureC` (±1 °C) and `feedReserveKg` (±5%) are not in the providers.md contract.

**Live-caller chain:** `runProviderDay` → `buildDayPrompt` → `applyObservability` → `transformFields`/`transformHerds`.

**Impact:** an agent comparing aggregate to detail sees two different values for one quantity and cannot tell which is authoritative; the extra bands are undisclosed.

**Fix:** perturb the source record before deriving nested views (apply the noisy transform inside the observation builder is not view-only-friendly; alternatively make `transformHerds` rewrite `detail.healthPct`/`detail.feedReserveKg` from the perturbed values and `transformFields` rewrite zone copies with the same draw). Document every perturbed band in `providers.md` or remove the temperature/feed perturbations.

### FB-10 — Delta mode is computed after projection, so noise appears as change

**Stage:** 4. **Evidence:** `runner/dispatcher-transcript.ts#observationWithSessionContext` computes `observationDelta(previousProjected, projected)` after `applyObservability`, and stores the projected view in `LAST_PROJECTED_OBSERVATION`.

**Live-caller chain:** `invokeTool` → `invokeToolDispatch` → `observationWithSessionContext` → `applyObservability` → `observationDelta`.

**Impact:** under `noisy`, every perturbed field/herd is reported as changed each phase (the noise key includes the tick) even when state is unchanged; under `missing`, omissions appear as `removedIds` and inflate `noticeCountDelta`; a real small change can be masked by opposite noise. Delta mode's token-saving purpose is defeated and fidelity artifacts are indistinguishable from world changes.

**Fix:** keep the raw observation as the delta baseline, compute `observationDelta` on raw views, and project the delta (or tag each change with `fidelity: 'projected'`). Add a test that a no-op tick under `noisy` yields an empty delta.

### FB-11 — `get_observation({mode:'delta'})` is rejected by the published schema

**Stage:** 1. **Evidence:** `mode` is in `tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`, but `tools/registry.ts#fallbackInputSchema` narrows read tools through `#readToolArgKeys`, which keeps only `#READ_ARG_ALLOWLIST` and ids named in the description; `mode` is in neither. For read tools `validationInputSchema` is `aliasExpandedSchema(inputSchema)` (closed, `additionalProperties:false`), so `runner/tool-validation.ts#validateToolArgs` rejects `{mode:'delta'}` before `dispatcher-transcript.ts#observationModeFromArgs` reads it. `includeProvenanceGapReport` (read by `tools/registry/observe.ts#observeToolEntries`) is similarly unreachable and is never supplied by the dispatcher context.

**Live-caller chain:** `invokeTool` → `invokeToolCore` → `validateToolArgs` → `tool.validationInputSchema` (built by `fallbackInputSchema`/`readToolArgKeys`).

**Impact:** the documented delta sub-feature and the provenance-gap opt-in cannot be used by a schema-following agent.

**Fix:** add `mode` to `READ_ARG_ALLOWLIST` or give `get_observation` a hand-written `inputSchema` with `mode: {enum:['full','delta']}`; record `mode`/`includeProvenanceGapReport` in the handler argument surface; wire or remove the provenance-gap argument.

### FB-12 — `playBriefing` applies the generic payload projection to the canonical observation

**Stage:** 2. **Evidence:** `runner/play.ts#playBriefing` calls `applyAgentObservability(buildObservation(state), …)`, while the dispatcher applies `applyObservability` to the canonical observation (`dispatcher-transcript.ts`). `startPlayDay` creates the session with the level, so `invokeTool` and the briefing use different transforms.

**Live-caller chain:** `runPlayCommand` (`cli/commands/play.ts`) → `runner/play.ts#startPlayDay` → `createSession`; `playBriefing` → `applyAgentObservability`.

**Impact:** under `delayed`, the briefing keeps all alerts (no expiry filter); under `missing`, it drops more record kinds without fixing counts; under `noisy`, it uses different noise keys and never adds the ambiguous alert. `farmbench play --observability <level>` shows a different farm than `get_observation` at the same level.

**Fix:** in `playBriefing`, call `applyObservability(observationSource, {level, seed})` for the canonical observation and reserve `applyAgentObservability` for arbitrary read payloads.

### FB-13 — Canonical delayed view keeps the current-day transcript and all non-expiring alerts

**Stage:** 5. **Evidence:** `observability.ts#applyObservability` delayed branch spreads `...observation.activity` and replaces only `postings`/`events`, so `activity.transcript` (injected in `dispatcher-transcript.ts` lines 83–90) survives. The alert filter keeps `expiresAtTick === undefined`, but most alerts have no expiry, contradicting providers.md's "keeps only expired alerts".

**Live-caller chain:** `runProviderDay` → `buildDayPrompt` → `applyObservability`; `invokeTool` → … → `observationWithSessionContext` → `applyObservability`.

**Impact:** a delayed view still discloses current-day activity and current alerts; the documented policy is not what runs.

**Fix:** strip `activity.transcript` in the delayed branch (as `CURRENT_DAY_KEYS` already does on the generic path), and either filter alerts strictly by expiry or update `providers.md` to state that persistent alerts remain visible.

---

## Low

### FB-14 — Date heuristics misfire in `withoutCurrentDay` / `isCurrentDayRecord`

**Stage:** 5. **Evidence:** `observability.ts#isCurrentDayRecord` returns true when `day === currentDay` and `yearIndex === undefined`, so a past-year record with the same day number is hidden; `#withoutCurrentDay` recurses only into values whose key is in `CURRENT_DAY_KEYS`, so current-day records under other container keys leak.

**Live-caller chain:** `invokeTool` → … → `observationWithSessionContext` → `applyAgentObservability` → `withoutCurrentDay` → `isCurrentDayRecord`.

**Impact:** delayed hides some genuinely old records and misses some current ones.

**Fix:** require an explicit year match when a year is available, never infer "current" from a bare day match, and recurse through ordinary container objects while filtering by record date.

### FB-15 — Published `reportKey` has no consumer

**Stage:** 8. **Evidence:** `observability.ts#observabilityReportKey` is called only by `applyObservability` to embed `observability.reportKey` in the view (non-full levels only). No result, manifest or evidence field carries it; grouping uses `observabilityLevel` (`runner/results.ts#ResultProvenanceSchema`, `season/attempt.ts`).

**Live-caller chain:** `applyObservability` → `observabilityReportKey`; `buildResultProvenance` does not read it.

**Impact:** the doc's claim that results can group by fidelity through the key is not realized; the key is agent-visible metadata only.

**Fix:** carry `reportKey` into result provenance/evidence (then FB-05/FB-06 also become simpler), or remove the grouping claim from the docs.

### FB-16 — `createRun({observability:'missing'} as any)` crashes instead of rejecting

**Stage:** 2. **Evidence:** `RunConfigState.observability` is `full|noisy|delayed` (`engine/state/advanced-systems-state.ts`), but `engine/run-config.ts#resolveRunConfig` does `FALLBACK_OBSERVABILITY[observability]` then reads `noise.noisePct`; the `missing` key is absent, producing a `TypeError`.

**Live-caller chain:** `createRun` (`engine/facade.ts`) → `resolveRunConfig`.

**Impact:** a direct JS/API caller gets an opaque crash rather than the documented level-set error. The CLI and season paths avoid it by passing `missing` only to `createSession`.

**Fix:** validate `observability` against `OBSERVABILITY_LEVELS` and throw `RangeError` with the valid set (or map `missing` to `full` for run config while stamping the session label separately).

### FB-17 — Root-array read results carry no observability metadata

**Stage:** 6. **Evidence:** `observability.ts#projectValue` array branch returns the projected array (lines 397–419) before the root metadata block (lines 461–476), so a projected root array has no `observability` note even when a level other than `full` is active.

**Live-caller chain:** `invokeTool` → … → `observationWithSessionContext` → `applyAgentObservability` → `projectValue`.

**Impact:** the agent cannot tell that a payload was projected; combined with FB-02 it cannot tell whether a list is complete.

**Fix:** return a metadata-carrying envelope for root arrays (`{items: […], observability: {level, notes}}`) or document that bare-array reads are never projected.
