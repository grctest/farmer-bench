# Findings and fixes — cross-domain alert fan-in

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain, a fixed-seed `--seed 1` dispatcher/prompt probe that produced the observed result, or both. Probe outputs are summarized in [README.md](README.md). "Derived" probes start from `createRun({seed:'1'})` with one stated synthetic addition (near-term obligation, low-severity event, or realism zone) and never edit source.

---

## F1 — Critical: the provider prompt trims alerts by the lowest-severity tail, dropping critical alerts

**File/symbol:** `src/farmbench/providers/prompt.ts#buildDayPrompt:320-326` — the `alerts` trim step returns `{ ...value, alerts: value.alerts.slice(-25) }`. Because `src/farmbench/engine/observe.ts#buildObservation:936-973` sorts high→low, `slice(-25)` keeps the **last** 25, i.e. the lowest-severity rows.

**Live-caller chain:** `src/farmbench/providers/session.ts#runProviderDay` → `src/farmbench/providers/prompt.ts#buildDayPrompt:190` → trim steps at `:312-326` → rendered `Observation:` line in the prompt; the window records `trimmedSections` (probe). `buildObservation` → `cachedObservation` (`observe.ts:89`) → `get_observation` tool (`tools/registry/observe.ts#observeToolEntries:251`) and the provider loop.

**`--seed 1` probe:** derived 42-alert state (2 `high`: a critical zone stress mapped to `high` at the head, the cash payable-wall at the tail; 40 `low`): `window.trimmedSections: ["alerts","events"]`, `overflow:true`, `estimatedChars:14849`; prompt showed 25 alerts, `promptHighCount:1`, and `zoneAlertInPrompt:false` — the critical zone alert was dropped while 24 low alerts survived. Duplicate-crowding probe: 31 raw alerts/2 unique ids → prompt 25 rows, all duplicates, critical zone absent.

**Impact:** the prompt's central guarantee — "a critical late-domain alert still appears" — fails exactly when the observation is large enough to need trimming, which is the normal case on a busy farm. `lat.md/providers.md#Fidelity and perturbation` promises trimming only changes what the model sees, but this changes *which severity* it sees.

**Fix:** (1) replace `slice(-25)` at `prompt.ts:325` with `slice(0,25)` so the severity-sorted head survives; (2) better, allocate slots by severity band (e.g. 2 critical/high, 8 medium, 15 low) and add `droppedAlertIds`/`truncatedCount` to `PromptWindow`; (3) add a regression test that a `critical`/`high` alert is present in `buildDayPrompt(...).prompt` when alert count > 25.

---

## F2 — High: the high-severity cash-flow alert is appended after the fan-in sort

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:1098-1107` creates `cashFlowAlerts` with `severity: 'high'`, but line 1338 returns `alerts: [...allAlerts, ...cashFlowAlerts]`. The `allAlerts` sort at `:970-973` therefore never sees it.

**Live-caller chain:** `upcomingObligationItems` (`finance/obligations-night.ts`) → `buildObservation:1072-1107` → returned `alerts` → `get_observation` tool and `buildDayPrompt`. `lat.md/finance.md#Obligations, tax, and bankruptcy` documents the same items feeding `Observation.cashFlow`.

**`--seed 1` probe:** derived payable-wall state (payables `14,054,000`c > cash `10,000,000`c) produced order `[ZONE_STRESS_ALERT(high), event:PROBE-LOW-A(low), event:PROBE-LOW-B(low), cash_flow:payable_wall(high)]` — the `high` alert at index 3 of 4. With a larger obligation the same inversion persisted.

**Impact:** a projected cash shortfall — the alert most likely to require same-day action — is rendered below routine lows, and in F1 it is the only high that survives the tail-cap (at the very bottom of the prompt).

**Fix:** include `cashFlowAlerts` in the `allAlerts` spread at `observe.ts:936-969` and apply one comparator to the final array, e.g. `alerts: [...allAlerts, ...cashFlowAlerts].sort(alertCompare)` with `alertCompare` shared by both sorts at `:920` and `:970`. Add a unit test asserting a `high` cash alert precedes a `low` event alert.

---

## F3 — High: `critical` zone labels collapse to `high`, so critical cannot outrank warnings by label

**File/symbol:** `src/farmbench/engine/zone-observability.ts#ZoneAlert:406-417` defines severities `'info'|'warn'|'critical'`; `buildZoneAlerts:465-478` emits `'critical'` at stress ≥ 0.7. `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts:36-48` maps `critical→'high'`, `warn→'medium'`, `info→'low'`. `src/farmbench/engine/observe.ts#alertPriority:2182-2187` has ranks only for `high/medium/low/undefined` because `AlertObservation.severity` is `EventState['severity']` (`src/farmbench/engine/state/record-state.ts:69`).

