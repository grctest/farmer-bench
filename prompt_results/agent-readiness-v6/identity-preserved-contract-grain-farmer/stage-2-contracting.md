# Stage 2 — Contracting

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

sign_specialty_contract (M/A/E) and file_specialty_document (M/A/E) create the programme contract and file only published document ids; sign_marketing_contract remains the separate forward family.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/markets-specialty.ts#sign_specialty_contract / #file_specialty_document — markets, M/A/E` | one entry each; orders 31.5 and 31.6 | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor + COMMON_TOOL_ARG_KEYS` | programme/programmeId admitted; deliverySlot/deliveryDay/priceBasis absent | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs + src/farmbench/tools/registry.ts#withRequiredArgs` | file_specialty_document has required contractId and document alternatives; sign has none | source-verified |
| Handler | `src/farmbench/tools/registry/markets-specialty.ts#sign_specialty_contract` | validates slot regex and deliveryDay 1..365; appends contract and scheduled delivery | source-verified |
| Engine mutation | `src/farmbench/engine/specialty-contracts.ts#specialtyProgrammePremiumCentsPerBu / #specialtyProgrammeTerms` | premium, tolerance and document list derived from published terms | source-verified |
| Scheduler / Night caller | `N/A — contract signing is synchronous, no work order or Night pass` | no scheduler dependency | source-verified |
| Persisted state / invariants | `src/farmbench/tools/registry/markets-specialty.ts#withSignedContracts` | signedSpecialtyContracts + scheduled item persisted | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts#scheduledDeadline` | scheduled delivery item appears in short-horizon deadlines | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | no cash posting at signing; settlement posts later | source-verified |

## Positive path

A known programme id yields a SPEC- contract with terms-derived premium/tolerance, a SPEC-DELIVERY- scheduled item, and file_specialty_document accepts only documents listed in terms.documents; duplicate file calls are idempotent.

## Negative / guard path

Bad deliverySlot regex or deliveryDay outside 1..365 returns VALIDATION_ERROR; unknown programme returns UNKNOWN_PROGRAMME with enablingTool get_specialty_terms; unknown contract returns UNKNOWN_CONTRACT with enablingTool sign_specialty_contract; unpublished document returns VALIDATION_ERROR with accepted list.

## Exact citations

- `src/farmbench/tools/registry/markets-specialty.ts#sign_specialty_contract`
- `src/farmbench/tools/registry/markets-specialty.ts#file_specialty_document`
- `src/farmbench/engine/specialty-contracts.ts#specialtyProgrammeTerms`
- `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V25-03 | Medium | provider schema omits three handler arguments. |
| V25-06 | Low | repeated signing of one programme is not deduplicated. |
