# Findings and fixes — advanced-reproduction farmer (current-source re-audit)

Source-only snapshot dated 2026-11-28. No test, probe, CLI or provider was run; proposed regressions are not executed. Every prior claim was re-derived from current source.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| AR-01 | High | 2,4 | Provider-facing closed schemas omit `protocolId`, `donorHerdId`/`recipientHerdId`; only dispatch-side `stringArgAny` admits them | `tools/registry/advanced-reproduction.ts:30-37,53-60` (handler reads); `input-schema-fallbacks.ts:473-476` (`donorId`/`recipientId` only), `:616-645` (`V6_HANDLER_ARG_KEYS`, no protocol/donorHerd/recipientHerd); `registry.ts#fallbackInputSchema:256` uses `additionalProperties:false` (source-verified) | Add a per-tool entry in `TOOL_ARG_KEYS_BY_NAME` with `protocolId`, `protocol_id`, `donorHerdId`, `recipientHerdId`, `recipient_id` | `exportToolSchemas()` admits all handler identifier spellings | An unknown key is still rejected; `herdId` remains admitted |
| AR-02 | High | 2,3 | `aiDay: Math.min(365, clock.day+profile.daysToAi)` clamps year-end protocols to day 365, compressing the 7/10/14-day interval | `engine/advanced-reproduction.ts#scheduleSyncProtocol:182-183`; Night compares absolute ordinal `protocol.aiYearIndex*365+protocol.aiDay` (`advanceReproductionNight:224`) (source-verified) | Compute an absolute ordinal `yearIndex*365+day+daysToAi`, split back to `{aiYearIndex,aiDay}` | A presynch booked on day 360 resolves 14 days later in the next year | A mid-season protocol still resolves on the originally published day |
| AR-03 | Medium | 3,6 | `syncProtocolSireSelection`/`syncProtocolConception` are advisory helpers with no live caller; Night calls `conceptionProbability` with `semenSku:'standard'` | `engine/livestock-genetics.ts:775,793,808` (only internal caller); `engine/advanced-reproduction.ts#advanceReproductionNight:230-244` (source-verified) | Wire the selected sire SKU into the Night draw or label the helper explicitly advisory | A booked heat-tolerant sire changes protocol conception probability | Omitting a sire keeps the `standard` baseline unchanged |
| AR-04 | Low | 7 | No assisted-vs-omitted/failed/repeated counterfactual; seeds 1–3 unprofitable | `README.md:3`; no matching lens in `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (committed-artifact) | Publish a fixed-seed assisted-reproduction lens with a reviewed floor | A working protocol shows a positive productive-head/NAV delta | A failed protocol shows fee loss without production gain |

Severity tally: High 2, Medium 1, Low 1.

## Now fixed / resolved in current source (historical)

No prior finding was refuted wholesale: AR-01/AR-02/AR-03 were re-derived and remain open. The prior note that `transfer_embryo` had no unique transfer id is **resolved** — `id: ET-${yearIndex}-${day}-${recipientHerdId}-${globalTransfers+1}` (`advanced-reproduction.ts:360`). The prior concern that `settleDueProcessing` lacked a Night caller (processing persona) is **resolved** at `market-system.ts:324`.
