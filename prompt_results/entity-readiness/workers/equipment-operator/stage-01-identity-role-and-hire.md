# Stage 1 — Identity, role string and how the agent hires the operator

**Stage verdict: Partially functional.** The `operator` role is the default hireable role and `WorkerState` is created with the documented morale/fatigue baseline, but the catalog wage band is keyed `machinery` and wage resolution never maps the `operator` role to that band.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate |
|---|---|---|---|
| `operator` is the default role; role string is exactly `operator` | `src/farmbench/tools/registry/labor.ts:107-121` (`role = stringArg(input,'role') \|\| 'operator'`, `validRoles`) | source-verified | Exposed / Reachable pass |
| Wage band keyed `machinery` (1800–3200¢), not `operator` | `src/farmbench/catalog/data/labour/labour.json:3-8` | source-verified | catalog mismatch (EO-01) |
| Handler validates the *widest* band (1500–3200¢) rather than the operator band | `src/farmbench/tools/registry/labor.ts:175-189` | source-verified | Economic band defect (EO-01) |
| Skill 0.3–2.0 default 1; shift ≤12 default 8; morale 75; fatigue 0 | `src/farmbench/tools/registry/labor.ts:159-169,190-201,324-337` | source-verified | Validation pass |
| Reliability 0.6–0.98, no-show 0–0.4, workers-comp default covered | `src/farmbench/tools/registry/labor.ts:225-260,303-316` | source-verified | Validation pass |
| `hireWorker` only appends; handler owns validation | `src/farmbench/engine/labour-management.ts#hireWorker:21-26` | source-verified | Effective pass |
| `workerAvailable` sees a fresh operator immediately | `src/farmbench/engine/labor.ts#workerAvailable:191-198` | source-verified | Executed pass |
| Provider schema omits `index` although the description advertises market-candidate selection | `src/farmbench/tools/input-schema-fallbacks.json` (`hire_worker` keys) vs `src/farmbench/tools/registry/labor.ts:146-158,550` | source-verified | Exposed/observable gap (EO-09) |
| No worker-field invariant at tick | `src/farmbench/engine/state/invariants.ts#assertUniqueIds:789-844`; `invariants-foundation.ts#assertWorkerSeams:386-442` | source-verified | Settled/durable gap (EO-11) |

## Full end-to-end trace

**Public tool / action + exact schema.** `hire_worker` (`domain: labor`, `action: hire`, `phase: M/A/E`) at `src/farmbench/tools/registry/labor.ts:90-430`. It is a generated schema: `TOOL_REGISTRY` builds `inputSchema` via `fallbackInputSchema('hire_worker','labor')` at `src/farmbench/tools/registry.ts:242-256,380-429`; the exported per-tool key list includes `role`, `skill`, `hourlyWageCents`/`hourly_wage_cents`, `shiftHours`/`shift_hours`, `certifications`/`certs`, `reliabilityScore`, `noShowProb`, `workersComp`/`workersCompCovered`, `cdlExemptMiles`, `workerId`, `seasonPhase` — but **not `index`** (EO-09). `exportToolSchemas` publishes it at `registry.ts:586-645`; `providerVisibleTools` at `registry.ts:519-522`.

**Registration / availability predicate.** Exactly one entry (assembled once at `registry.ts:113-193`; duplicate names throw at `registry.ts:432-441`). Availability is `externalLaborAllowed` (`src/farmbench/engine/labour-management.ts:128-130`), true when `runConfig.allowExternalLabor !== false`; `availableToolsForState` filters it at `registry.ts:497-517`; `invokeToolCore` re-filters at `src/farmbench/runner/dispatcher.ts:1106-1135`.

**Handler.** `hire_worker.invoke` (`labor.ts:101-429`): headcount cap 10, role validation, seeded market draw, skill/wage/shift/cert/reliability/no-show/CDL-exemption/workers-comp validation, cash check for hiring cost, then worker + seam creation and a balanced `labor`/`cash` ledger posting for the one-time hire fee.

**Engine mutation.** Appends `WorkerState` to `labour.workers`, upserts `workerSeams` (`reliabilityScore`, `noShowProb`, `workersCompCovered`, optional `cdlExemptMiles`, `escalationContact`), increments `extendedSystems.labourManagement.workers`, posts the hire ledger and debits cash (`labor.ts:317-395`).

**Scheduler / Night caller.** No direct scheduler call at hire; the new operator becomes eligible on the next `runScheduler` (`src/farmbench/engine/scheduler/index.ts:369-377`) via `availableOperatorIds` (`index.ts:1166-1177`) and is advanced by `createLaborSystem` (`src/farmbench/engine/labor-system.ts:623-1096`) on the next tick.

**Persisted state + invariants.** `WorkerState` at `src/farmbench/engine/labor.ts#WorkerState:19-56` (role, skill, wage, shift, fatigue, morale, certs, injury, review/pay fields). `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:74-106` via `runTick:102-104`) checks ledger cash and id uniqueness but does **not** validate worker wages/shift/skill or worker-id uniqueness (EO-11); `assertWorkerSeams` bounds only seam fields.

**Observation / alert.** `buildObservation` publishes `readiness.crew` with role/skill/fatigue/certs/qualified operations (`src/farmbench/engine/observe-views.ts:1917-1937`), `crewHint` when no hands (`observe.ts:1752`), and hire rejection codes carry specific `data` (e.g. `WAGE_OUT_OF_BAND` with `min/max`). No `index` hint is surfaced (EO-09).

**Ledger / NAV settlement.** One `labor`/`cash` posting for `HIRING_COST_CENTS` at `labor.ts:361-377`; cash reduced at `labor.ts:391-394`. Wages themselves accrue later (Stage 6). NAV reads cash through `scoring.ts:508`; the hire fee is therefore a real NAV debit once.

**Exact source symbols.** `registry/labor.ts#hire_worker`; `labour-management.ts#hireWorker:21`, `#externalLaborAllowed:128`; `labor.ts#WorkerState:19`, `#workerAvailable:191`; `registry.ts#TOOL_REGISTRY:380`, `#exportToolSchemas:586`; `runner/dispatcher.ts#invokeToolCore:881`; `input-schema-fallbacks.json#hire_worker`.

**Evidence class:** all source-verified; no runtime probe.

## Findings raised

EO-01 (High), EO-09 (Medium), EO-11 (Low). See `findings-and-fixes.md`.
