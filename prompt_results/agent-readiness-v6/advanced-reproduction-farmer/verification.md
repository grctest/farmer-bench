# Verification — advanced-reproduction farmer

## Evidence classes

- **source-verified**: all stage claims, read from current files/symbols.
- **committed-artifact**: `README.md:3` reference seeds 1–3 unprofitable; dated evidence only.
- **historical**: prior audit findings used as leads only.
- **runtime-probed**: none. No `--seed 1` dispatcher probe, `bun test`, check chain, CLI, season run or provider. Runtime behavior **not re-probed**.

## Run parameters for any future authorized probe

Seed `--seed 1`; `standard` detail (herd) and `realism_v1` cohort/individual tested separately; default opening with at least one breedable cow/ewe herd; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`advancedReproductionToolEntries` (`tools/registry/advanced-reproduction.ts`), `SYNC_PROTOCOLS` (`engine/advanced-reproduction.ts:40`), `EMBRYO_TRANSFER_COST_CENTS` (:65), `EMBRYO_TRANSFER_SUCCESS` (:68), `breedable` (:116), `scheduleSyncProtocol` (:150), `advanceReproductionNight` (:214, live caller `engine/labor-system.ts:690`), `transferEmbryo` (:314), `advancedReproductionAlerts` (:431, consumer `engine/observe-views.ts:2882`), `conceptionProbability` (`engine/livestock-ration.ts:467`), `syncProtocolSireSelection`/`syncProtocolConception` (`engine/livestock-genetics.ts:775,793`), `TOOL_REGISTRY`/`availableToolsForState`/`exportToolSchemas` (`tools/registry.ts`), `validateToolArgs` (`runner/tool-validation.ts:39`), `invokeToolCore` (`runner/dispatcher.ts:915`), `fallbackArgKeysFor`/`COMMON_TOOL_ARG_KEYS`/`V4_HANDLER_ARG_KEYS` (`tools/input-schema-fallbacks.ts`).

## Searches performed

`syncProtocolSireSelection|syncProtocolConception` → only self-calls in `livestock-genetics.ts`, no tool/Night caller (grounds AR-03). `protocolId|donorId|recipientId` in `input-schema-fallbacks.ts/.json` → donor/recipient only in `V4_HANDLER_ARG_KEYS` (dispatch validation), no per-tool provider keys (grounds AR-01). `advanceReproductionNight` → `labor-system.ts:690` (grounds stage-3 live caller).

## Limits

Intermittent filesystem I/O errors occurred during parallel-audit activity; every recorded claim rests on a read or grep that succeeded. No claims are made about unread regions. AR-02 is source-derived arithmetic, not a runtime observation. No runtime success is claimed.
