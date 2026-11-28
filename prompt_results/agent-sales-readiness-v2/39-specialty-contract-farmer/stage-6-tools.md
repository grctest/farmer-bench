# Stage 6 — Tools

**Works (source-verified + runtime-probed).** `specialtyMarketToolEntries` (`src/farmbench/tools/registry/market-channels.ts` sibling at `markets-specialty.ts:396`) is spread into the registry at `tools/registry.ts:77,163`. The seed-1 dispatcher tool list includes `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `record_isolation`, `get_specialty_terms`, `settle_specialty_contract`. Gate failures return machine-readable codes with `enablingTool` (`markets-specialty.ts:1247-1259,1429-1452`); `UNKNOWN_PROGRAMME` names `get_specialty_terms` (`:693-700`).

**Broken / missing (finding F-04, LOW).** `src/farmbench/tools/input-schema-fallbacks.json` has no provider-specific entries for `sign_specialty_contract`, `file_specialty_document` or `record_isolation`; these fall back to generic common arg keys (`schemaWithExtraArgs` / `COMMON_TOOL_ARG_KEYS`). A scripted provider may omit the real handler keys (`programmeId`, `documentId`, `lotId`, `hoursLogged` etc.).

**Fix.** Add per-tool fallback arrays mirroring each handler's actual arguments for the three tools, matching the pattern already used for `settle_specialty_contract`-adjacent tools.

Grounding: `lat.md/tool-plumbing.md`, `lat.md/tool-catalog.md`, `lat.md/catalog-domains.md`.
