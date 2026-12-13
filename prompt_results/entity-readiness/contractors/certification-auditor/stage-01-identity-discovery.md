# Stage 1 - Identity, service ID and discovery

Verdict: **Partially functional.** The programs and tools are discoverable; there is no inspector provider, and the catalog terms differ from the prompt copy.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Six programs load from one catalog | `src/farmbench/catalog/data/certifications/certifications.json`; `catalog/certifications.ts#parseCertificationCatalog` | source-verified |
| A seventh one-season profile is appended when absent | `certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION:29-41`, `#certificationsWithTransitional:175-184` | source-verified |
| Program terms are published to the agent | `get_certifications` `availablePrograms` (`registry/certification.ts:407-425`) | source-verified |
| Tools registered exactly once | `apply_certification`, `log_certification_record`, `get_certifications` (certification.ts); `reinstate_certification` (compliance.ts:1036) | source-verified |
| No `hire_inspector` tool | grep of `src/` and `lat.md/` returns none | source-verified |
| Audits are seeded, not booked | `apply_certification` description (`registry/certification.ts:86`); `certificationAuditFires` seed-based | source-verified |
| Catalog transition years for welfare/grass_fed/pollinator are 0 | `certifications.json` entries | source-verified |
| Prompt claims 1/1/2 for those programs | prompt text, section 2 | historical |

## Trace

`TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `get_certifications` publishes definitions from the catalog context -> `apply_certification` enrolls.

## Notes

- The missing inspector is a provider-identity gap, not a broken loop: the audit is a seeded process (CERT-05).
- Program numbers: premium and fee match the prompt; transition years do not (CERT-06).
