# Stage 6 - Tools

Are `specialtyMarketToolEntries` exposed and routed by the dispatcher?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Export | `specialtyMarketToolEntries` (`src/farmbench/tools/registry/markets-specialty.ts`, array through `:1635`) | source-verified |
| Registry import | `src/farmbench/tools/registry.ts:82` | source-verified |
| Registry spread | `src/farmbench/tools/registry.ts:167` | source-verified |
| Tool count | 6 entries: sign, file document, sample, record isolation, get terms, settle (grep `name: '`) | source-verified |
| Availability | no per-tool availability predicate; phase `M/A/E` (settle/sign) or similar | source-verified |
| Schemas | `schemaWithExtraArgs` used where the generated vocabulary is incomplete (`markets-specialty.ts:86`, `:631`) | source-verified |

## Trace

`specialtyMarketToolEntries` is composed into the global tool registry. Each entry is a full handler, not a placeholder. The schema-extra helper adds named keys without editing the generated vocabulary, and every handler re-validates its own inputs (lot id, contract id, document id, distance, quantity).

## Result

Functional. All six tools are exposed and routed.
