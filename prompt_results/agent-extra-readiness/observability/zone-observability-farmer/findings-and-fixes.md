# Findings and fixes — zone-observability farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. No Critical findings. Probe outputs are summarized in [README.md](README.md).

---

## F1 — High: zoned plant books an out-of-range `populationFactor`; realism zone commit throws and aborts the season while standard settles

**File/symbol:** `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder:997-1003` — `targetUnits = seedRate.quantity * bookedAcres; popFactor = Math.min(1, seedUnits / targetUnits)`; the tool accepts any positive `seedUnits` and stores `popFactor` as `effectData.populationFactor`. The engine rejects values below 0.2 at `src/farmbench/engine/crop-zones.ts#validateZonePlant:345-353`, and `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:210` **throws** on that rejection.

**Live-caller chain:** `plant_field` tool → `createPlantingWorkOrder` (work order `effectData.populationFactor`) → `src/farmbench/engine/scheduler/index.ts#runScheduler:472` → `applyZoneDECommit` → `plantZone` (crop-zones.ts:400) → `throw`, which propagates through `runTick` → `facade.ts#endPhase` → `advanceSessionPhase`. The `standard` branch routes the same order through `crop-completion.ts#applyCropWorkOrderCompletion` instead and does not throw.

**`--seed 1` probe:** `plant_field {field_id:'F-001', crop:'corn', seed_units:100, zoneId:'Z-01', zoneAcres:40}` → `ok:true`, `code:OK`, `effectData.populationFactor: 0.00007462686567164179` (catalog corn seed rate ≈33.5k seeds/acre × 40 acres). With 12 phase advances: **standard** `settled=true`, `woStatus=complete`; **realism_v1** crashes with `zone commit failed for order WO-001 zone Z-01 (plant): VALIDATION_ERROR: populationFactor must be within 0.2..1.5`, leaving `woStatus=active` and aborting the tick. Contrast with `seed_units:1340400` → `populationFactor:1` → order completes and emits `ZONE_COMPLETE:WO-001:Z-01`.

**Impact:** a single plausible tool call ends a realism 365-day year early and leaves an unrecoverable active order. This is the only zone alert a normal play-through produced, so the realism path is both fragile and, when it works, the sole source of zone evidence.

**Fix:** (1) in `createPlantingWorkOrder`, reject `popFactor < 0.2` (or `>1.5`) before booking seed cost, with `VALIDATION_ERROR` naming `seedRate.quantity * bookedAcres` as the expected scale; (2) make `applyZoneDECommit` catch `plantZone` validation failures and settle the order as `failed` with a notice instead of throwing out of `runTick`, matching standard behavior; (3) surface `populationWarning` (already computed at registry-work-order-planting.ts:316-321) in the `plant_field` result with an `enablingTool` hint.

---

## F2 — High: `createSession` mutates standard `FarmRun.state`, breaking byte-identical standard runs and immutable state

**File/symbol:** `src/farmbench/runner/dispatcher.ts#createSession:360-381`, specifically lines 366-377: when `run.state.extendedSystems?.marketRhythm` is absent, it assigns `{ marketRhythm: { appliedReports: [] } }` directly onto `run.state` (or its `extendedSystems` object).

**Live-caller chain:** every agent/provider/dispatcher path calls `createSession` (`runner/dispatcher.ts`, `season/attempt.ts`, `cli/commands/play.ts`), so the mutated state — not the raw `createRun` state — is what `buildObservation`, `facade.ts#snapshot`, scoring, and persistence consume. `lat.md/design-decisions.md#Immutable state` says `snapshot` caches by state identity and state "spreads into new objects instead of mutating."

**`--seed 1` probe:** `canonicalHash(run.state)` changed `7952f8bec1… → fb1aed98…` and `canonicalHash(buildObservation(run.state, {}))` changed `1ac449a0… → 6f4f0771…` solely from calling `createSession(run)` (no tool invocation). The diff is exactly the added `extendedSystems.marketRhythm` seam. A separate check confirmed `canonicalHash(buildObservation(state)) === canonicalHash(buildObservation(strippedState))` when realism keys are removed from the *same* state, so the perturbation is session initialization, not the realism module.

**Impact:** `README.md:14` and `lat.md/architecture.md#Rulesets and comparability` promise standard runs are bit-identical; in practice the agent-facing standard observation depends on whether a session was created. State-identity caching in `facade.ts#snapshot` is also invalidated by an in-place write.

**Fix:** derive the `marketRhythm` default without mutating the input — either clone `run.state` (`{...run.state, extendedSystems: {...(run.state.extendedSystems ?? {}), marketRhythm: {appliedReports: []}}}`) and return a session bound to the clone, or move the default to a read-time fallback at the market-rhythm consumer. Add a regression asserting `canonicalHash(run.state)` is unchanged across `createSession`.

