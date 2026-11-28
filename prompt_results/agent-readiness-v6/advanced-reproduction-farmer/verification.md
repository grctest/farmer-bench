# Verification — advanced-reproduction farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` symbol on 2026-11-28; all stage claims use this class.
- **committed-artifact**: `README.md:3`; published baseline lens set (no assisted-reproduction lens); dated evidence.
- **historical**: prior AR-01/AR-02/AR-03 re-derived and still open; prior unique-id concern resolved.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail); opening: default benchmark livestock opening with breedable herds; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`advancedReproductionToolEntries` (`tools/registry/advanced-reproduction.ts`); `TOOL_REGISTRY`/`availableToolsForState:714`/`exportToolSchemas:802`/`fallbackInputSchema:256` (`tools/registry.ts`); `TOOL_ARG_KEYS_BY_NAME:226`, `V4_HANDLER_ARG_KEYS:440`, `V6_HANDLER_ARG_KEYS:616`, `fallbackArgKeysFor:881`, `COMMON_TOOL_ARG_KEYS:678` (`input-schema-fallbacks.ts`); `TOOL_ARG_ALIASES:266`, `normalizeToolArgKeys:325` (`registry-types.ts`); `validateToolArgs` (`runner/tool-validation.ts:39`); `invokeTool:835` (`runner/dispatcher.ts`); `SYNC_PROTOCOLS:41`, `breedable`, `scheduleSyncProtocol:150`, `advanceReproductionNight:215`, `transferEmbryo:314`, `EMBRYO_TRANSFER_SUCCESS:68`, `advancedReproductionAlerts:430` (`engine/advanced-reproduction.ts`); `conceptionProbability` (`engine/livestock-ration.ts`); `syncProtocolSireSelection:775`, `syncProtocolConception:793` (`engine/livestock-genetics.ts`); `RNG_STREAMS` (`core/rng.ts`).

## Repo-wide caller searches performed

`syncProtocolSireSelection`/`syncProtocolConception` → only `livestock-genetics.ts:775,793,808` (grounds AR-03). `protocolId`/`donorHerdId`/`recipientHerdId` → handler reads in `advanced-reproduction.ts`, absent from `input-schema-fallbacks.ts` closed keys (grounds AR-01). `aiDay` clamp confirmed at `advanced-reproduction.ts:183` (grounds AR-02).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.
