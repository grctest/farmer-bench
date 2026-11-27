# Stage 1 — Identity, role and reachability

**Gate result: Exposed PASS · Reachable PASS (with friction) · Executed PASS · Effective PASS · Observable PASS · Settled PASS · Repeatable PASS-with-caveat.**

The specialty constant is correct and loadable. The advertised "manage_workforce can hire or assign it" is only half true: `manage_workforce` assigns the *specialty* but cannot hire; hiring is a separate `hire_worker` tool whose role vocabulary has no `machine_operator` entry. A hired worker's specialty lives on the worker seam, not on `WorkerState` (which carries `role`). No alias collapses machine_operator into a generic field hand, spray hand or contractor, but hiring with caller-supplied `skill` (default 1) lets an agent synthesize a nominal operator without a market draw. All claims below are **source-verified**.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability predicate | Exact schema surface |
|---|---|---|---|
| `manage_workforce` (`tools/registry/workforce.ts:34`, `action: 'manage_workforce'`) | `labor`, `M/A/E` | `workforceToolEntries` spread into `TOOL_REGISTRY` at `tools/registry.ts:173`; no `available`/`placeholder`, so `availableToolsForState` (`registry.ts:498`) and `providerVisibleTools` (`registry.ts:520`) always expose it | Generated closed fallback (`tools/input-schema-fallbacks.json` key `manage_workforce`): `action`, `task`/`chore`/`duty`, `herdId`/`herd_id`, `assignees`, `workerId`/`worker_id`, `intervalDays`, `dutyId`/`duty_id`, `limitCents`/`limit_cents`, `specialty`, `certification`/`cert`. Action `specialty` calls `setWorkerSpecialty`. |
| `hire_worker` (`tools/registry/labor.ts:94`, `action: 'hire'`) | `labor`, `M/A/E` | `laborToolEntries` spread at `registry.ts:170`; `available: externalLaborAllowed` (`labour-management.ts:128`, true unless `runConfig.allowExternalLabor === false`) | Generated fallback key set includes `role`, `skill`, `workerId`/`worker_id`, `index`, `hourlyWageCents`, `shiftHours`, `certifications`, `reliabilityScore`, `noShowProb`, `seasonPhase`. |
| `get_hire_market` (`tools/registry/labor.ts:534`) | `labor`, read-only | same labor group | Generated fallback; `index` selects a seeded candidate. |
| `get_worker_performance` (`tools/registry/labor-performance.ts:111`) | `labor` | labor-performance group at `registry.ts:172` | Generated fallback; exposes role/skill/fatigue/certs and `operatorQualified` via observe views. |

`validateToolArgs` (`runner/tool-validation.ts:39`) enforces the closed schema against Ajv at invoke time; `normalizeToolArgKeys` (`tools/registry-types.ts`) maps persisted snake_case aliases before the handler. `invokeTool` (`runner/dispatcher.ts`) enforces phase/budget/idempotency. **Source-verified.**

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| `machine_operator` is a distinct specialty with `minSkill = 0.6`, label "Field and harvest machinery" | `engine/workforce.ts:28-33` (`WORKER_SPECIALTIES`) | source-verified |
| Closed vocabulary rejects unrecognized specialty ids | `engine/workforce.ts:39-41` (`isWorkerSpecialtyId`) | source-verified |
| Assigning a specialty checks the skill floor (0.6) | `engine/workforce.ts:505-523` (`setWorkerSpecialty`) | source-verified |
| Worker is a `WorkerState` with unique id (at hire) and a `role`, not a `specialty` field | `engine/labor.ts:19-56`; `tools/registry/labor.ts:324-342` | source-verified |
| Specialty is persisted on the worker seam | `engine/workforce.ts:520` via `upsertWorkerSeam` (`engine/task-assignments.ts`) | source-verified |
| `workerAvailable` gates employed/injury/fatigue/hours (not specialty) | `engine/labor.ts:191-198` | source-verified |
| Opening state has no hired labour; hire is required to field the role | `engine/scenario.ts` (no `labour` seed); `tools/registry/labor.ts:94` | source-verified |
| `hire_worker` role list omits `machine_operator` | `tools/registry/labor.ts:107-121` | source-verified |
| Skill at hire is caller-supplied (default 1) unless a market `index` is given | `tools/registry/labor.ts:159-168` | source-verified |
| Worker ids are not in the canonical uniqueness assertion | `engine/state/invariants.ts:787-844` (`assertUniqueIds`) | source-verified |