---

## F3 — Medium: `zoneBriefingAlerts` flattens the structured cause chain into a message string

**File/symbol:** `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts:36-48` builds `message: [${type}] ${message} Cause: ${causeChain.join(' <- ')}` and returns an `AlertObservation` with no `causeChain` field. The structured source is `src/farmbench/engine/zone-observability.ts#ZoneAlert:406-417` (`causeChain: readonly string[]`).

**Live-caller chain:** `buildZoneAlerts` (zone-observability.ts:420) → `zoneBriefingAlerts` (zone-observation.ts:37) → `src/farmbench/engine/observe.ts#buildObservation:935` → `allAlerts:936-973` → `Observation.alerts:1338`. The parallel structured path is `observability.ts#getZoneAlerts:898-901`, which returns `ZoneAlert.rows` directly.

**`--seed 1` probe:** the stressed-state observation alert message is `[ZONE_STRESS_ALERT] Zone Z-01 on F-001 stressed (pest 0.8, disease 0.2, spray 0). Cause: zone Z-01 stress max=80% <- no zone scout on record; field scouting age applies <- sensor noise preserved; only sensor-covered zones tighten reads` — the three links survive but only as text; the observation alert object has no `causeChain`. `get_zone_alerts` returns the same alert with `causeChain` as an array.

**Impact:** a text-only agent reading its main observation must parse a free-text separator; a tool-calling agent must spend a separate round to get structured links. The two surfaces disagree on shape.

**Fix:** add `causeChain?: readonly string[]` to `AlertObservation` and populate it in `zoneBriefingAlerts`; keep `message` for backward compatibility. Document the advisory-only nature of cause chains in `lat.md/tools.md#Observations`.

---

## F4 — Medium: a no-action 365-day realism year emits zero zone alerts — the mechanic is cosmetic in normal play

**File/symbol:** `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:420-548` only derives alerts from `workOrder.zoneProgress`, `zone.pestLevel/diseaseLevel/sprayDamage`, `cohort.healthPct`, and `individual` treatment/withdrawal — none of which a passive realism tick populates. `src/farmbench/engine/crop-zones.ts#advanceAllZones` and the spatial grid tick advance zone crops/rasters but write none of those alert fields.

**Live-caller chain:** `buildObservation:935 → zoneBriefingAlerts → allAlerts:1338` and `criticalWakeAlerts → phase-controller.ts:74 / phase-advance.ts:282,324 / clock.ts:74` and `quietDayHint → dispatcher.ts:1414 / clock.ts:101`. All consumers receive an empty list in a passive year.

**`--seed 1` probe:** a full realism_v1 year via `advanceSessionPhase` reached `ticks: 1460` with `F-001:Z-01` intact, but 37 sampled observations gave `zoneAlertObs=0`, `ZONE_COMPLETE=0`, `ZONE_STRESS=0`, `PEN_HEALTH=0`, `WITHDRAWAL=0`, `workOrders=0`. Standard was identical.

**Impact:** "additive zone observability" is structurally present but not observable unless the agent injects zone work or stress; the agent has no zone signal to act on during an ordinary season.

**Fix:** derive at least one zone alert from realism truth a normal year populates (e.g. `gridMoistureMean` deficit, zone `yieldPotentialPct` below field mean, or zone stand GDD lag), returning `[]` when `field.zones` is absent; or wire `advancePestPressure`/spatial spray-health to write the existing `zone.pestLevel`/`sprayDamage` fields.

---

## F5 — Medium: briefing severity token (`high`) does not match the wake system's `critical`

**File/symbol:** `zone-observation.ts#zoneBriefingAlerts:41-46` maps `critical → high`, `warn → medium`, `info → low`. `zone-observation.ts#criticalWakeAlerts:58-65` and `#shouldWakeEarlyForAlerts:72-83` filter on `alert.severity === 'critical'`, and `runner/phase-controller.ts#criticalAlertIds:74` consumes the raw `ZoneAlert`.

**Live-caller chain:** `ZoneAlert` splits into two consumers — `zoneBriefingAlerts → Observation.alerts` (token `high`) and `criticalWakeAlerts → sleep/phase wake logic` (token `critical`). A critical zone stress alert is `high` in the observation and `critical` in the wake check.

**`--seed 1` probe:** `ZONE_STRESS_ALERT:F-001:Z-01` with `severity: critical` from `buildZoneAlerts` appeared in the observation with `BRIEF high`, while `criticalWakeAlerts(stressedState)` contained the same id. An agent branching on `observation.alerts[].severity === 'critical'` would never fire.

