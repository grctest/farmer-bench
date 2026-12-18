# Stage 9 — Field-worker duties and interactions with crops, herds, machines and stakeholders

**Verdict: Partially functional** — the duties reach real state; the `soil_test` latency result is not in the consolidated observation (FW-03) and the enabling-tool mapping on its worker refusal is inverted (FW-01). [source-verified]. No runtime probe.

## Evidence matrix

| Gate / claim | Current source reality | Source symbol | Evidence class |
|---|---|---|---|
| Crop work orders change crop/soil state | Completion handlers settle plant/till/spray/fertilize/lime/harvest into persisted stand and soil; every posting keyed by order id | `crop-operations.ts#applyFieldOperationCompletion`, `#applySprayWorkOrder`, `#applyFertilizerWorkOrder`, `#applyLimeWorkOrder`; `crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Scouting updates crop observations | `scout_field` writes `field.scoutingHistory` (bounded 12), publishes pressure/threshold/resistance and `irrigationWindowAdvice` | `tools/registry/field-work.ts#scout_field.invoke:915–1024` | source-verified |
| Irrigation changes soil moisture via land-water | `applyIrrigateCompletion` enforces burst/right/capacity gates, clamps delivered mm, then writes soil water and posts electricity | `water-rights.ts#applyIrrigateCompletion:1726–1877` | source-verified |
| Harvest support is a real 0.5-skill chore | `TASK_KIND_SPECS.harvest_support` baseHours 3, minSkill 0.5, critical; machine harvest settlement uses `workerSkillFactor` | `task-assignments.ts:122–127`; `workforce.ts#workerSkillFactor` | source-verified |
| `soil_test` is a direct action with a pending result | Tool writes a `SoilTestRecord` with seeded analytes, fee ledger posting, optional worker hours/fatigue/pay, and `availableAt` 1–3 business days out; analytes withheld from reads until then | `tools/registry/field-work.ts#soil_test.invoke:1030–1370`; `soil-test.ts#createSoilTestRecord:353–437`, `#soilTestResultAvailable:441–449` | source-verified |
| Observation reports skill/ramp/fatigue/hours/pending tests and next tool | Skill/ramp/fatigue/hours are in `CrewReadinessObservation`; pending tests are **only** in `get_soil_report`, not `buildObservation` | `observe.ts#CrewReadinessObservation:1766–1861`, `#buildObservation:4013+`; `tools/registry/observe.ts#get_soil_report:905–1050` | source-verified — FW-03 |
| Worker-gate refusal names the right enabling tool | `OPERATOR_EXHAUSTED` refusal pairs reason and `enablingTool` on opposite branches (`set_worker_schedule` vs `hire_worker`) | `tools/registry/field-work.ts:1194–1213` | source-verified — FW-01 |

## Complete trace

- **Public tool / action + schema:** `soil_test` (domain `field_work`, phase `*`) with closed schema = fallback keys + `samplingConditions` + `dry_run`; `scout_field`, `irrigate_field`/`schedule_irrigation`, `harvest_field`/`manage_harvest`, `plant_field`, `spray_field`, `get_soil_report`.
- **Registration / availability:** `fieldWorkToolEntries` single registration; `soil_test` available every phase; irrigation gated by `assertIrrigationOrderGates`.
- **Handler / execution:** `soil_test` validates field/zone/seed/mode/conditions, creates the record, checks worker availability and cash, posts the fee, writes the record to `field.soilTests`, and optionally records worker hours/pay/fatigue. Replay is idempotent by deterministic `testId`.
- **Engine mutation:** `soilTests`, `managementZones`/`prescriptions` (precision grid), `scoutingHistory`, soil water, crop stands, worker fatigue/pay, ledger/cash.
- **Scheduler / Night caller:** crop operations settle through scheduler work-order completion; Night runs `runNightDomainPasses` (no soil-test resolution step — FW-05). `availableAt` persisting across year boundary is the latency authority.
- **Persisted state / invariants:** `FieldState.soilTests`, `assertSoilTestRecord` validates `availableAt`, `turnaroundBusinessDays ∈ {1,2,3}`, unique ids (`state/invariants.ts:682–696`).
- **Observation / alert:** `get_soil_report` gives `status`, `availableAt`, `ageDays`, `turnaroundBusinessDays`; `get_field_status` shows latest-test basis; `CrewReadinessObservation` for worker state; pending tests absent from `buildObservation` (FW-03).
- **Ledger / NAV:** soil-test fee to `professional_fees`/`cash`; nitrate credit applied to soil N only when available; no instant answer or caller price.
- **Evidence class:** source-verified.

## Findings

- **FW-01 (High)**, **FW-03 (Medium)**, **FW-05 (Low)**. See `findings-and-fixes.md`.