## Full trace

1. **Registry → provider:** `TOOL_REGISTRY` (`tools/registry.ts:380`) → `providerVisibleTools` (`:520`) → `exportToolSchemas` (`:586`); `manage_workforce` and `hire_worker` are non-placeholder, so they are provider-visible with closed schemas. `installRegisteredToolNames(providerVisibleTools())` at `registry.ts:444` makes these names valid enabling-tool references.
2. **Availability:** `availableToolsForState` (`registry.ts:498`) applies phase + `available` + prerequisite; `hire_worker` is hidden only when external labor is disabled by run config (`labour-management.ts:128`).
3. **Validation / normalization:** `validateToolArgs` (`runner/tool-validation.ts:39`) then `normalizeToolArgKeys` → `invokeToolCore` (`runner/dispatcher.ts`).
4. **Handler:** `manage_workforce` action `specialty` → `setWorkerSpecialty` (`workforce.ts:505`); `hire_worker` → `hireMarketCandidate` (`labour-management.ts:672`) or explicit skill, then `postLedgerEntry` hiring cost and `upsertWorkerSeam` (`tools/registry/labor.ts:347-394`).
5. **Engine mutation:** worker seam `specialty` written; `labour.workers` gains a `WorkerState`; `finance.cashCents` debited; ledger `labor`/`cash` posting.
6. **Scheduler / Night caller:** `operatorQualifiedForOperation` (`engine/scheduler/index.ts:239`) reads `workerSeams[].specialty`; Night `advanceDelegationNight` (`engine/delegation.ts:237`) → `advanceStandingDuties` (`workforce.ts:302`) reads worker state; `runNightDomainPasses` (`engine/labor-system.ts:583`) covers rest/pay.
7. **Persisted state + invariants:** `assertWorkerSeams` (`engine/state/invariants-foundation.ts:390`) enforces bounded seam and unique `workerId`; `assertStateInvariants` (`engine/state/invariants.ts`) runs each tick and on persisted read; worker ids themselves are not in `assertUniqueIds` (finding `F-05`).
8. **Observation / alert:** observe `readiness` view (`engine/observe-views.ts:1922-1933`) publishes `role`, `skill`, `fatigue`, `certifications` and per-operation `operatorQualified`; `crewHint` names `hire_worker` when there are no hands (`engine/observe.ts`).
9. **Ledger / NAV settlement:** hiring posts `labor`/`cash` (`tools/registry/labor.ts:361-377`); wages later post through payroll (`engine/labor-system.ts:865-869`); worker capital is not a direct NAV bucket — only cash and wage liabilities are scored (`engine/scoring.ts#computeNav`).

## Gaps carried to `findings-and-fixes.md`

- `F-01` — specialty and 0.6 floor are not required at work-order binding (stages 3/5).
- `F-05` — caller-supplied `workerId` can collide with `W-owner`; worker ids omitted from the canonical uniqueness assertion.
- `F-07` — caller-supplied `skill` at hire can forge a nominal operator.
- `F-10` — `manage_workforce` cannot hire; `setStandingDuty` takes a `CareTask`, not a field operation.
- `F-11` (Low) — doc drift: `WorkerState.role` vs specialty seam; prompt cites `engine/labor-management.ts` but the file is `engine/labour-management.ts`.
