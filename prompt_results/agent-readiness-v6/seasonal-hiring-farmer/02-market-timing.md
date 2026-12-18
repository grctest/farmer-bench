# Stage 2 — Market timing (`hire_worker action=hire`, phase M/A/E)

**Persona action:** hire into depth ahead of peaks, respecting the seeded pool and the honesty of phase-derived pricing. This is the stage where the persona's edge lives — and where three High findings sit.

**Stage verdict:** **Partially functional.** The mechanic runs end-to-end (seeded pool, candidate selection, surge/desperation cost, unique ids, headcount guard, ledger and worker seam) but three caller-trust defects let an agent buy better/cheaper hands than the seeded market offers: SH-01 (no-index reliability/no-show), SH-02 (default skill 1.0), SH-03 (caller `seasonPhase` pricing). The exported hire schema also omits those keys (SH-08).

## Gate table

| Gate | Status | Basis |
|---|---|---|
| Exposed | **Fail** | Exactly one registry entry (correct: `tools/registry/labor.ts:314`, domain `labor`, phase `M/A/E`, `available: externalLaborAllowed`), provider-visible. Generated schema omits `seasonPhase`, `shiftHours`, `reliabilityScore`, `noShowProb`, `escalationContact`, `compCovered` (SH-08; committed `docs/reference/tools/labor.json`). |
| Reachable | Pass | `externalLaborAllowed` true by default (`labour-management.ts:148-150`; opening state has no `runConfig`, source-verified); no cash besides the $50+ hire cost; cash 10,000,000c opening. |
| Executed | Pass | Dispatcher validation → handler `registry/labor.ts:321-753`; normalized aliases; `postLedgerEntry` and `upsertWorkerSeam` run synchronously. |
| Effective | **Fail (caller-trust)** | Skill (SH-02), reliability/no-show (SH-01) and phase pricing (SH-03) can be caller-authored inside published bands; seed is not authoritative on the no-index path. |
| Observable and recoverable | Pass (partial) | Rejection codes `WORKER_ID_RESERVED`, `HEADCOUNT_EXCEEDED`, `VALIDATION_ERROR`, `CATALOG_REQUIRED`, `WAGE_OUT_OF_BAND`, `DUPLICATE_WORKER`, `INSUFFICIENT_FUNDS` are registered in `tool-codes.ts`; insufficient funds names `borrow_operating_line`. Discarded values are echoed in `ignoredArgs` — but the echo lies about reliability/no-show/seasonPhase still being used (SH-01/03). |
| Settled and durable | Pass | One balanced ledger posting (`labor` debit / `cash` credit, `:684-700`), cash recomputed as `cashCents - HIRING_COST_CENTS` (`:714-717`), `labour.workers` and `workerSeams` persisted; worker id uniqueness and ledger balance guarded by invariants. |
| Repeatable and economical | Fail (exploit) | Repeated no-index calls at reliability 0.98 / no-show 0 and off-peak `seasonPhase` produce a cheaper, better crew than the seed allows (SH-01–03); a retry with a different `workerId` gets a new id (guard is per id). |

## Complete trace

