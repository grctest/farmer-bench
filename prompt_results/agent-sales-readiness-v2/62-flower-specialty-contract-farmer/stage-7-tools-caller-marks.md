# Stage 7 - Tools and caller marks

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Specialty tools registered | `...specialtyMarketToolEntries` | `src/farmbench/tools/registry.ts:167` | source-verified |
| Entries exported | `specialtyMarketToolEntries` | `src/farmbench/tools/registry/markets-specialty.ts:368` | source-verified |
| Sign tool | `sign_specialty_contract` | `src/farmbench/tools/registry/markets-specialty.ts:372` | source-verified |
| Settle tool | `settle_specialty_contract` | `src/farmbench/tools/registry/markets-specialty.ts:811` | source-verified |
| Caller programme label is not trusted | resolves from state identity before caller label | `src/farmbench/tools/registry/markets-specialty.ts:386` | source-verified |
| Caller grade/variety ignored | appended to `ignoredArgs` | `src/farmbench/tools/registry/markets-specialty.ts:1358` | source-verified |
| Caller price ignored | `priceCentsPerUnit` appended to `ignoredArgs` | `src/farmbench/tools/registry/markets-specialty.ts:1325` | source-verified |

## Trace

The tools are part of the registry and thus the dispatcher surface. The identity used at settlement is rebuilt by `deriveIdentityRecord` from state; caller arguments for programme, grade, variety, variety approval, cleanout hours, off-type, isolation and premium are echoed back as ignored and never applied.

## What works

Forged identity marks and price marks are reported, not trusted.

## What is broken

Nothing functional. `deriveIdentityRecord` is module-private, so the prompt's citation of it as an exported symbol is stale (F62-5).

## Fix

None in code; correct the design reference.
