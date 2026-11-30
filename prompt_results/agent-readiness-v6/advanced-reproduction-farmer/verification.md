# Verification — advanced-reproduction farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` on 2026-11-29 (HEAD `b170effb`); all stage claims use this class.
- **committed-artifact**: committed 120-lens counterfactual set (no assisted-reproduction lens); dated evidence.
- **historical**: prior unique-id concern resolved; other prior findings re-derived and still open.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail); opening: default benchmark livestock opening with breedable herds; horizon 365 days. No probe executed.

## Dispatcher / shared-infrastructure chain (source-verified)

`TOOL_REGISTRY` `tools/registry.ts:579` → `providerVisibleTools:741` / `exportToolSchemas:807` / `toolViewFor:760` / `fallbackInputSchema:256` → `availableToolsForState:715` → `validateToolArgs` `runner/tool-validation.ts:43` / `normalizeToolArgKeys` `tools/registry-types.ts:357` → `invokeTool` `runner/dispatcher.ts:901` → handler → engine → `buildObservation:2702` → `postLedgerEntry:141` → `scoreFarmRun:968` → `assertStateInvariants:115`.

## Symbols directly confirmed present

`advancedReproductionToolEntries:16` (`tools/registry/advanced-reproduction.ts`); `TOOL_ARG_KEYS_BY_NAME:232`, `COMMON_TOOL_ARG_KEYS:704`, `fallbackArgKeysFor:909` (`input-schema-fallbacks.ts`); `TOOL_ARG_ALIASES:273`, `normalizeToolArgKeys:357` (`registry-types.ts`); `validateToolArgs:43`; `invokeTool:901`; `SYNC_PROTOCOLS:40`, `breedable:116`, `scheduleSyncProtocol:150`, `advanceReproductionNight:214`, `transferEmbryo:314`, `EMBRYO_TRANSFER_SUCCESS:68`, `advancedReproductionAlerts:431` (`engine/advanced-reproduction.ts`); `conceptionProbability` (`engine/livestock-ration.ts`); `RNG_STREAMS` (`core/rng.ts`); `syncProtocolSireSelection:775`, `syncProtocolConception:793` (`engine/livestock-genetics.ts`); `advanceHerdGestation` (`engine/livestock-breeding.ts`); `recordHerdBirth` (`engine/livestock-nutrition.ts`).

## Repo-wide caller searches performed

`syncProtocolSireSelection`/`syncProtocolConception` → only `livestock-genetics.ts:775,793,808` (grounds AR-03). `protocolId`/`donorHerdId`/`recipientHerdId` → handler reads in `advanced-reproduction.ts`, absent from schema key tables (grounds AR-01). `aiDay` clamp confirmed at `advanced-reproduction.ts:183` (grounds AR-02). Unique transfer id confirmed at `:360` (resolves prior concern).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: tools/registry/advanced-reproduction.ts (30-83); engine/advanced-reproduction.ts#scheduleSyncProtocol (183); input-schema-fallbacks.ts per-tool keys (no protocolId/donorHerdId/recipientHerdId). New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/engine/livestock-cohorts.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
