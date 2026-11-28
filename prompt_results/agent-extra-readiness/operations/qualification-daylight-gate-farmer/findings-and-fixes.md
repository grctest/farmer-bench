# Findings and fixes — qualification-daylight-gate-farmer

Severity: Critical → High → Medium → Low. Every finding cites either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe run against the current source.

**Evidence labels:** source-verified = traced in current `src/`; runtime-probed = re-ran a `--seed 1` probe this audit; committed-artifact = pre-existing committed probe output retained as evidence.

**Seed-1 run used throughout:** `farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, finalHash `26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`, via the `noop_loop` driver. No live model provider was invoked.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Gate flags are booleans with no machine-readable failure reason |
| F2 | Medium | Daylight enforced at phase level but not quantified to the agent |
| F3 | Medium | Seeded 365-day run has no gate-compliance telemetry |
| F4 | Low | Dispatch reports unqualified operator as generic capacity shortfall |
| F5 | Low | Owner and hired gate sources are split across two seams |

---

## F1 — High: Gate decisions are booleans with no reason code

**Source:** `observe-views.ts#workOrderGateView:1321-1365` publishes `operatorQualified`, `operatorFatigue`, `daylightLegal`, `automation`; `observe.ts#WorkOrderObservation` declares no reason field; `observe-views.ts` alert text emits only generic strings.

**Live caller chain / probe:** workOrderGateView ← buildObservation ← `get_work_orders` (`tools/registry/observe.ts`) → agent; the boolean originates at `scheduler/index.ts#operatorQualifiedForOperation:270-394`, whose production callers include activation (`registry-work-order-activation.ts:456`), delegation (`registry/delegation.ts:297`) and dispatch (8 sites in `scheduler/index.ts`).

**Evidence:** source-verified

**Impact:** An agent whose binding fails cannot tell whether to fix specialty, certification, fatigue, spend authority, injury, CDL or daylight; it must guess.

**Fix:** Export `operatorQualificationReasons(state, operatorId, operation, order)` beside the boolean gate, returning ordered stable codes (`UNEMPLOYED`, `FOREMAN_BLOCKED`, `FATIGUED`, `SHIFT_CAP`, `NO_SPECIALTY`, `SKILL_BELOW_FLOOR`, `SPRAY_CERTS_MISSING`, `CDL_REQUIRED`, `OVER_SPEND_LIMIT`, `OWNER_UNAVAILABLE`); add it to `WorkOrderObservation` and the work-order alert text, with a test per code.

---

## F2 — Medium: Daylight is phase-level and not quantified

**Source:** `capacity.ts#phaseCapacity:284-324`, `#overlapWithDaylight`, `core/calendar.ts#daylightHoursForRunDay`; the scheduler gate is `fieldHours > 0` (`scheduler/index.ts:1031`); observation exposes only `daylightLegal = fieldHours > 0` (`observe-views.ts:1351-1353`).

**Live caller chain / probe:** `daylightLegal` ← `workOrderGateView` ← `buildObservation` ← `get_work_orders`. The `fieldHours` value itself is computed in `phaseCapacity` and consumed by dispatch but never published.

**Evidence:** source-verified

**Impact:** An agent scheduling near a window edge cannot see remaining usable hours or choose a window; it can only observe success/failure after binding.

**Fix:** Add `daylightHours`, `fieldHours`, `sunriseHour`, `sunsetHour`, `nightLights` to the work-order view and a `get_daylight_window` observe tool; state in `lat.md/scheduler.md#Scheduling loop` that enforcement is per phase window, not per operator clock.

---

## F3 — Medium: No settlement-level evidence of gate compliance

**Source:** `scheduler/index.ts#createSchedulerSystem:1844-1900` performs gated dispatch but records no binding/rejection counters; the `farmbench run --seed 1` result carries seed, steps, hash and NAV only.

