# Stage 6: Tools

Are `specialtyMarketToolEntries` exposed and routed by the dispatcher?

## Design intent

lat.md/tool-domains#Registry groups and #Schema fallbacks.

## Source-verified evidence

- `specialtyMarketToolEntries` (`markets-specialty.ts:396`) registers `sign_specialty_contract` (`:400`), `file_specialty_document` (`:588`), `sample_lot` (`:653`), `record_isolation` (`:726`), `get_specialty_terms` (`:793`), `settle_specialty_contract` (`:839`); spread at `src/farmbench/tools/registry.ts:77,163`.
- Explicit provider schemas exist for `sample_lot` (`:659`) and `settle_specialty_contract` (`:845`) via `schemaWithExtraArgs`; `documentId`, `lotId`, `programmeId`, `sessionId` are in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:678-834`).
- `sign_specialty_contract`, `file_specialty_document`, `record_isolation` and `sample_lot` have no per-tool JSON fallback entry and no explicit schema for some of their handler keys (e.g. `contractKind` is only declared for `sample_lot`).

## Verdict

PARTIAL — tools are registered and key handlers reachable, but several tool schemas rely only on the common key vocabulary.

## Finding (LOW)

Some specialty tools lack an explicit provider schema entry, so handler-specific args may not be advertised to a provider-facing agent.

**Evidence:** markets-specialty.ts:400,588,726; input-schema-fallbacks.json (no entries for these tools)

**Fix:** Add `schemaWithExtraArgs(...)` declarations to `sign_specialty_contract`, `file_specialty_document` and `record_isolation` listing each handler arg they actually read.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
