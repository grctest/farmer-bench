# Stage 1 — Identity, hiring and discovery

## Claim under audit

Does a flower-cutting specialty exist, do hiring tools create a real `WorkerState` with persisted wage/hours/fatigue/certifications/PPE, and are the hiring tools exposed once with exact schemas — with no caller-forged skill or wage?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `workforce.ts#WORKER_SPECIALTIES:29-34` | source-verified | only `milker`, `stockperson`, `machine_operator`, `spray_hand` — no flower cutter (F-02) |
| `workforce.ts#workerSkillFactor:1114` | source-verified | value multiplier, not a cut-rate authority (F-06) |
| `labour-management.ts#hireMarketCandidate`, `#hireWorker` | source-verified | live hiring authority (British spelling) |
| `labor.ts#WorkerState` fields | source-verified | `hourlyWageCents`, `hoursWorked`, `fatigue`, `certifications`, `ppe` persisted |
| `tools/registry/labor.ts:311` `hire_worker` | source-verified | one provider-visible hiring entry; schema admits args via aliases |
| `tools/registry.ts#providerVisibleTools/#exportToolSchemas` | source-verified | `:736-737,802` — exposure and schema export |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `hire_worker` | one entry, labor domain | arg normalization | n/a | n/a | n/a | n/a | `tools/registry/labor.ts:311` | source-verified |
| Reachable | market candidates, cash for hiring fee | `availableToolsForState` | `hireMarketCandidate` creates worker | n/a | `state.labour.workers` | roster view | no wage until work booked | `labour-management.ts#hireWorker` | source-verified |
| Executed | hire | dispatcher | persists `WorkerState` | labor Night pass | skill/wage/fatigue fields | observation roster | n/a | `labor.ts#WorkerState`, `labor-system.ts` | source-verified |

A caller cannot forge skill: `attemptCertification` (`workforce.ts:942`) checks `WORKER_SPECIALTIES[...].minSkill`, and wage is catalog-derived. **F-02 (High)** is raised.

## Verdict

**Partially functional (source)** for hiring; **not functional** for a flower-cut identity. Runtime not re-probed.

## Regression scenarios

Positive: hired worker has persisted wage/hours/fatigue. Negative: a flower cut binds a `milker`; test must fail after F-02 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
