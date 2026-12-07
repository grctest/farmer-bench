# Stage 6 - Documents and gates

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Documents filed per programme | `file_specialty_document` validates against the terms list | `src/farmbench/tools/registry/markets-specialty.ts:560` | source-verified |
| Document must be published | `terms.documents.includes(document)` | `src/farmbench/tools/registry/markets-specialty.ts:583` | source-verified |
| Missing documents block settlement | `missing` list -> refusal with `enablingTool:'file_specialty_document'` | `src/farmbench/tools/registry/markets-specialty.ts:1030` | source-verified |
| Cleanout evidence changes eligibility | `cleanoutEvidenceStatus` feeds `specialtyIdentityGates` | `src/farmbench/engine/specialty-contracts.ts:1238` | source-verified |
| Cleanout failure blocks | `IDENTITY_GATES_FAILED` with `failed` list | `src/farmbench/tools/registry/markets-specialty.ts:1219` | source-verified |
| Florist grade gate | cull is not accepted for the florist programme | `src/farmbench/tools/registry/markets-specialty.ts:1123` | source-verified |
| Florist crop/unit gate | programme unit and crop allow-list checked | `src/farmbench/tools/registry/markets-specialty.ts:1095` | source-verified |

## Trace

Settlement first requires a lot, saleable unit and lien clearance, then for a processed lot the finished-good gate, then programme resolution. A flower lot must resolve to the florist programme, must be in `bunch`, must be in the allowed crop list, and must carry an accepted non-cull florist grade. A bound contract must have every required document filed. Identity gates then run from state; a failure returns `IDENTITY_GATES_FAILED` with the failed gate names and `sample_lot` as the enabling tool.

## What works

Missing paperwork, wrong unit, wrong crop and cull grade all block before cash, with named reasons.

## What is broken

Nothing in this stage; the variety gate weakness is covered in Stage 3.

## Fix

None.
