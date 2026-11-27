# Stage 6 — Tools

All specialty actions must be exposed and routable, with schemas that let a provider call them. The tools are registered, but the sign tool's advertised schema cannot express the programme id — the first step of the loop.

## What works

- `specialtyMarketToolEntries` (`src/farmbench/tools/registry/markets-specialty.ts:345`) is spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:148`. The tools are `sign_specialty_contract` (`:349`), `file_specialty_document` (`:494`), `sample_lot` (`:559`), `record_isolation` (`:627`), `get_specialty_terms` (`:696`) and `settle_specialty_contract` (later in the file). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- The sign handler derives the programme from `stringArgAny(input,'programmeId','programme','program')` (`:357-362`) or from state identity (`:363-372`), validates it with `knownProgramme` (`knownProgramme` at `:141-146`) and writes a real signed contract with terms and premium (`:390-448`).
- Rejections carry enabling tools: `UNKNOWN_PROGRAMME → get_specialty_terms` (`:386`), `UNKNOWN_CONTRACT → sign_specialty_contract` (`:504-506`), `IDENTITY_GATES_FAILED → sample_lot` (`:970`), `MALTING_SPEC_REQUIRED → get_specialty_terms` (stage 5 of prompt 40). [[lat.md/tool-domains#Tool domains#Result codes]]

## What is broken or missing for an AI agent

- `sign_specialty_contract` has no hand-written `inputSchema` (`:349-355`): it falls back to `fallbackInputSchema` (`src/farmbench/tools/registry.ts:238-252`) which sets `additionalProperties: false`. `programmeId`, `programme` and `program` are absent from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:346+`) and there is no per-tool fallback entry for `sign_specialty_contract`. A provider following the exported schema therefore cannot name a programme. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- `record_isolation` and `sample_lot` likewise have no hand-written schemas; `distanceM`, `lotId`, `fieldId` and `contractId` are not in the common fallback set, so the enabling chain is hard to call from a strict provider even though the handlers can read them.
- `settle_specialty_contract` has no `inputSchema` either; its documented price/discount arguments are not advertised, which is safe for price rejection but hides legitimate controls such as `deliverySlot` and `buyer`.

## How to fix

1. Give `sign_specialty_contract`, `sample_lot`, `record_isolation`, `file_specialty_document` and `settle_specialty_contract` hand-written closed schemas (or add per-tool fallback entries) including `programmeId`, `distanceM`, `contractId` and `document`.
2. Add a schema-coverage test that every `stringArgAny`/`numberArg` key used by a specialty handler is expressible in the provider schema. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## Evidence

`markets-specialty.ts:141-146,345-448,494-520,559-690,696`; `registry.ts:148,238-252`; `input-schema-fallbacks.ts:346+`; grep finds no fallback entry or `inputSchema` for these tools. Source-verified; `--seed 1` probe EIO-blocked. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
