# Findings and fixes — advanced-reproduction farmer (current-source re-audit)

Source-only snapshot dated 2026-11-29, re-derived from current `src/` (HEAD `b170effb`). No test, probe, CLI or provider was run; proposed regressions are not executed. Every prior claim was re-checked against current source.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| AR-01 | High | 2,4 | Provider-facing closed schemas omit `protocolId`, `donorHerdId`/`recipientHerdId`; only dispatch-side `stringArgAny` admits them | `tools/registry/advanced-reproduction.ts:30,57-74` (handler reads); `input-schema-fallbacks.ts:493-495` (V4 list, donorId/recipientId only), `COMMON_TOOL_ARG_KEYS:704` (no canonical ids); `registry.ts#fallbackInputSchema:256` uses `additionalProperties:false` (source-verified) | Add a per-tool entry in `TOOL_ARG_KEYS_BY_NAME:232` with `protocolId`, `protocol_id`, `donorHerdId`, `recipientHerdId`, `recipient_id` | `exportToolSchemas():807` admits all handler identifier spellings | An unknown key is still rejected; `herdId` remains admitted |
| AR-02 | High | 2,3 | `aiDay: Math.min(365, clock.day+profile.daysToAi)` clamps year-end protocols to day 365, compressing the 7/10/14-day interval | `engine/advanced-reproduction.ts#scheduleSyncProtocol:182-183`; Night compares absolute ordinal `aiYearIndex*365+aiDay` (`advanceReproductionNight:224`) (source-verified) | Compute absolute ordinal `yearIndex*365+day+daysToAi`, split back to `{aiYearIndex, aiDay}` | A presynch booked on day 360 resolves 14 days later in the next year | A mid-season protocol still resolves on the originally published day |
| AR-03 | Medium | 3,6 | `syncProtocolSireSelection`/`syncProtocolConception` are advisory helpers with no live caller; Night calls `conceptionProbability` with `semenSku:'standard'` | `engine/livestock-genetics.ts:775,793,808` (only internal caller); `engine/advanced-reproduction.ts#advanceReproductionNight:230-244` (source-verified) | Wire the selected sire SKU into the Night draw or label the helper explicitly advisory | A booked heat-tolerant sire changes protocol conception probability | Omitting a sire keeps the `standard` baseline unchanged |
| AR-04 | Low | 7 | No assisted-vs-omitted/failed/repeated counterfactual | `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (no assisted-reproduction lens among 120) (committed-artifact) | Publish a fixed-seed assisted-reproduction lens with a reviewed floor | A working protocol shows a positive productive-head/NAV delta | A failed protocol shows fee loss without production gain |

Severity tally: High 2, Medium 1, Low 1.

## Now fixed / resolved in current source (historical)

- Prior "transfer_embryo has no unique transfer id": **resolved** — `id: ET-${yearIndex}-${day}-${recipientHerdId}-${globalTransfers+1}` (`engine/advanced-reproduction.ts:360`).
- A prompt-side suspicion that private settlement helpers lack Night callers is out of scope for this persona; where relevant, `settleDueProcessing` is called at `engine/market-system.ts:324` (source-verified).
