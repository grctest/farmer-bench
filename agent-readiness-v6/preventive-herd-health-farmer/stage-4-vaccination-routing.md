# Stage 4 — Vaccination routing

## Stage verdict

Partially functional. Programme vaccination now rolls cold-chain efficacy, writes efficacy to the vaccination record and is deduplicated by interval/expiry; care-ledger stamping is absent and no runtime replay of duplicate doses was executed (source-verified; runtime not re-probed).

## Scope

Compare `run_herd_diagnostic kind=vaccinate`, `husbandry_task task=vaccinate` and `manage_livestock action=call_vet`: pathogen/efficacy records, cold-chain roll, duplicate vaccination/charges, care-ledger writes and disease-risk consumers.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `run_herd_diagnostic` (`herdHealthToolEntries`), `husbandry_task` (`animalCareToolEntries`), `manage_livestock` (`livestock.ts`). | source-verified |
| Provider schema / fallback / aliases | `kind=vaccinate`, `pathogen`, `task`. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Herd-health, animal-care and livestock invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` :191-214 (efficacy roll via `vaccineEfficacy`), `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` (:210-238, interval/expiry dedup and stored efficacy); `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy`. | source-verified |
| Scheduler / Night caller | `advanceHerdDisease` consumes stored efficacy at `livestock-disease.ts:181`; `advanceHerdWorkNight` rolls fridge excursions. | source-verified |
| Persisted state / invariants | `herd.vaccinations` (capped 5) with efficacy/expiry; `assertStateInvariants`. | source-verified |
| Observation | `get_herd_health_status` coverage; disease/quarantine notices. | source-verified |
| Ledger / NAV / scoring | Veterinary charge via `postLedgerEntry`. | source-verified |

## Positive path

A effective cold-chain roll stamps a vaccination record with efficacy; `advanceHerdDisease` applies it to infection risk and a repeat dose inside the interval is ignored.

## Negative / guard path

An excursion-degraded fridge lowers efficacy and may make the dose ineffective; no care-ledger task is stamped by the programme path (PHH-11).

## Citations

`src/farmbench/engine/herd-health-programme.ts:191-214`; `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` (:210-238), `#vaccinationCoverageFor` (:46-64); `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy`; `src/farmbench/engine/care.ts#recordCareTask`.

## Stage findings

- **PHH-11 — Low — still-open:** programme vaccination never calls `recordCareTask`; see findings-and-fixes.md.
