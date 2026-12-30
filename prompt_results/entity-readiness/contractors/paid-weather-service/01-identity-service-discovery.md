# Identity, service ID and discovery

## Scope

Verify `paid_weather_service` is in `PUBLISHED_ADVICE_SOURCES` with accuracy
0.82, bias 0.01, fee 2,000¢, lag 0 days and 0 owner-hours, and that `get_advice`
/ `infoAdviceToolEntries` plus `exportToolSchemas` expose it exactly once. Check
the free `extension_bulletin` (0.78) and `neighbour_coffee` (0.55) are distinct
alternatives and that no alias collapses them into the paid source.

## Evidence matrix

| Gate | Public surface / symbol | Verified value | Evidence class |
|---|---|---|---|
| Published source row | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` | `id: 'paid_weather_service'`, `kind: 'weather_service'`, accuracy `0.82`, bias `0.01`, `costCents: 2000`, `lagDays: 0`, `ownerHours: 0`, `sellsRecommendation: false` | source-verified |
| Free alternative 1 | same table | `extension_bulletin`: accuracy `0.78`, bias `0.02`, cost `0`, lag `3`, ownerHours `0.25` | source-verified |
| Free alternative 2 | same table | `neighbour_coffee`: accuracy `0.55`, bias `0.08`, cost `0`, lag `1`, ownerHours `0.25` | source-verified |
| Single registry entry | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | exactly one `get_advice` entry (`order: 54`, `domain: 'observe'`, `phase: '*'`, `readOnly: false`) | source-verified |
| Duplicate guard | `src/farmbench/tools/registry.ts#TOOL_BY_NAME` (frozen index) | duplicate tool names throw at module load; `TOOL_REGISTRY` is spread once from `infoAdviceToolEntries` | source-verified |
| Provider visibility | `src/farmbench/tools/registry.ts#providerVisibleTools` | `get_advice` is not in `PLACEHOLDER_TOOL_NAMES`; listed in provider view | source-verified |
| Schema export | `src/farmbench/tools/registry.ts#exportToolSchemas` | emits one `get_advice` descriptor from the hand-written closed `inputSchema` (admits `source`, `sourceId`, `source_id`, `topic`, `signalRef`, `adviceReadId`, `read_id`, crop/field ids) | source-verified |
| Source-level aliases | `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` / `normalizeToolArgKeys` | only `source_id`→`sourceId` (and the same snake→camel id aliases); no alias maps a free source onto `paid_weather_service`; `adviceSource()` throws `RangeError` for unknown ids | source-verified |
| Free-source reachability | `get_advice` `invoke` | any `sourceId` in `PUBLISHED_ADVICE_SOURCES` is accepted for weather topics; `sources` list on the free report publishes id, accuracy, bias, cost, lag, ownerHours and `coveredBySubscription` | source-verified |
| Discovery before purchase | free `get_advice` / `Observation.info.adviceSources` | both surfaces publish the full source table incl. the paid row and both free rows | source-verified |

## Trace

1. `TOOL_REGISTRY` imports `infoAdviceToolEntries` once
   (`src/farmbench/tools/registry.ts:145`) and builds `TOOL_BY_NAME`; a second
   registration would throw.
2. `availableToolsForState` keeps the tool: `phase: '*'` puts it in every phase
   and the entry declares no `available` predicate or `prerequisite`.
3. `get_advice` reads `source` / `sourceId` / `source_id` through
   `stringArgAny`, then resolves via `adviceSource(sourceId)`.
4. `advisorAdvice` produces the free guidance when no source is given; the
   response carries the complete `sources` table (fee, accuracy, bias, lag,
   owner-hours, conflict flag, subscription coverage) plus
   `freshnessDays: ADVICE_FRESHNESS_DAYS` (3).
5. The `Observation.info` slice repeats the same table
   (`adviceSources`) and the subscription catalogue, so a text-only agent sees
   the paid tier and the free alternatives before spending.

## Outcome

**Pass — full** for exposure and discovery. The paid row has exactly the
published accuracy/bias/fee/lag/owner-hours, is exposed once, and the two free
sources are distinct, selectable alternatives. No alias collapses them.

Evidence class: `source-verified`. Runtime path not re-probed.