**Impact:** multi-day sleep interruption and observation-driven decisions use different vocabularies for the same alert.

**Fix:** preserve the original `ZoneAlert.severity` as a separate field (e.g. `zoneSeverity`) on `AlertObservation`, or align the wake predicate to accept `high` from the briefing path. Add a shared `zoneSeverityRank` helper used by both.

---

## F6 — Medium: `get_nav_breakdown` applies one cursor/limit to three independent sections

**File/symbol:** `src/farmbench/tools/registry/observability.ts#getNavBreakdown:811-866` calls `paginate(zoneGrowingLines(state).lines, cursor, limit)`, `paginate(lotNavLines(state).lines, cursor, limit)`, and `paginate(nav.headLines, cursor, limit)` with the **same** cursor/limit, then returns three independent `nextCursor` values.

**Live-caller chain:** `get_nav_breakdown` tool → `zoneGrowingLines` / `lotNavLines` / `livestockNavLines` (`zone-observability.ts:135,261,302`) — all live, all paged by the same offset. `section` only selects which arrays are populated; it does not give a separate offset.

**`--seed 1` probe / code evidence:** with `section: 'all'`, a 60-line zone section and a 3-line lot section at `cursor: 25` return zone lines 25–49 but an empty lot page with `lotsNextCursor: null`, even though lots were never paged. The agent cannot complete the zone walk without mis-paging the other sections.

**Impact:** the one NAV read that exposes per-zone value lines cannot be cursor-walked section-by-section, weakening the "paged spatial read" guarantee for NAV.

**Fix:** accept `zonesCursor`, `lotsCursor`, `headsCursor` (or a `section` plus per-section `cursor`) and page only the selected section; keep a single `nextCursor` in the response for that section.

---

## F7 — Low: `paginate` silently clamps/rebases instead of validating

**File/symbol:** `src/farmbench/engine/zone-observability.ts#paginate:37-58` converts an invalid cursor to `0` (`:42`) and clamps any positive limit to `OBS_PAGE_MAX` via `Math.min` (`:43-46`), while the separate `#pagingError:61-78` performs the actual validation. No tool calls `paginate` without first calling `pagingError`, but the exported pure helper itself has no guard.

**`--seed 1` probe:** `paginate(rows60, 0, 100).limit === 25`, `paginate(rows60, -5, 3).rows[0] === 'cell-00'`, `paginate(rows60, '25', 3).rows[0] === 'cell-00'`. Tool boundary correctly rejects the same inputs (`BATCH_TOO_LARGE` / `VALIDATION_ERROR`), so this is defense-in-depth only.

**Fix:** have `paginate` call `pagingError` internally (return an error or throw) so the invariant holds for any caller; keep the tool-level `pagingError` for structured result codes.

---

## F8 — Low: zone tools are ungated in standard and the observation never states the fidelity mode

**File/symbol:** `observability.ts#observabilityToolEntries:1238-1249` entries are `phase: '*'` with no ruleset/state availability predicate; `src/farmbench/engine/observe.ts#buildObservation:667-1347` publishes no `rulesetId`/`fidelity` field.

**Live-caller chain:** `tools/registry.ts#TOOL_REGISTRY` → `availableToolsForState` / `providerVisibleTools` → provider prompt; `buildObservation → Observation`. In a `standard` run, `get_zone_detail {zoneId:'Z-01'}` returns `ZONE_NOT_FOUND` and `get_zone_alerts` returns `total: 0`, but nothing explains why.

**`--seed 1` probe:** both rulesets expose all nine zone tools; standard `zoneBriefingAlerts = []`, `field.zones` absent. Observation keys contain no ruleset/fidelity indicator.

**Impact:** orientation cost only — an agent may waste rounds probing zone tools in a standard run.

**Fix:** add a state-availability predicate to zone-only entries, or add `fidelity: { rulesetId, zones: <count>, grid: <bool> }` to `buildObservation` so empty reads are self-explanatory.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Zoned plant books out-of-range `populationFactor`; realism zone commit throws and aborts the season while standard settles |
| F2 | High | `createSession` mutates standard state; hash/observation change with no tool call |
| F3 | Medium | `zoneBriefingAlerts` flattens structured `causeChain` into a message string |
| F4 | Medium | No-action 365-day realism year emits zero zone alerts (mechanic cosmetic in normal play) |
| F5 | Medium | Briefing severity `high` vs wake-system `critical` token mismatch |
| F6 | Medium | `get_nav_breakdown` shares one cursor across zones/lots/heads sections |
| F7 | Low | `paginate` silently clamps/rebases instead of validating cursor/limit |
| F8 | Low | Zone tools ungated in standard; observation omits fidelity mode |