**Live-caller chain:** `buildZoneAlerts` ← `zoneBriefingAlerts` (`zone-observation.ts:37`) ← `buildObservation:935,939` ← `get_observation` / `buildDayPrompt`. Raw `'critical'` is also reachable through `tools/registry/observability.ts#getZoneAlerts:898`, whose `zone-observability.ts#paginate:37` slices by arrival order with no severity sort.

**`--seed 1` probe:** derived zone pest 0.95 → `buildZoneAlerts` severity `'critical'`, `zoneBriefingAlerts` severity `'high'`, merged alert at index 0 with severity `'high'`; `get_zone_alerts` returned the raw `'critical'` row.

**Impact:** the merged list cannot express "critical" at all, so a late-domain critical is indistinguishable from a routine `high` finance or `domain:` alert, and its raw view can be buried past page 1 of `get_zone_alerts` by `ZONE_COMPLETE` info rows.

**Fix:** (1) add `'critical'` to `EventState['severity']`/`AlertObservation.severity` and rank it above `high` in `alertPriority`; (2) have `zoneBriefingAlerts` preserve `critical` and map only `warn→medium`, `info→low`; (3) sort by severity before `paginate` in `get_zone_alerts`; (4) update `lat.md/tools.md#Observations` and `lat.md/engine-support.md#Zones and spatial readers` to state the critical tier.

---

## F4 — High: multi-day sleep ignores critical alerts outside the zone/pen seam

**File/symbol:** `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts:58-65` and `#shouldWakeEarlyForAlerts:72-83` match only `ZONE_STRESS_ALERT`/`PEN_HEALTH_ALERT` with severity `'critical'`, plus `WITHDRAWAL_ACTIVE`.

**Live-caller chain:** `phase-advance.ts#advanceSleepDays:280-293` (entry) and `:319-335` (each morning) → `shouldWakeEarlyForAlerts(criticalWakeAlerts(run.state),'critical')` → `criticalAlertIds:73`; `tools/registry/clock.ts:71-78` exposes `wouldWakeNow`/`wakeTriggers`. `lat.md/runner-scripts.md#Emergency response playbooks` documents the zone-only rule for incidents; the audit prompt asks for critical alerts generally.

**`--seed 1` probe:** derived finance-critical state (payables `20,054,000`c > cash `10,000,000`c) had one `high` `cash_flow:payable_wall` alert but `criticalWakeAlerts: []` and `shouldWakeEarly: false`.

**Impact:** an agent that legitimately sleeps through several days cannot be woken by a cash shortfall, a `domain:X not configured` high alert, or a high herd-attrition alert — all live fan-in feeds. The "late-activating seam" only works for realism zones/pen cohorts.

**Fix:** widen the wake predicate to operate on `Observation.alerts` (or a `wakeWorthy` flag set for `severity:'critical'` and for the payable-wall/domain alerts), while keeping the documented single-phase-sleep and `interrupt:'none'` exemptions; thread it into both `phase-advance.ts` call sites and the clock preview so preview and behavior agree.

---

## F5 — Medium: alert ids are never deduplicated, and duplicates crowd out distinct alerts

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:936-973` spreads all feeds into `allAlerts` with no id-keyed collapse; contrast `src/farmbench/core/ids.ts#uniqueNoticeId`, which dedupes notices (`lat.md/core-primitives.md#Identifiers`).

**Live-caller chain:** every `*Alerts` helper listed in stage 2 → `allAlerts` → `alerts` → `buildDayPrompt:323-325` 25-slot cap; `observationDelta` → `recordChanges:2141-2162` keys deltas by id.

**`--seed 1` probe:** two `event:PROBE-DUP` entries with different messages both retained (`rawAlertIdsHaveDuplicates:true`); 30 duplicate low alerts + 1 critical zone alert → prompt 25 rows, `promptDupIdCount:25`, `promptCriticalZonePresent:false`.

**Impact:** duplicates are neither collapsed nor prevented; they consume the scarce prompt slots and can eliminate a distinct critical alert. `observationDelta` reports changes by id, so colliding ids also make deltas ambiguous.

**Fix:** add a dedupe pass before the final sort that groups by `id`, retains the highest-severity row (tie-break: row with `requires`), and exposes `collapsedIds`; add ids that can repeat across feeds to a feed-qualified namespace; add a test that a duplicate flood cannot evict a distinct high-severity alert.

---

## F6 — Medium: three published `*Alerts` feeds never reach the merged observation

