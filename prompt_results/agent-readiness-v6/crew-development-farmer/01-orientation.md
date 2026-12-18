# Stage 1 — Orientation

**Stage verdict: Fully functional** (technical support only; runtime not re-probed).

The agent can see every field of the worker record before acting. No hidden-state lookup is required for id, role, skill, fatigue, certifications, spend limit, specialty, duties, quality, reliability or review discipline.

## Public surface and availability

| Tool / action | Registration | Phase / availability | Schema source |
|---|---|---|---|
| `get_hire_market` | `src/farmbench/tools/registry/labor.ts:883` (`laborToolEntries`, spread once via `registry.ts:190`) | `*`; hand-written closed schema with `seasonPhase`, `season_phase`, `index`, `dry_run` | hand-written |
| `get_worker_performance` | `src/farmbench/tools/registry/labor-performance.ts:111` (`laborPerformanceToolEntries`, spread once via `registry.ts:192`) | `*`; `readOnly: true`; generated schema, `worker_id`/`workerId` | `input-schema-fallbacks.json` → `fallbackArgKeysFor` |
| `manage_workforce action=gaps` | `src/farmbench/tools/registry/workforce.ts:33` (single `manage_workforce` entry, `order: 98.1`) | `M/A/E`; no availability predicate (always registered); generated schema admits `action`, `verb` | `input-schema-fallbacks.json` → `fallbackArgKeysFor` |
| observation `readiness` | `src/farmbench/engine/observe.ts:3337` built at `:4625`; assembled by `src/farmbench/engine/observe-views.ts:4571-4759` | every provider round via `buildObservation` | n/a (read view) |

Duplicate-registration check: `TOOL_BY_NAME` is a frozen index that throws on duplicates at module load (`src/farmbench/tools/registry.ts:908`), and `laborTrainingToolEntries` is nested inside `laborToolEntries` (`labor.ts:2261`) rather than registered again at the root. Source-verified: no shadow or placeholder entry for any of the three tool names; all are `providerVisibleTools()` (no `placeholder: true`).

## Evidence matrix

| Gate | Verdict | Evidence (class) |
|---|---|---|
| Exposed | Pass | exactly one registry entry each; phase/domain correct; provider-visible; schemas admit the no-arg reads and `action` verb **source-verified** |
| Reachable | Pass | no employed-worker gate on reads; `gaps` is a pure read of `standingDutiesFor`/`standingDutyAlerts`; `crewHint` from `crewStrategyHint` names `hire_worker` on an empty farm **source-verified** (`observe.ts:4379`, `labor.ts:41`) |
| Executed | Pass | handlers are pure projections; dispatcher admits in all phases (`dispatcher.ts#invokeToolCore`) **source-verified** |
| Effective | Pass | publishes state truth; no mutation, so no variable to change **source-verified** |
| Observable/recoverable | Pass | `readiness.crew` carries role, skill, fatigue, `certifications`, `certAttempts`, `nextAttemptDay`, `spendLimitCents`, `qualifiedOperations`, `specialty`, `dutyCount`, `overdueDutyIds`, `dutyStatus`, `standingDuties[]` with `enablingTool`, `lastHoursWorked`, `payAccruedCents`, `withheldPayCents`, `performance`, `noShowProb`, `reviewThreshold`, `autoVerify`, `taskReviewScore` **source-verified** (`observe-views.ts:4691-4758`; interface `observe.ts:1767-1860`) |
| Settled/durable | Pass (n/a) | read-only view; no posting **source-verified** |
| Repeatable/economical | Pass | all reads idempotent, no cash effect **source-verified** |

## Trace

- **Handler → engine:** `get_hire_market` calls `hireMarketPoolSize` (`labour-management.ts:613`) and `hireMarketCandidate` (`:711`) with seed `context.seed`, season phase and week index, returning seeded `skill`, `reliabilityScore`, `wageAskCents` (`labor.ts:917-937`). `get_worker_performance` calls `workerPerformanceReport` (`worker-performance.ts:368`) and `delegationQuality` (`:62`), plus `failedReviewWithholdingCents` (`labor.ts:477`), exposing `failedReviewTaskIds` and `enablingTool: 'verify_task'` when a review is outstanding (`labor-performance.ts:126-146`). `gaps` maps `standingDutiesFor(state).duties` and `standingDutyAlerts(state).map(a => a.id)` (`workforce.ts:217`, `:855`).
- **Persisted state / invariants:** worker records live on `state.labour.workers`; worker record extensions on `state.workerSeams`; rosters on `state.extendedSystems.standingDuties` and `.sprayStandingDuties` (`workforce.ts:185-191`). `assertStandingDutiesState` checks caps, unique duty/completion ids, valid task/interval/day and known specialty/non-negative authority counters (`invariants-extra.ts:1744-1800`), invoked from `state/invariants.ts:156` inside `assertStateInvariants`.
- **Observation/alert:** `crewHint` and per-duty `enablingTool: 'manage_workforce'` are published; `standingDutyAlerts` returns `rosters:<dutyId>` events with `enablingTool: 'manage_workforce'` (`workforce.ts:871-877`).
- **Settlement:** none in this stage; `get_worker_performance` reports `reviewWithheldCents` as an already-settled escrow figure (`labor.ts:477`), not a new posting.

## Notes / limitations

- The committed provider-schema artifact `docs/reference/tools/labor-4.json` shows `get_worker_performance`-style generated surfaces are narrow; however `worker_id` survives the description filter and is mirrored to `workerId` by `normalizeToolArgKeys` (`registry-types.ts:288`, dispatcher `:1361`), so the read is expressible. **committed-artifact + source-verified**.
- No runtime probe: the readiness view was not observed in a live 365-day session.
