# Stage 2: Prevention

## Verdict

**Partially functional.** Vaccination and predation helpers are live; a paid husbandry task is not itself proof of immunity, and predation Night runs owner-only.

## Public surface and trace

- **Public tool / action:** husbandry_task task=vaccinate, schedule_health_programme/run_herd_diagnostic, manage_predation register|install|hygiene|dispose
- **Exact schema / aliases:** Action aliases via livestock/registry entries; predationToolEntries in tools/registry/predation.ts.
- **Registration & availability predicate:** herdHealthToolEntries (registry/herd-health.ts), predationToolEntries (registry/predation.ts).
- **Handler:** Vaccination consumers in tools/registry/animal-care.ts:515, :727; herd-health-programme.ts:312.
- **Engine mutation:** vaccinateHerd (livestock-disease.ts), vaccineEfficacy (vaccine-efficacy.ts:6), recordTreatment.
- **Scheduler / Night caller:** advancePredationNight (predation.ts:595) via createLaborSystem (labor-system.ts:696).
- **Persisted state & invariants:** herd disease/treatments, extendedSystems predation, vaccine cold chain.
- **Observation / alert:** herdDecisionProjection; notices for hygiene/predation.
- **Ledger / NAV settlement:** Task cost via labor ledger; efficacy influences disease outcome.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Multiple entries, no duplicate named tool (source-verified). |
| Reachable | Certification/qualified worker gates on some tasks (source-verified). |
| Executed | Handlers call engine; no probe. |
| Effective | Efficacy feeds disease outcome (source-verified). |
| Observable | Vaccine data in status (source-verified). |
| Settled | Labour cost posted (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| vaccinateHerd wired into disease tick | source-verified | livestock-disease.ts#vaccinateHerd |
| vaccineEfficacy derived from fridge excursions | source-verified | vaccine-efficacy.ts:6-8 |
| Predation Night has owner-only caller | source-verified | labor-system.ts:696 |

## Notes

No additional stage-specific notes.
