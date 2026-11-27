# Stage 1: Identity, hiring and discovery

## Claim under audit

Verify a flower-cutting specialty exists, hiring produces a real WorkerState, and the hiring tools are exposed exactly once with exact schemas.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `TOOL_REGISTRY` uniqueness/schema plumbing | source-verified | `TOOL_REGISTRY` asserts name uniqueness at module load (`tools/registry.ts:578-644`); `providerVisibleTools()` hides placeholders (`:736-738`); `exportToolSchemas()` emits closed schemas (`:802-834`); `availableToolsForState()` filters phase/availability/domain (`:714-733`). |
| `WORKER_SPECIALTIES` | source-verified | Only `milker`, `stockperson`, `machine_operator`, `spray_hand` (`workforce.ts:29-34`); no flower-cutting specialty. |
| `hireMarketCandidate`/`hireWorker` | source-verified | Both live in `labour-management.ts` and are exposed by `tools/registry/labor.ts:311` (`hire_worker`); no `labor-management.ts` file exists — the prompt's misspelled citation is documentation drift (Low). |
| `WorkerState` fields | source-verified | `labor.ts` carries `skill`, `hourlyWageCents`, `shiftHours`, `fatigue`, `payAccruedCents`, `employed`, `certifications`; `assertWithholdingReconciled` at `:221`. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization); all runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `hire_worker` / `manage_workforce action=hire` | single registry entries; `registry.ts` uniqueness assertion | `hireMarketCandidate`→`hireWorker` builds persisted worker | none | `state.labour.workers`; `assertReputation` not involved | `crewHint` → `hire_worker` from `buildObservation` | hiring cost ledger posting | `labour-management.ts#hireMarketCandidate`, `tools/registry/labor.ts:311` | source-verified |
| Specialty | `manage_workforce action=specialty` | registry single entry | `setWorkerSpecialty` only accepts the closed set | none | worker seam specialty | published skill floors | none | `workforce.ts#WORKER_SPECIALTIES` | source-verified (absent cut specialty) |

## Verdict

**Not functional (identity).** Hiring and worker persistence are live, but no flower-cutting specialty exists source-verified — the core worker identity for this entity is absent. No runtime probe.

## Findings raised by this stage

### F-02 — High — No flower-cutting specialty or operation mapping

`WORKER_SPECIALTIES` contains only `milker`, `stockperson`, `machine_operator`, `spray_hand` (`workforce.ts:29-34`); `SPECIALTY_FOR_OPERATION` maps no flower-cut operation (`scheduler/index.ts:234-254`) and `WORK_ORDER_OPERATIONS` has no flower-cut value (`scheduler/work-orders.ts:16-45`). `operatorQualifiedForOperation` therefore grades a cut as an unmapped field operation, so an unspecialized hand can bind it while a genuine cutter cannot be distinguished.

**Fix:** Add `flower_cutter` to `WORKER_SPECIALTIES` with a published `minSkill`; add `flower_cut` to `WORK_ORDER_OPERATIONS` and map it to `flower_cutter` in `SPECIALTY_FOR_OPERATION`.

**Positive regression:** A worker with `flower_cutter` binds a cut; a random hand is refused `UNQUALIFIED_OPERATOR`.

**Negative regression:** Any worker binds a cut without a specialty; the test must fail after the fix.

## Regression scenarios

Positive: hire a worker and assign `flower_cutter`. Negative: assign an unlisted specialty and expect `VALIDATION_ERROR`; today `flower_cutter` is unlisted, which is the finding.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed; see the evidence matrix.
