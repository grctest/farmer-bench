# Stage 4 — Vaccination routing — preventive herd-health farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `run_herd_diagnostic kind=vaccinate` | kind, pathogen, herd | herdHealthToolEntries | `vaccinateHerd` records pathogen/efficacy and charges | cold-chain roll at Night | duplicate doses rejected | source-verified |
| `husbandry_task task=vaccinate` | action, herd | animalCareToolEntries | alternate care-ledger route | none | care stamp | source-verified |
| `manage_livestock action=call_vet` | herd, reason | livestock registries; new `call-vet.ts#callVetLivestock:18` | records vet outcome and charge | none | no care stamp | source-verified |

## Complete trace

Pathogen matching, minimum interval and efficacy authority are live in `vaccinateHerd`, and duplicate doses/charges are rejected. The new `call-vet` route (added in `d65e9624`) broadens access, but none of the programme/vet routes writes a care record; PHH-11 is raised here.

## Findings raised in this stage

- **PHH-11 (Low) — no care stamp on programme or vet vaccination.**
