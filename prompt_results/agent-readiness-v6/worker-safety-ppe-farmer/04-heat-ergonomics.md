# Stage 4 — Heat and ergonomics

**Stage verdict: Partially functional.** Live-temperature heat loading, repetitive-hour strain, fatigue gating, night recovery and seeded injury rolls are all live and state-derived. Rotation/rest *can* reduce exposure mechanically (fewer booked hours reduce `cappedHours` and `fatigueGainForHours`; ergonomic injury requires ≥6 h, general injury ≥8 h). However, the provider-facing `set_worker_schedule` schema does not expose `shiftHours`, `timeOffDays` or `housing` (WS-01), so a text-only agent cannot express the persona's central rotation/rest lever through the public surface.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| Heat multiplier = 1 + 0.08 × max(0, tMax − 32 °C), from live seeded weather at Night | `src/farmbench/engine/safety-system.ts#HEAT_STRESS_TEMP_C` (line 70), `#heatInjuryFactor` (line 73); `src/farmbench/engine/labor-system.ts` lines 816–825 | source-verified | pass |
| Ergonomic strain starts beyond 6 h, capped 0.002, mitigated by PPE and certification | `safety-system.ts#ERGONOMIC_HOURS_THRESHOLD` (line 21), `#ergonomicInjuryRate` (line 24) | source-verified | pass |
| Night injury roll uses hours ≥6 (strain) / ≥8 (general), fatigue, certification, PPE and heat | `labor-system.ts#rollInjury` (lines 245–309) | source-verified | pass |
| Fatigue accrues as 5×(hours−8) capped 100; 12-point nightly recovery; 90-point availability cutoff | `src/farmbench/engine/labor.ts#fatigueGainForHours`, `#NIGHT_FATIGUE_RECOVERY_POINTS`, `#workerAvailable`; `labor-system.ts` line 112 | source-verified | pass |
| Daily shift cap = 1.5 × shiftHours; booked hours above the cap are ignored for fatigue/pay | `labor-system.ts#dailyLaborCycle` (line 164), `#DAILY_SHIFT_CAP_MULTIPLIER`; `labor.ts#workerWithinDailyShiftCap` | source-verified | pass |
| Injured/ill hands are unavailable; orders with an injured operator are paused/refused | `labor.ts#workerAvailable`; `scheduler/index.ts#operatorQualifiedForOperation` line 309; `registry-work-order-activation.ts` lines 334–348 | source-verified | pass |
| `set_worker_schedule` handler reads `shiftHours`, `timeOffDays`, `housing`, `escalationContact` and writes worker fields | `src/farmbench/tools/registry/labor.ts#laborToolEntries` lines 946–1042 | source-verified | pass |
| Provider schema for `set_worker_schedule` omits `shiftHours`, `timeOffDays`, `housing` | `registry.ts#mutationToolArgKeys` (line 392) filters fallback keys to words in the description; description at `labor.ts` lines 950–951 names only `escalationContact`; fallback key list in `input-schema-fallbacks.json#tools.set_worker_schedule` does contain those keys | source-verified | **WS-01** |
| `rest_until_fit` provides a dispatcher-owned recovery path for injured hands | `lat.md/tool-catalog.md` line 90; dispatcher owns the multi-day advance | source-verified (doc) | pass |
| Standing spray/crew rotations exist and rotate assignees | `src/farmbench/engine/workforce.ts#setSprayStandingDuty#setStandingDuty#advanceStandingDuties` | source-verified | pass |

## Complete trace

**Public tool / action + schema.** `set_worker_schedule` (labor, `action:'schedule'`, order 48, M/A/E). Handler keys: `workerId`, `shiftHours` (0–12], `timeOffDays` (0–60 int), `housing` (`provided|none`), `escalationContact` (≤64 chars). Provider keys actually exported: `action`, `escalationContact`/`escalation_contact`, `workerId`/`worker_id` (plus generic identity keys) — `shiftHours`/`timeOffDays`/`housing` are filtered out by `registry.ts#mutationToolArgKeys`. Source-verified. Supporting tools: `assign_task`, `rest_until_fit` (dispatcher-owned), `manage_workforce action=spray_duty|roster|run_round`.

**Registration and availability predicate.** `registry.ts#TOOL_REGISTRY` (line 844) builds the generated schema; no `available`/`prerequisite` gate on `set_worker_schedule`; admitted in M/A/E by `availableToolsForState` (line 1054). Source-verified.

**Handler.** `labor.ts` lines 952–1041: validates ranges, maps the named worker's `shiftHours`, `timeOffDays`, `housing`, optionally upserts `escalationContact` on the worker seam, posts no ledger entry. Source-verified.

**Engine mutation.** Worker fields on `state.labour.workers[]` and `state.workerSeams[].escalationContact`; no inventory/cash change. Source-verified.

**Scheduler / Night caller.** `labor-system.ts#dailyLaborCycle` (line 164) converts booked hours into `cappedHours` using `shiftHours × 1.5`; `labor-system.ts#updateWorkerDay`/Night pass advances fatigue, pay and recovery (line 112); `rollInjury` (line 245) consumes the resulting hours/fatigue with live `heatFactor` (lines 816–835). Source-verified.

**Persisted state and invariants.** `WorkerState.{shiftHours,fatigue,timeOffDays,injury,illness,payAccruedCents}` (`src/farmbench/engine/labor.ts#WorkerState`); bounded worker-illness durations validated in `invariants-extra.ts`; `assertStateInvariants` hub at line 127. Source-verified.

**Observation / alert.** `get_safety_status` publishes `strainExposure[]` from `workerStrainExposure(state, id, temperatureC, ppeFactor)` (observe.ts line 1476); `get_wellbeing_status` publishes owner workload; `WORKER_INJURY`/`WORKER_ILLNESS` notices are emitted with enabling tool `hire_worker` on the alert surface (`observe-alerts.ts#noticeEnablingTool` line 4509). Source-verified.

**Ledger / NAV settlement.** No synchronous cash movement for scheduling; injury consequences settle at Night: comp claim posts `insurance` debit / `cash` credit (`labor-system.ts` lines 1031–1047) sized by `labour-management.ts#workersCompClaimCents` (line 798) and `#workersCompFarmCostCents` (line 825). Source-verified.

**Exact source symbols (index):** `tools/registry/labor.ts#laborToolEntries#set_worker_schedule`; `tools/registry.ts#mutationToolArgKeys#fallbackInputSchema`; `engine/safety-system.ts#heatInjuryFactor#ergonomicInjuryRate#workerStrainExposure`; `engine/labor-system.ts#rollInjury#dailyLaborCycle`; `engine/labor.ts#WorkerState#workerAvailable#fatigueGainForHours`; `engine/workforce.ts#setSprayStandingDuty#advanceStandingDuties`; `engine/labour-management.ts#workersCompClaimCents`.
