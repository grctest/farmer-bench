# Stage 1 — Exposed

**Verdict: Pass.** Seed `farmbench-audit-sprayhand-01`, `standard`, one sprayer + hired hand, 365-day horizon. Evidence: source-verified.

## Evidence matrix

| Requirement | Source symbol (current tree) | Evidence |
|---|---|---|
| Distinct production specialty, minSkill 0.6, label "Crop-protection application" | `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` lines 39–45: `spray_hand: { label: 'Crop-protection application', minSkill: 0.6 }`; distinct from `machine_operator`, `milker`, `stockperson`, `flower_cutter` | source-verified |
| Single public registry entry, correct domain/phase, provider-visible | `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` — `manage_workforce`, domain `labor`, phase `M/A/E`, order 98.1, no `placeholder`/`agentSafe:false` | source-verified |
| Duplicate registration impossible | `src/farmbench/tools/registry.ts#TOOL_BY_NAME` lines 908–917 throws on duplicate name at module load; `#providerVisibleTools` (968–970) filters `isAgentAdmitted` | source-verified |
| Provider schema admits every handler action/alias | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (844–905) builds `inputSchema` via `fallbackInputSchema`/`canonicalizeProviderSchema`; `src/farmbench/tools/input-schema-fallbacks.json` `manage_workforce` keys include `action, specialty, certification, cert, workerId, worker_id, assignees, intervalDays, dutyId, limitCents` | source-verified |
| Exported schema surface | `src/farmbench/tools/registry.ts#exportToolSchemas` (1157+), version `TOOL_SCHEMA_VERSION = 1` (233) | source-verified |
| Hire/assign entry point | `src/farmbench/tools/registry/workforce.ts` `case 'hire'` (53–90) reuses `hire_worker` handler then calls `setWorkerSpecialty`; `case 'specialty'` (213–233), `case 'certify'` (262+) | source-verified |
| Worker identity seam | `src/farmbench/engine/labor.ts#WorkerState` (80–131) has unique `id`, skill, fatigue, certifications; specialty is recorded on `state.workerSeams` (`WorkerSeamState`) via `workforce.ts#setWorkerSpecialty` (991–1010) — matches prompt stage 1 ("specialty recorded on the worker seam") | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_workforce` with `action = hire | spray_duty | roster | run_round | gaps | spend_limit | specialty | status | certify`; `train_worker` (certification) and `spray_field` (application). Keys enumerated in `input-schema-fallbacks.json`.
- **Registration / availability predicate:** `workforceToolEntries` has no `available` predicate, so `availableToolsForState` (`registry.ts#1054`) admits it in morning/afternoon/evening from the opening state — no worker prerequisite.
- **Handler:** `workforce.ts` registry dispatches each action to `hireWorker`/`hireMarketCandidate` (`labour-management.ts`), `setWorkerSpecialty`, `setSprayStandingDuty`, `attemptCertification`.
- **Engine mutation:** `setWorkerSpecialty` writes `upsertWorkerSeam(..., { specialty })`; `attemptCertification` posts `professional_fees`/`cash` and writes cert, skill, attempt and cooldown.
- **Scheduler/Night caller:** `workforce.ts#advanceStandingDuties` is invoked from `labor-system.ts#runNightDomainPasses` (line 628) inside `createLaborSystem`, itself run by `tick.ts#runTick` in the `labor` slot.
- **Persisted state / invariants:** `state.labour.workers`, `state.workerSeams`, `state.extendedSystems.standingDuties/sprayStandingDuties`; validated by `state/invariants.ts#assertStandingDutiesState` (155–156).
- **Observation/alert:** `observe.ts#CrewReadinessObservation` (1767–1799) publishes `skill`, `fatigue`, `certifications`, `certAttempts`, `nextAttemptDay`, `specialty`, `performance`, `dutyCount`; `manage_workforce status` publishes the specialty floor from `WORKER_SPECIALTIES`.
- **Ledger/NAV settlement:** none required merely to expose the role; wages payable enter NAV via `scoring.ts#outstandingObligationsCents` (1554–1584).
- **Failure mode of the gate itself:** none; no shadow/duplicate registration and no aliasing of `spray_hand` into a generic field worker or equipment operator.

No open finding at this stage.