- **Public tool / exact schema:** `hire_worker`, `action: 'hire'`, `phase: 'M/A/E'`, `domain: 'labor'`, `available: externalLaborAllowed` (`registry/labor.ts:314-320`). Handler keys: `workerId`, `role`, `seasonPhase`/`season_phase`, `index`/`candidateIndex`, `skill`, `hourlyWageCents`/`hourly_wage_cents`, `shiftHours`/`shift_hours`, `certifications`/`certs`, `reliabilityScore`/`reliability_score`, `noShowProb`/`no_show_prob`, `escalationContact`, `cdlExemptMiles`, `workersComp` aliases (`:322-611`). Advertised/committed provider keys are the subset listed in SH-08.
- **Registration & availability predicate:** `tools/registry.ts#TOOL_REGISTRY` (single entry), `#providerVisibleTools:968`, `#exportToolSchemas:1157`, `#availableToolsForState:1054`; `isAgentAdmitted` excludes placeholders; `hire_worker` has no `placeholder`. `normalizeToolArgKeys` (`registry-types.ts`) mirrors snake→camel before the handler; `validateToolArgs` (`tool-validation.ts:252`) uses the broad labour validation schema so undeclared-but-known keys still reach the handler.
- **Handler → engine mutation:** headcount guard `employed.length >= OWNER_SPAN_OF_CONTROL (10)` (`:332-341`, `delegation.ts:34`); reserved owner id (`:325-330`); role enum (`:342-356`); phase/pool/candidate (`:360-397`); skill ceiling (`:400-431`); wage band from catalog `bands` (`:434-486`); shift cap 0..12 (`:487-498`); certifications must be empty (`:499-515`); reliability/no-show (`:518-569`); comp flag (`:598-611`); cash precheck (`:612-621`); `WorkerState` (`:622-636`); duplicate id (`:637-641`); `hireWorker(existing, worker)` (`:642-646`); `upsertWorkerSeam` writes reliability/no-show/comp (`:647-659`); `postLedgerEntry` (`:684-700`). `WorkerState.morale = 75` (`:635`).
- **Scheduler / Night caller:** no Night caller for hire; hired hands become slots through `scheduler/capacity.ts#capacityResourcesForState:348-358` (`crew = 1 + employed`, hours discounted by `onboardingHoursFactorForWorker`). Dispatch qualification at `scheduler/index.ts#operatorQualifiedForOperation` (skill floor, specialty, 1.5× shift cap).
- **Persisted state and invariants:** `state.labour.workers`, `state.workerSeams`, `state.extendedSystems.labourManagement`, `state.ledger`, `state.finance.cashCents`. `engine/state/invariants.ts:1438-1439` enforces unique labour worker ids; ledger balance via `assertLedgerBalanced`.
- **Observation / alert:** response echoes `hiringCostCents`, `urgencyPremiumCents`, `seasonPhase`, `clockDerivedSeasonPhase`, `surgeMultiplier`, `marketPoolSize`, `wageBasis`, `marketIndex`/`marketSkill`/`marketReliabilityScore`/`marketWageAskCents`, `onboardingDays`, `rampDaysRemaining` (`:720-752`); `get_hire_market` publishes the pool/origin (`:923-938`). Observation `crewHint` points new farms to `hire_worker`.
- **Ledger / NAV settlement:** hiring cost is a `labor` expense debited against `cash` (`:684-700`); it lowers holding and forced NAV through cash once. No receivable is created.

## Evidence matrix

| Claim | Evidence class | Symbol |
|---|---|---|
| Seeded pool size and candidate fields | source-verified | `labour-management.ts#hireMarketPoolSize:613`, `#hireMarketCandidate:711` |
| Surge 1.35/1.4/1.25 and low-reliability upcharge | source-verified | `labour-management.ts:562-569,671-684` |
| Hiring cost posted once to labor/cash | source-verified | `registry/labor.ts:684-717` |
| Headcount and duplicate-id guards | source-verified | `registry/labor.ts:325-341,637-641` |
| Wage band from catalog, not caller | source-verified | `registry/labor.ts:434-486` |
| Default skill bypasses ceiling | source-verified | SH-02; `registry/labor.ts:400-424` |
| Caller reliability/no-show accepted on no-index path | source-verified | SH-01 (H-02); `registry/labor.ts:518-569`, `task-assignments.ts:432-438` |
| Caller phase prices the hire | source-verified | SH-03; `registry/labor.ts:360-380,587-591` |
| Hire schema omits handler keys | source-verified + committed-artifact | SH-08; `docs/reference/tools/labor.json` |

Runtime behavior was **not re-probed**; a fixed-seed dispatcher probe was not authorized. Nothing here claims a hire call succeeded at runtime.