**Live caller chain / probe:** Runtime probe: `bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605, hash `26d5020f…`; the `noop_loop` driver performs no work orders, so no gate decision occurred in that season.

**Evidence:** runtime-probed, source-verified

**Impact:** The season cannot demonstrate that only qualified, rested, daylight operators performed settled work — the audit's end-to-end evidence requirement.

**Fix:** Add bounded scheduler counters (bindings, rejections by reason) to the run result/score card; use a scripted driver with at least one gated work order and assert the counters in an integration test.

---

## F4 — Low: Dispatch collapses qualification failure into CAPACITY_SHORTFALL

**Source:** `scheduler/index.ts:1127-1204` — when `operatorId === undefined` (including unqualified/fatigued candidates) the emitted notice is `CAPACITY_SHORTFALL` with `enablingTool: 'hire_contractor'` (`:1195-1202`).

**Live caller chain / probe:** `runScheduler` ← `createSchedulerSystem.run` ← `runTick`. Activation refuses earlier with its own code, but auto-dispatch has no distinct reason.

**Evidence:** source-verified

**Impact:** The agent is nudged to hire a contractor when the real fix may be a specialty, rest or certification.

**Fix:** Emit `OPERATOR_NOT_QUALIFIED` with a context-specific enabling tool when all candidate operators fail the gate but machines/slots were free.

---

## F5 — Low: Owner and hired hands use different fatigue/certification seams

**Source:** `scheduler/index.ts:277-302` (owner: `wellbeing.fatigue`, certification-exempt, CDL distance rule) vs `:304-393` (hired: `labour.workers[].fatigue`, specialty + cert floors). Both are described in `lat.md/scheduler.md#Scheduling loop:45`, so this is a discoverability caveat, not a logic defect.

**Live caller chain / probe:** Both branches are reached from the same `operatorQualifiedForOperation` call sites listed in F1.

**Evidence:** source-verified

**Impact:** An agent reading one seam cannot predict the other operator's gate outcome.

**Fix:** Publish the unified readiness view in F1 that names the applicable rule set for `W-owner` versus hired workers.

---

## Now-fixed / resolved since the previous audit

- **Gate logic itself is live and correct (prior suspicion resolved)** — Earlier "advisory-only gate" suspicion is resolved: `operatorQualifiedForOperation` has production callers in activation, delegation, observation and dispatch, and an unqualified hand leaves the order queued. Evidence: source-verified.
- **selectNextQueuedOrder skip suspicion resolved** — `work-orders.ts:1401-1416` advances to the highest-priority, longest-waiting queued order without skipping an eligible top-priority order. Evidence: source-verified.

## Verified working (not findings)

- `operatorQualifiedForOperation` (`scheduler/index.ts:270-394`) is live and enforces owner injury/fatigue≥90/CDL and hired employed + specialty + skill floor + spray certs + 1.5× shift cap + spend authority (source-verified). Live callers include activation (`registry-work-order-activation.ts:456`), delegation (`registry/delegation.ts:297`), `workOrderGateView` (`observe-views.ts:1343`) and dispatch (`scheduler/index.ts:1106,1119,1160,1170,1428,1510,1520,1820`).
- Fatigue gate: `workerAvailable` (`labor.ts:270-277`) plus owner `wellbeing.fatigue >= 90` (`scheduler/index.ts:288`) and the whole-day `workerWithinDailyShiftCap` (`:318-322`) are enforced on every re-check, not only at booking (source-verified).
- Daylight gate: `phaseCapacity(...).fieldHours > 0` (`scheduler/index.ts:1031` via `capacity.ts#phaseCapacity` and `overlapWithDaylight`) admits work only in a daylight-overlapping phase; Night is non-interactive unless `nightLights` (source-verified).
- `selectNextQueuedOrder` (`work-orders.ts:1401-1416`) picks the highest-priority, longest-waiting queued order; it does not skip an eligible order in the top priority class (source-verified).
- `createSchedulerSystem` (`scheduler/index.ts:1844`) wires the qualification gate into the live Night/dispatch pass; an unqualified/fatigued candidate leaves the order queued (source-verified at `:1127-1204`).

## Scope guardrails observed

Farmer home life, post-death succession, unrelated tech trees, and marketing were not audited except where the named lens directly changes them. No source, test, config, lat.md, prompt, or reference artifact was modified.
