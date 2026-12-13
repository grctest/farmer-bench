# Stage 9 - Interaction with fields, herds, machines and staff

Verdict: **Functional.** Certification reads field/herd work as evidence and touches sale channels; it does not mutate inventory or depend on labour capacity.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Field evidence must match field history or a completed work order | `certificationEvidenceCorroborated:473-515` | source-verified |
| Herd evidence must match a dated procedure | `:485-497` | source-verified |
| Future-dated evidence is rejected | `:478-484` | source-verified |
| Enrollment is practice-gated on state (welfare, grazing, habitat) | `certificationPracticeReady:387-464` | source-verified |
| Pollinator requires a low-drift ticket or habitat work | `:430-456`; `certificationLowDriftTicketRecorded:316-340`; `certificationHabitatWorkRecorded:342-376` | source-verified |
| Enrolling does not mutate inventory |
 | `apply_certification` writes ledger, cash and certifications only (`registry/certification.ts:196-228`) | source-verified |
| No labour or machine capacity dependency | `registry/certification.ts` imports no labour/machinery module; audit has no capacity input | source-verified |
| Every sale outlet resolves the same certification status | six call sites of `resolveCertificationSale` share the engine function | source-verified |

## Trace

Field/herd work -> record corroboration -> completeness -> sale premium. Practice gates read fields, herds, forage and ecosystem records.

## Notes

- The corroboration check ties records to actual work, which is a strong anti-forgery gate - except duplicates (CERT-01).
- Premium is resolved per sale from the same persisted application status, so switching outlets cannot launder a suspension.
