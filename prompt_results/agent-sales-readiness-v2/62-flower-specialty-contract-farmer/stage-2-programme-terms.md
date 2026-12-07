# Stage 2 - Programme terms

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Terms table is the single source | `SPECIALTY_PROGRAMME_TERMS` | `src/farmbench/engine/specialty-contracts.ts:684` | source-verified |
| Florist row present | `programmeId: FLORIST_PROGRAMME_ID`, name "Recurring florist bunch contract" | `src/farmbench/engine/specialty-contracts.ts:1010` | source-verified |
| Premium is per bunch | `premiumCentsPerBu: 18` with `unit: bunch` | `src/farmbench/engine/specialty-contracts.ts:1020` | source-verified |
| Shortfall rate published | `shortfallPenaltyCentsPerUnit: 15` | `src/farmbench/engine/specialty-contracts.ts:1036` | source-verified |
| Crop scope | `allowedCropIds: ['cut_flowers','sunflower_flowers']` | `src/farmbench/engine/specialty-contracts.ts:1037` | source-verified |
| Signing reads the table | `specialtyProgrammeTerms(programmeId)` | `src/farmbench/tools/registry/markets-specialty.ts:413` | source-verified |

## Trace

Signing resolves the programme id (caller first, then persisted lot/field identity) and reads the terms from the same table the settlement and tools use. The florist row carries `unit: bunch`, two slots, recurring, a shortfall rate and a crop allow-list.

## What works

The programme terms are real catalog-style data with one authority, and the florist row is present.

## What is broken

Nothing functional. The audit prompt's premise that only grain/IP programmes exist is stale (F62-4).

## Fix

None required.
