# Findings and fixes — equipment operator

Source-verified findings from the current codebase. Prior report IDs are historical leads only. Severity: **Critical** (core-loop blocker / state corruption / harness crash / money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

## Ranked findings

### OPE-F1 — Spray gate: certs sufficient in scheduler/observation but explicit `spray_hand` specialty required at activation (High)

- **Evidence (source-verified):** `operatorQualifiedForOperation` sets `effectiveSpecialty = 'spray_hand'` when both `sprayer_applicator` and `wps_handler` are present and returns true (`src/farmbench/engine/scheduler/index.ts:331-336,367-372`). Readiness publishes `qualifiedOperations` from that same predicate (`src/farmbench/engine/observe-views.ts:4744-4746`). But `activateOperationWorkOrder` additionally refuses any non-owner spray binding whose seam `specialty !== 'spray_hand'` with `SPECIALTY_REQUIRED` (`src/farmbench/tools/registry-work-order-activation.ts:438-456`). `attemptCertification` grants the two certs but does **not** assign the specialty (`src/farmbench/engine/workforce.ts:1148-1176`).
- **Impact:** an operator that earns the advertised cert pair is shown as spray-qualified yet cannot be manually activated for spray until it takes a second, separately-booked roster action. The scheduler auto-dispatch path accepts the same operator; the two paths disagree on qualification.
- **Exact fix:** make activation use the single qualification authority. In `src/farmbench/tools/registry-work-order-activation.ts` (case around lines 438–456), delete the explicit `assignedSpecialty !== 'spray_hand'` block and rely on `operatorQualifiedForOperation(...)` at lines 460–489 (already authoritative), OR — if the roster requirement is intended — add the same `effectiveSpecialty` cert override to `operatorQualifiedForOperation` **and** to `qualifiedOperations`, so observation/delegation/activation agree. Prefer the first (one authority, matches `lat.md/scheduler.md:63` "earned spray credentials count as spray_hand").
- **Positive regression:** hire operator (skill ≥0.6), earn both certs via `manage_workforce action=certify`, bind a spray work order with `activate_work_order` **without** booking `spray_hand` — binding succeeds with `machineId`/`operatorId` set and `qualifiedOperations` containing `spray`.
- **Negative regression:** operator with neither cert (even with `spray_hand` specialty) is refused with a cert-specific `INSUFFICIENT_SKILL`/`SPECIALTY_REQUIRED` code and unchanged state; no hours or cash move.

### OPE-F2 — `manage_workforce` hire+specialty returns a rejection code while committing the hire and its cash charge (High)

- **Evidence (source-verified):** `src/farmbench/tools/registry/workforce.ts:53-90` — `case 'hire'` calls the priced `hire_worker` handler (charges hiring cost, appends worker, writes seams), then calls `setWorkerSpecialty(hired.state, ...)`. On specialty failure it returns `{ state: assigned.state, code: assigned.code }`, where `assigned.state === hired.state`. The dispatcher commits the returned `FarmState` for any code, so the caller sees `SKILL_TOO_LOW`/`VALIDATION_ERROR` while a worker was hired, cash was debited and a ledger posting exists.
- **Impact:** materially misleading rejection; an agent retrying after the rejection creates a second worker and a second hiring debit. This is a "rejected" result that is not non-destructive.
- **Exact fix:** in `workforce.ts:80-90`, on `assigned.ok === false` return `{ state, code: assigned.code, data: { workerId, specialty, reason: 'hire rolled back; raise skill then retry' } }` (the original pre-hire state), so the rejected combined action moves no cash and adds no worker. Alternatively, pre-validate `WORKER_SPECIALTIES[specialty].minSkill` against the resolved hire skill before invoking `hire_worker`.
- **Positive regression:** hire with skill 1.0 and `specialty: 'machine_operator'` → one worker, `hiringCostCents` debited once, `OK`, seam specialty set.
- **Negative regression:** hire with declared skill 0.3 and `specialty: 'machine_operator'` → `SKILL_TOO_LOW`, zero workers, cash unchanged, ledger length unchanged.

### OPE-F3 — `get_hire_market` hides the hiring-cost surge (Medium) [prior OPE-03]

- **Evidence (source-verified):** `hire_worker` now discloses `surgeMultiplier`, `hiringCostCents`, `urgencyPremiumCents` and `hiringBaseCents` in its result (`src/farmbench/tools/registry/labor.ts:722-730`), but the read-side `get_hire_market` returns only `isPeak`, `weekIndex`, `poolSize`, `candidates`, `crewHint` (`labor.ts:923-939`). Candidate `wageAskCents` embeds the wage surge (`hireMarketWageAskCents`, `labour-management.ts:690-704`) but the **hiring-cost** multiplier (1.35 planting / 1.4 harvest / 1.25 calving, `labour-management.ts:562-566`) and the final one-off hiring cost are not visible before committing.
- **Impact:** an agent cannot price the true cost of a hire from the market readout; peak hiring costs more precisely for worse hands (`hiringCostCents`, `labour-management.ts:671-684`) and that cost is hidden until after payment.
- **Exact fix:** in `get_hire_market.invoke` (`labor.ts:923-939`) add `surgeMultiplier: hireSurgeMultiplier(seasonPhase)`, `hiringBaseCents: HIRE_MARKET_BASE_COST_CENTS`, and a per-candidate `hiringCostCents: hiringCostCents(seasonPhase, candidate.reliabilityScore)`; keep `isPeak` for compatibility.
- **Positive regression:** peak-phase market shows `surgeMultiplier: 1.4` and a candidate-specific hiring cost > 5,000¢.
- **Negative regression:** off-peak market shows `surgeMultiplier: 1.0` and `hiringCostCents: 5000` for every candidate.

### OPE-F4 — No pre-assignment injury-risk readout; `rollInjury` is private (Medium) [prior OPE-04]

- **Evidence (source-verified):** `rollInjury` is a non-exported function in `src/farmbench/engine/labor-system.ts:245-309`. It uses `ergonomicInjuryRate`, `worker.fatigue`, `ppeStatus(state).factor`, safety certification and a heat factor — all real — but nothing publishes that probability before an assignment. Worker readiness/performance expose fatigue, `moraleBand`, `resignationRisk` but not injury risk (`observe-views.ts:4691-4758`, `worker-performance.ts:368-402`). A partial surface exists only for loader work (`loaderOperatorSafetyGate(...).injuryRiskPct`, `labor.ts:698-756`).
- **Impact:** the operator cannot compare "fatigued, uncertified, no PPE" against "rested, certified, PPE-stocked" injury exposure before committing to a shift; the mechanic is live at Night but opaque at decision time.
- **Exact fix:** export a pure `injuryRiskFor(state, worker, hoursWorked, heatFactor)` from `labor-system.ts` (reusing the exact formula in `rollInjury`) and include `injuryRiskPct` in the worker readiness row (`observe-views.ts:4691-4758`) and `get_worker_performance` data (`labor-performance.ts:135-147`), labelled `basis: 'advisory-projection'`, `settlementInput: false`.
- **Positive regression:** a fatigued, uncertified operator with no PPE shows a nonzero `injuryRiskPct` in observation before assignment.
- **Negative regression:** a rested, safety-certified operator with stocked PPE shows a low/zero risk; no caller argument can set or clear the risk.

### OPE-F5 — Catalog wage band keyed `machinery` while the role string is `operator` (Low) [prior OPE-A1]

- **Evidence (source-verified + committed-artifact):** `src/farmbench/catalog/data/labour/labour.json:4-8` publishes a single `machinery` band 1800–3200; the role is exactly `operator` (`labor.ts:342`). `ROLE_WAGE_BAND.operator = 'machinery'` (`labour-management.ts:133-139`) makes wage resolution correct, but a catalog lookup by the advertised role string finds no band.
- **Impact:** naming-only drift; agent/catalog searches for an `operator` wage band return nothing, but no economic defect.
- **Exact fix:** add an `appliesToRoles: ['operator','foreman']` (or `operatorBand: 'machinery'`) field to the `machinery` wage-band row and `LabourMarketSchema` (`src/farmbench/catalog/schemas.ts`), with `assertWageBandSanity` (`catalog/labour.ts:27`) checking uniqueness of mapped roles. Keep `ROLE_WAGE_BAND` as the single resolver.
- **Positive regression:** catalog search for role `operator` resolves the 1800–3200¢ band; hiring still validates against it.
- **Negative regression:** an unknown role still returns `VALIDATION_ERROR` with `validRoles` from `hire_worker`.

### OPE-F6 — `workerAvailable` checks only the requested hours, not the accumulated day (Low) [prior OPE-06]

- **Evidence (source-verified):** `workerAvailable(worker, hours)` checks `hours <= worker.shiftHours * 1.5` on the single request (`src/farmbench/engine/labor.ts:499-509`); the day-wide authority is `withinOperatorDailyShiftCap` / `workerWithinDailyShiftCap` (`labor.ts:556-589`). All current live callers pair them (`scheduler/index.ts:309-315`, `registry-work-order-activation.ts:353`, `task-assignments.ts:1053`, `workforce.ts:464-465`), and `dailyLaborCycle` caps booked hours and pay at Night (`labor-system.ts:171-183`), so no live over-book/mint path was found.
- **Impact:** helper-level drift — any future caller using `workerAvailable` alone could overbook a day; the two authorities disagree by construction.
- **Exact fix:** keep `workerAvailable` as the state-free availability predicate but document that it does **not** apply the daily cap, and change its docstring/`@lat` text in `labor.ts:497-510` to point callers to `workerWithinDailyShiftCap`; or add a state-aware overload that calls both. Do not let a single helper silently become the cap authority.
- **Positive regression:** two 8 h orders on one day for an 8 h-shift operator: the second is refused with `DAILY_HOURS_EXCEEDED` and its hours are not recorded.
- **Negative regression:** a single 10 h order is allowed, capped at 12 h, and its 2 h overtime is priced once at 1.5×.

### OPE-F7 — Citation drift: private `runNightDomainPasses` documented as a public symbol (Low) [prior OPE-05]

- **Evidence (source-verified + committed-artifact):** `lat.md/machinery-labor.md:41` and `:45` cite `src/farmbench/engine/labor-system.ts#runNightDomainPasses` as the shared Night-pass collector, but it is declared `function runNightDomainPasses(...)` (non-exported) at `labor-system.ts:520`. The public entry is `createLaborSystem` (`labor-system.ts:568`).
- **Impact:** readers hunting the cited symbol find a private helper; no runtime defect. Related minor drift: the seam `cdlExemptMiles` is bounded to 0–149 (`state/invariants-foundation.ts:30,479-480`) while the published default authority is 150 (`task-assignments.ts:210`); the default remains correct because it is used when no seam exists.
- **Exact fix:** either `export function runNightDomainPasses` from `labor-system.ts` (pure, additive; update `src/farmbench/public/engine.ts` if it must be public API) or edit the two `lat.md/machinery-labor.md` citations to name `createLaborSystem` as the caller-visible entry. Align `SEAM_CDL_EXEMPT_MILES_MAX` with `FARM_CDL_EXEMPT_MILES` in `invariants-foundation.ts:30` if explicit seam values of 150 are ever intended.
- **Positive regression:** the doc-referenced symbol resolves to an exported function; a seam `cdlExemptMiles: 150` validates if intended.
- **Negative regression:** standard runs remain byte-identical; a forged hire-time `cdlExemptMiles` is still echoed as ignored and cannot widen the exemption.

## Resolved since prior audit (re-verified in current source — do not re-report as open)

- **Prior "hire_worker description requires earned certs":** resolved. `hire_worker` description states "Certifications cannot be declared at hire; earn them through the paid exam via manage_workforce" and rejects any nonempty `certifications`/`certs` at hire (`labor.ts:319-320,499-514`).
- **Prior "assign_task passes real overtime flag/multiplier":** resolved. `planChore` computes the 1.5× overtime band and passes `skillFactor`; the chore is recorded against the daily seam (`task-assignments.ts:1053-1075`, `labor.ts:1251,1356-1376`).
- **Prior "cold-start and trafficability are shared pre-bind gates":** resolved. `machineCapabilityVerdict` owns `COLD_START_REFUSED`, `FUEL_EMPTY` and trafficability checks and is shared by activation and dispatch (`scheduler/machine-capability.ts:266-305`; `lat.md/scheduler.md:21-25`).
- **Prior "COLD_WEAR_MULTIPLIER / COLD_START_UPSET_PCT are the exported authorities":** resolved — exported at `machinery.ts:167,1585` and consumed by `machinery-system.ts:439` and `scheduler/machine-capability.ts:273`.
- **Prior "stale wage range" (OPE-02):** corrected in the prompt and in source (`labour.json` 1800–3200; handler validates against the catalog band). Not re-reported as open.
- **Prior OPE-01 "schedule patch semantics":** re-checked. `resumeWorkOrder` rebinds `operatorId` and clears pause stamps (`scheduler/work-orders.ts:837-862`); the `resume_work_order` tool revalidates with `operatorQualifiedForOperation` and `resumableMachineFor` before rebinding (`tools/registry/scheduler.ts:1365-1456`). No current open defect found from source; retained here only as a historical label.
