# Stage 2 — Tool exposure

## Question

Is the consultation request registered, routed and callable from a fixed-seed `--seed 1` run through the public tool surface?

## Intended contract (docs)

`lat.md/information-programs.md#Professional consultations:55` names `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` (`manage_consultation`) as the tool surface. `lat.md/tools.md#Tool registry:7-11` says one immutable `TOOL_REGISTRY` declares every tool and `findTool`/`availableToolsForState` resolve it. `lat.md/tool-domains.md#Schema fallbacks:31-35` says generated fallback schemas cover handler arguments so a native tool caller can send real values.

## What works

- `consultationToolEntries` is imported and spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:24,124`). Probe: registry entry `{ name: 'manage_consultation', domain: 'observe', phase: 'M/A/E', order: 92.6 }`.
- `availableTools(session)` includes `manage_consultation` on a seed-1 session (`availableIncludesManageConsultation: true`), so the tool is routed, not placeholder-gated.
- The generated schema exposes the required arguments. `input-schema-fallbacks.json` maps `manage_consultation` to `['action','specialistId','specialist_id','topic','subject','brief','question']`; `fallbackArgKeysFor` (`input-schema-fallbacks.ts:345-352`) merges `COMMON_TOOL_ARG_KEYS`, and `exportToolSchemas()` confirms `specialistId`, `topic`, `brief` are present. This is unlike the advisory-only seams noted in `lat.md/agent-readiness.md` — the enabling arguments are expressible.
- Dispatch actually reaches the handler: `invokeTool(session, 'manage_consultation', { action: 'status' })` → `OK` with the specialist list, and `action:'request'` → `OK` with a fee and arrival day.

## What is broken or missing for an AI agent

- **Morning starts in a reflection window where the tool is blocked.** The tool is declared `phase: 'M/A/E'` (`registry/consultation.ts:24`), which excludes Reflection. The seed-1 latency trace shows `statusCode: PHASE_NOT_ALLOWED` with `data: {tool:'manage_consultation', phase:'reflection'}` at run clocks `0:2:morning`, `0:3:morning`, `0:4:morning`, `0:5:morning`, `0:6:morning`. An agent cannot book or read a consult at the first interactive-looking moment of each day; it must wait until the afternoon round. `end_phase` is likewise rejected once in that window.
- **The tool is absent from `lat.md/tool-catalog.md#Info, compliance, and systems:39-41`**, which lists `infoAdviceToolEntries` and `infoValueToolEntries` but not `consultationToolEntries`. The only doc that names it is `lat.md/information-programs.md#Professional consultations`. A doc-driven agent reading the tool catalog would miss the mechanic.

## Fix

1. If paid consults are meant to be bookable at day start, add `R` to the `phase` field of `manage_consultation` in `src/farmbench/tools/registry/consultation.ts:24`, or document the reflection-window restriction in the tool description so the agent knows to retry in the afternoon.
2. Add `[[src/farmbench/tools/registry/consultation.ts#consultationToolEntries]]` (`manage_consultation`) to the "Info, compliance, and systems" paragraph of `lat.md/tool-catalog.md` so the catalog and `information-programs.md` agree.

## Evidence citations

`src/farmbench/tools/registry.ts:24,124`; `src/farmbench/tools/registry/consultation.ts:17-90`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:345-352`; `src/farmbench/tools/registry.ts#fallbackInputSchema:233-247`; seed-1 probe fields `registryManageConsultation`, `availableIncludesManageConsultation`, `manageConsultationSchemaProps`, `status0Code`.
