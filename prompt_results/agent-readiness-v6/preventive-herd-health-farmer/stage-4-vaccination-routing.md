# Stage 4 — Vaccination routing (preventive herd-health farmer)

**Stage verdict: Partially functional.** Three public routes write pathogen/efficacy records or care/vet charges, and disease risk consumes a coverage-derived multiplier. Programme diagnostics do not stamp the care ledger, so neglect health penalties are not credited. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `run_herd_diagnostic kind=vaccinate` | kind, operator, `allowEarly` | `herdHealthToolEntries` | `vaccinateHerd` `src/farmbench/engine/livestock-disease.ts:237`: min interval, expiry `year+1`, efficacy from `vaccineEfficacy` | disease Night reads coverage | task result | source-verified |
| `husbandry_task task=vaccinate` | task, herd, operator | `animalCareToolEntries` `src/farmbench/tools/registry/animal-care.ts:301` | `recordCareTask` `src/farmbench/engine/care.ts:368` | care-driven health penalty | care status | source-verified |
| `manage_livestock action=call_vet` | action | husbandry layer | vet fee and care stamp | — | notices | source-verified |
| `vaccineEfficacy` | engine helper | `src/farmbench/engine/vaccine-efficacy.ts:6` | `max(0, 1 - excursions*0.1)` | consumed by vaccinate route | fridge status | source-verified |

## Complete trace

`vaccinateHerd` refuses a repeat dose inside `VACCINATION_MIN_INTERVAL_DAYS`, writes `pathogen`, `expiresDay/expiresYearIndex` and a bounded efficacy, and caps stored records. The programmatic route passes `vaccineEfficacy(state)` so cold-chain excursions reduce protection; the care route writes a care stamp which feeds `herdIsNeglected`/`careStatus`. However `runHealthDiagnostic` never calls `recordCareTask`, so a completed programme vaccination is not a care-ledger event: a herd can be fully vaccinated in the programme yet register as neglected in care terms (PHH-11). Duplicate charges are prevented by the due gate, not by the care stamp.

## Findings raised in this stage

- **PHH-11 (Low):** programme diagnostics/vaccination do not stamp `recordCareTask`.