**File/symbol / live caller:**
- `src/farmbench/engine/community.ts#communityAlerts:585-614` — **no live caller in `src/` or `tests/`** (grep: definition only). Its `COMMUNITY_COMPLAINT`/`SPRAY_DRIFT_COMPLAINT` rows with `enablingTool:'respond_to_complaint'` are dead.
- `src/farmbench/engine/transplants.ts#transplantAlerts:231-257` (`high` when past window) — only caller `src/farmbench/tools/registry/greenhouse.ts:141` (`manage_greenhouse status`).
- `src/farmbench/engine/farm-plan.ts#farmPlanAlerts:227` — only caller `src/farmbench/tools/registry/farm-plan.ts:116`, which returns just an integer `alerts` count.

**`--seed 1` probe:** `get_observation` returned no `community:`, `transplant:`, or `farmplan:` alert ids; registry lookups confirmed the three tools exist but are separate read paths.

**Impact:** a spray-drift complaint that docks standing, an expired transplant batch, and an unfiled farm plan never enter the ranked fan-in. Under this prompt, advisory-only records and helpers without live callers are findings, not passes. The farm-plan omission is at least documented in `lat.md/runner-scripts.md#Whole-farm planning and budgeting`; the other two are not.

**Fix:** add the three helpers to `allAlerts` in `buildObservation:936-969`, mapping `enablingTool` → `requires`; add a caller test for `communityAlerts`; either wire `farmPlanAlerts` messages into the status tool payload or remove the helper from the published surface.

---

## F7 — Low: `get_zone_alerts` paginates raw critical alerts by arrival order

**File/symbol:** `src/farmbench/tools/registry/observability.ts#getZoneAlerts:873-913` calls `buildZoneAlerts` → `paginate(all,cursor,limit)`; `src/farmbench/engine/zone-observability.ts#paginate:37-58` slices by the unsorted input order with a 25-row cap.

**Live-caller chain:** registry entry `observabilityToolEntries` → dispatcher `invokeTool` → `buildZoneAlerts`. `getZoneAlerts` is the only tool that exposes raw `'critical'` severity.

**`--seed 1` probe:** derived critical zone returned `ok:true`, one row with `severity:"critical"` and a full `causeChain`; with many `ZONE_COMPLETE` rows the critical would fall past page 1.

**Impact:** an agent that trusts the raw-severity tool can still miss a critical zone alert because completion notices are emitted first by `buildZoneAlerts:422-449`.

**Fix:** sort `all` by severity (`critical` → `warn` → `info`) and then id before `paginate`, or add a `severity` filter argument to `getZoneAlerts`.

---

## F8 — Low (adjacent, blocks stage-8 evidence): seed-1 scripted year aborts before producing alert evidence

**File/symbol:** `src/farmbench/runner/scripted.ts#runScriptedFarmYear`; documented at `lat.md/runner-scripts.md#Scripted farm driver` and `lat.md/validity-evidence.md#Baselines`.

**`--seed 1` probe:** `bun run farmbench run --seed 1 --driver scripted_farm_year` → exit 1, `Canonical JSON does not allow values of type undefined`. `bun run farmbench run --seed 1` (no-op) advances all 1460 ticks. A separate audit recorded `RESIDUE_REJECTED` for the same command, indicating tree drift by another process.

**Impact:** the reproducible 365-day artifact cannot be regenerated here, so no published evidence asserts alert ordering/uniqueness under a populated season; the no-op season exercises at most 2 alerts.

**Fix:** locate the undefined value on the scripted sale path, fix the serialization, regenerate `docs/reference/scripted-year-baseline.json` via `bun run reference:year`, and add an alert-ordering assertion to `scripts/check-reference-year.ts`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `buildDayPrompt` trims `alerts.slice(-25)`, keeping the low-severity tail; critical zone alert dropped from a 42-alert prompt |
| F2 | High | `buildObservation` appends the `high` cash-flow alert after the sort, below `low` alerts |
| F3 | High | `critical` zone labels collapse to `high`; the merged severity vocabulary has no critical tier |
| F4 | High | multi-day sleep wakes only for zone/pen alerts; a critical cash-shortfall alert does not wake it |
| F5 | Medium | no alert-id dedupe; 30 duplicate ids crowd a distinct critical alert out of the 25-slot prompt |
| F6 | Medium | `communityAlerts` has no live caller; `transplantAlerts`/`farmPlanAlerts` stay outside the fan-in |
| F7 | Low | `get_zone_alerts` paginates critical rows by arrival order, not severity |
| F8 | Low | seed-1 scripted year aborts (`Canonical JSON ... undefined`), blocking alert-ordering evidence |
