# 01 — Contract exposure

Stage question: does `manageApiaryContracts` expose `offers`, `accept_contract`,
`inspect_contracts` (and `cancel_contract`) with a schema admitting offer ids,
field ids and positive-integer hives; no alias missing? **Mostly functional;
schema admission is committed-artifact, not runtime-probed.**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool/action | `manage_bees` (apiary domain, phase `M/A/E`) → `invokeApiaryTool` routes `offers`/`accept_contract`/`cancel_contract`/`inspect_contracts` to `manageApiaryContracts` (`src/farmbench/tools/livestock/apiary.ts:13-27,42-55`) | source-verified |
| Schema | No hand-written `inputSchema` on the entry; registry generates closed fallback schema (`registry.ts:584-638`), keys from generated table. Committed test expects `hiveCount` in the `manage_bees` schema (`tests/unit/tools/wave-a-schema-fallbacks.test.ts:33`). Minified arg-key JSON could not be grep-verified here (see verification.md) | committed-artifact |
| Registration | Exactly one `manage_bees` entry (`apiaryToolEntries`, order 82) in `TOOL_REGISTRY` (`registry.ts:201`); duplicate names throw at construction (`registry.ts:641-650`); `beesToolEntries` registers only `get_bee_treatment_guard` (`bees.ts:19-92`), no shadow `manage_bees` | source-verified |
| Availability | `availableToolsForState` phase-filters only for this tool (no `available`/`prerequisite` predicate), so it is visible in M/A/E even before colonies exist (`registry.ts:745-764`) | source-verified |
| Validation | Dispatcher: `normalizeToolArgKeys` → `validateToolArgs` closed schema (strict when `FARMBENCH_STRICT_SCHEMAS=1`) before handler (`dispatcher.ts:1362-1363`, `tool-validation.ts:106-139`) | source-verified |
| Handler actions | `offers` builds bloom-window or calendar offers; `accept_contract` re-derives offers and matches by `offerId` (`registry-apiary-contracts.ts:236-263,318-331`); stale offer → `STALE_OFFER` with `freshOfferId` (`:341-351`); unknown action → `VALIDATION_ERROR` (`:538`) | source-verified |
| F100-02 re-check | `cancel_contract` IS in the routing set (`apiary.ts:23`) and description advertises it (`apiary.ts:51`); committed routing test (`tests/consultation-alias.test.ts:88-97`) | source-verified + committed-artifact |

## Trace

Registry (`TOOL_REGISTRY`, `apiaryToolEntries`) → `providerVisibleTools`/
`exportToolSchemas` (non-placeholder projection, `registry.ts:771-773,837-900`) →
`availableToolsForState` (phase M/A/E) → dispatcher `invokeTool`/`invokeToolCore`
(`dispatcher.ts:967,1051`) → `validateToolArgs` (closed generated schema) →
`invokeApiaryTool` → `manageApiaryContracts`. Reads mutate only on
`accept_contract`/`cancel_contract`; `offers`/`inspect_contracts` return state
unchanged. Rejection codes are specific and non-destructive (`NOT_FOUND`,
`STALE_OFFER`, `DUPLICATE_YEAR`, `OVER_CAPACITY`, `NO_LIVING_COLONIES`,
`INSUFFICIENT_FUNDS`, `POLLINATION_WINDOW_ELAPSED`).

## Residual risk

Schema admission for `contractId`/`offerId` specifically was not independently
grep-verifiable from the minified generated table in this audit; the committed
`hiveCount` schema test is the evidence held. See findings F100-03 (cancel
semantics, not exposure).
