# Stage 6 — Tools

All five specialty tools are genuinely exposed and routed: the entries array is spread into the one canonical registry, the dispatcher resolves by tool name, and there is no duplicate registration. One schema defect blocks the persona's first action: `sign_specialty_contract` reads `programmeId` in its handler, but that key is absent from the tool's provider-facing closed argument schema, so a schema-conformant provider cannot supply it even though the permissive dispatch validator would accept it.

## What works

- `specialtyMarketToolEntries` (`src/farmbench/tools/registry/markets-specialty.ts:281-981`) is imported and spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:64,144`), with unique names enforced at registry construction (`:410-420`). The five tools are `sign_specialty_contract` (`:285`), `file_specialty_document` (`:349`), `sample_lot` (`:414`), `get_specialty_terms` (`:484`) and `settle_specialty_contract` (`:530`). [[lat.md/tool-catalog#Markets and logistics]]
- Dispatcher routing is by `tool.name`, not the metadata `action`: `invokeToolCore` checks `availableToolsForSession(...).some(t => t.name === name)` (`src/farmbench/runner/dispatcher.ts:1098-1101`) and calls `tool.invoke(...)` (`:1308`). The `action: 'settle_specialty'` mismatch at `markets-specialty.ts:532` is therefore harmless. [[lat.md/tools#Tool registry]]
- Phase gating works: `M/A/E` on the four mutation tools and `*` on `get_specialty_terms` (`:288,352,417,487,533`), and the registry's `toolsForPhase` / `isToolAvailableInPhase` filter applies (`registry.ts:428-441`). All five carry the `markets` domain and therefore receive `dry_run` preview wrapping (`registry.ts:191-199,363-370`), so an agent can preview a settlement against cloned state.
- `src/farmbench/validity/engine-exploits.ts:125-140` invokes `settle_specialty_contract` through the real dispatcher, confirming the route is live.

## What is broken or missing for an AI agent

- **`sign_specialty_contract` is not callable as advertised by a schema-conformant provider (F-07).** The handler reads `stringArgAny(input, 'programmeId', 'programme', 'program')` (`markets-specialty.ts:293-298`), but the generated provider schema keys are `fallbackArgKeysFor(name) = TOOL_ARG_KEYS_BY_NAME[name] ?? ['action']` plus `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:376-383`). This tool has no JSON entry (`src/farmbench/tools/input-schema-fallbacks.json` `tools` map contains only `get_specialty_terms` and `settle_specialty_contract` among specialty tools), and none of `programmeId`, `programme`, `program` or `program_id` appears in `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:251-373`). The exported schema is `additionalProperties: false` (`registry.ts:234-247,581-606`), so a model following the advertised schema cannot name the programme; only a raw caller that bypasses the provider schema works, because dispatch validation uses the broader non-closed `validationSchemaFor` (`registry.ts:214-231,385-392`; `src/farmbench/runner/tool-validation.ts:57-73`). [[lat.md/tool-domains#Schema fallbacks]]
- **`file_specialty_document`/`sample_lot` can be called but are not discoverable as levers** — see [stage-1-orientation.md](stage-1-orientation.md) (F-08). Their schemas do expose `contractId` and `document`/`lotId` via `COMMON_TOOL_ARG_KEYS` (`:134,261,288-289`), so they are not blocked.
- **Settlement's rich arg surface is provider-visible, including the two unsafe keys.** `input-schema-fallbacks.json tools.settle_specialty_contract` lists `passedSpec`, `ipPremiumCentsPerBu` and `discountCents`, so a provider can send the very marks that Stage 4/5 show are mishandled.

## How to fix

- Add `sign_specialty_contract` and `file_specialty_document`/`sample_lot` entries to `input-schema-fallbacks.json` with `programmeId`/`programme`, `contractId`, `document`, `lotId`, `contractKind`; or hand-write a `inputSchema` for `sign_specialty_contract` requiring one programme identifier alternative.
- Add a provider-schema contract test that every `stringArgAny` key used by a specialty handler is present in that tool's exported `inputSchema.properties`.
- Remove or validate `discountCents`, `passedSpec` and `ipPremiumCentsPerBu` from the exported schema once those marks are engine-derived.

## Evidence

Source-verified: `markets-specialty.ts:281-298,349-358,414-449,484-533`; `registry.ts:64,144,191-199,214-247,363-370,385-392,410-420,581-606`; `input-schema-fallbacks.ts:251-383`; `input-schema-fallbacks.json` `tools` keys; `dispatcher.ts:1098-1101,1308`; `tool-validation.ts:42-74`; `engine-exploits.ts:125-140`. Runtime probe unavailable — see [stage-7-probe.md](stage-7-probe.md). Wiki links: [[lat.md/tool-catalog#Markets and logistics]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/tools#Tool registry]].
