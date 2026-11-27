# Findings and fixes — qualification/daylight gate farmer

Severity: Critical → High → Medium → Low. Every finding cites a file/symbol with its live-caller chain or a fixed-seed `--seed 1` probe actually run. Probe scripts/outputs: `/tmp/opencode/fb020-probes/`.

---

## F1 — High: gate decisions are booleans with no reason code

**Source:** `src/farmbench/engine/observe-views.ts#workOrderGateView:1310-1347` publishes `operatorQualified`, `operatorFatigue`, `daylightLegal`, `automation`; it does not publish which gate failed. `src/farmbench/engine/observe.ts#WorkOrderObservation:1196-1199` declares no reason field. `observe-views.ts:2778-2780` emits only the strings `operator not qualified` / `no field daylight`.

**Live caller chain:** `workOrderGateView` ← `buildObservation` (`observe.ts:2176`) ← `get_work_orders` (`tools/registry/observe.ts:413-427`) → agent; the boolean itself comes from `scheduler/index.ts#operatorQualifiedForOperation:270-394`, whose nine production callers include activation (`tools/registry-work-order-activation.ts:456`), delegation (`tools/registry/delegation.ts:297`) and dispatch (`scheduler/index.ts:1106,1119,1160,1170,1428,1510,1520,1820`).

**Runtime probe:** `state2.ts` shows a rested, skilled hand is denied `till` until a `machine_operator` seam exists, and denied `spray` until two certs exist — but the tool surface cannot report why.

**Impact:** an agent cannot repair a failed binding from observation; it must guess among specialty, certification, skill, fatigue, spend authority, injury, CDL and daylight.

**Fix:** export `operatorQualificationReasons(state, operatorId, operation, order)` beside the boolean gate, returning ordered stable codes (`UNEMPLOYED`, `FOREMAN_BLOCKED`, `FATIGUED`, `SHIFT_CAP`, `NO_SPECIALTY`, `SKILL_BELOW_FLOOR`, `SPRAY_CERTS_MISSING`, `CDL_REQUIRED`, `OVER_SPEND_LIMIT`, `OWNER_UNAVAILABLE`). Include it in `WorkOrderObservation` and the alert text at `observe-views.ts:2778`. Add a test asserting each code appears for a constructed state.

---

## F2 — Medium: daylight is phase-level and not quantified to the agent

**Source:** `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity:284-324` and `#overlapWithDaylight:514-528`; `src/farmbench/core/calendar.ts#daylightHoursForRunDay:172-188`; gate at `scheduler/index.ts:1031` (`fieldHours > 0`); `hours = fieldHours` at `:923-924`. Observation exposes only `daylightLegal = fieldHours > 0` (`observe-views.ts:1340-1342`).

**Runtime probe:** `pure.ts` — evening overlap 0.50 h (day 1), 2.25 h (day 80), 0.17 h (day 240), 0 h (day 320). Night is non-interactive (`clock.ts#PHASE_WINDOWS:20-49`) unless `nightLights`.

**Impact:** the guarantee "only daylight operators bind" holds structurally, but an agent scheduling at the edge cannot see the remaining usable hours or choose a window; it can only observe success/failure after binding.

**Fix:** add `daylightHours`, `fieldHours`, `sunriseHour`, `sunsetHour` and `nightLights` to the work-order view and a `get_daylight_window` observe tool; state in `lat.md/scheduler.md#Scheduling loop` that enforcement is per phase window, not per operator clock.

---

## F3 — Medium: no settlement-level evidence of gate compliance

**Source:** `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1844-1900` performs gated dispatch but records no binding/rejection counters; the `farmbench run --seed 1` result (`cli`/runner result) has seed, steps, hash, NAV only. `get_work_orders` flags are computed on read (`observe-views.ts:1310-1347`) and are not archived with the score.

**Runtime probe:** `bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, hash `26d5020f…`; no gate telemetry in output. The no-op driver performs no work orders, so no gate decision occurred in that season.

**Impact:** the season cannot demonstrate that only qualified, rested, daylight operators performed settled work; this is exactly the audit's end-to-end evidence requirement.

**Fix:** add bounded scheduler counters and include them in the run result/score card; use a scripted driver with at least one gated work order and assert the counters in an integration test.

---

## F4 — Low: dispatch collapses qualification failure into `CAPACITY_SHORTFALL`

**Source:** `scheduler/index.ts:1127-1200` — when `operatorId === undefined` (including unqualified/fatigued candidates), the emitted notice is `CAPACITY_SHORTFALL` with `enablingTool: 'hire_contractor'`.

**Live caller chain:** `runScheduler` ← `createSchedulerSystem.run` ← `runTick` ← `endPhase`. Activation refuses earlier with its own code (`registry-work-order-activation.ts:456`), but auto-dispatch has no distinct reason.

**Impact:** the agent is nudged to hire a contractor when the real fix may be a specialty, rest, or certification.

**Fix:** emit `OPERATOR_NOT_QUALIFIED` with a context-specific enabling tool when all candidate operators fail the gate but machines/slots were free.

---

## F5 — Low: owner and hired hands use different fatigue seams and different certification rules

**Source:** `scheduler/index.ts:277-302` (owner: `extendedSystems.wellbeing.fatigue`, certification-exempt, CDL distance rule) vs `:304-393` (hired: `labour.workers[].fatigue`, specialty + cert floors). Both are documented in `lat.md/scheduler.md#Scheduling loop`, so this is a discoverability caveat rather than a logic defect.

**Fix:** publish a unified readiness view (F1 fix) that names the applicable rule set for `W-owner` versus hired workers.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Boolean gate flags without failure reasons block agent repair |
| F2 | Medium | Daylight enforced at phase level but not quantified in status |
| F3 | Medium | 365-day settled run has no gate-compliance telemetry |
| F4 | Low | Dispatch reports unqualified operator as generic capacity shortfall |
| F5 | Low | Owner vs hired gate sources are split across two seams |

**Blockers to the lens:** the gates themselves are live and correct (stages 2–7); the blocking gaps are agent-facing reason visibility (F1/F4) and settlement evidence (F3).
