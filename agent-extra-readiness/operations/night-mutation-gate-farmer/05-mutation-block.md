# Stage 5 — Mutation block

## Question

Are ordinary mutating tools refused with a clear blocked code at the dispatcher?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock` (line 11) is the primary promise: "`invokeToolCore` enforces this at the tool boundary too: a resumed or forced night session rejects mutations with `PHASE_NOT_ALLOWED`". `lat.md/tool-domains.md#Result codes` defines `PHASE_NOT_ALLOWED` as a canonical code and `toolStatusForCode` maps it to `rejected`; `lat.md/error-model.md#Tool result codes` requires an explicit, stable vocabulary.

## What works

- **The block is live and uniform.** On a forced `--seed 1` Night session, four mutation tools across three domains were all refused: `plant_field` (field_work), `record_spill` (operations), `scout_field` (field_work), `harvest_field` (field_work) → every result `ok:false, code:'PHASE_NOT_ALLOWED'`, with data `{tool, phase:'night', reason:'night is non-interactive; commit actions before end_phase'}`.
- **The gate is at the dispatcher choke point, before handlers.** `src/farmbench/runner/dispatcher.ts#invokeToolCore:1001-1022` runs after `findTool` (`:937`) and `toolAcceptsDryRun` (`:967`) but before owner-capability, domain, bankruptcy, availability, validation and handler invocation (`:1024-1318`). No handler runs on a blocked call.
- **The block is side-effect free.** The state hash before and after all gate probes was identical (`stateHashUnchangedAcrossProbes:true`), and mixed batches that contained a blocked mutation also left state unchanged (stage 7).
- **The code is stable and agent-visible.** `PHASE_NOT_ALLOWED` is a registered code (`src/farmbench/tools/tool-codes.ts`), and `rejectedToolEnvelope` records it in the transcript via `invokeToolInternal:860-866` with `errorCode:'PHASE_NOT_ALLOWED'`.

## What is broken or missing for an AI agent

- **The gate is never triggered by the canonical season.** The full `--seed 1` dispatcher year logged 1459 advance calls and **0 blocked calls**; no agent action occurs at Night because Night is consumed inside the evening `end_phase` cascade (stage 1/8). The "live, observable" gate exists only for forced/resumed sessions — a real defect against the prompt's lens even though the code is correct when reached.
- **Gate authority is a flag/name pair, not a capability check.** `tool.readOnly !== true && !name.startsWith('get_')` is the entire mutation test; a future mutation tool declared `readOnly:true` or named `get_*` would bypass silently. The current tree has 0 such tools (registry scan; 142 readOnly tools swept at Night, 0 mutated state), so this is latent fragility, not a present exploit.
- **The reason text cannot be branched on programmatically** beyond the code; the agent gets prose (`night is non-interactive; …`) rather than a structured `enablingTool`/`retryPhase` pointing to `end_phase`.

## Fix

1. Make the gate structurally sound by importing `isReadOnlyTool` from `src/farmbench/tools/registry-types.ts:103` and using it at `dispatcher.ts:1005` instead of the duplicated flag/`get_` expression; add a registry assertion that no mutation tool is declared `readOnly` or named `get_*`.
2. Add a structured `blockedBy:'night'`, `retryTool:'end_phase'`, `retryPhase:'next interactive phase'` to the rejection data so an agent can recover without parsing prose.
3. To make the gate observable in a real season, stop the evening cascade at Night and require an explicit `end_phase` to resume (stage 4 fix), then assert in a `--seed 1` test that at least one mutation is refused per day.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeToolCore:937,967,1001-1022,1024-1318`; `src/farmbench/tools/tool-codes.ts` (`PHASE_NOT_ALLOWED`); `src/farmbench/tools/registry-types.ts#isReadOnlyTool:103-105`; probes `probe.out` (`gateProbes.mutations`, `stateHashUnchangedAcrossProbes`, `normalFlow`) and `probe-365-phase-observability.out`.
