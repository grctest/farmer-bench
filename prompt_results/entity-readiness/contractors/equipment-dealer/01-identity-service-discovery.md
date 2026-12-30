# Stage 1 — Identity, service ID and discovery

**Stage verdict:** Fully functional (source-verified; not runtime-probed).

The dealer is one published advice source, `equipment_dealer`, with `kind:
'dealer'`, accuracy 0.65, bias 0.20, cost 0¢, lag 0 days, 0.25 owner-hours and
`sellsRecommendation: true`. The public surface is the single `get_advice` tool
(`infoAdviceToolEntries`, order 54, domain `observe`, phase `*`) plus the
`get_machinery_status` read that publishes `sellerConflict` and lead times. No
alias collapses the dealer into the market analyst or weather service.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Source identity and terms | `get_advice` response `sources[]`: `id: 'equipment_dealer'`, `kind: 'dealer'`, `accuracy: 0.65`, `bias: 0.2`, `costCents: 0`, `lagDays: 0`, `ownerHours: 0.25`, `conflictOfInterest: true` | `PUBLISHED_ADVICE_SOURCES` is the single table; `adviceSource('equipment_dealer')` resolves it | Source lookup via `adviceSource`; list built in `infoAdviceToolEntries` | No mutation from the list read; `get_advice` source branch reads the same table | The `sources[]` list is returned on every `get_advice` call; `buildObservation` also publishes `adviceSources[]` with `sellsRecommendation` | n/a | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`, `#adviceSource`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Tool registration (once) | `get_advice`; declared closed schema (`additionalProperties: false`) admitting `source`, `sourceId`, `source_id`, `topic`, `adviceReadId`, `read_id`, `signalRef` and the topic subject keys (`crop_id`, `field_id`, `machinery` etc.) | `infoAdviceToolEntries` spread once into `TOOL_REGISTRY`; order 54; `domain: 'observe'`, `phase: '*'`, `readOnly: false`; not `placeholder`, not `agentSafe: false`; `TOOL_BY_NAME` throws on any duplicate name | `invoke` reads `source`/`sourceId`/`source_id` via `stringArgAny` and `topic` (default `price`) | `get_advice` is a read unless a paid source fee is charged; equipment read persists an `AdviceRead` with `recommendation` and stamps `adviceVisits`/`adviceRequestKeys` | `exportToolSchemas()` emits `get_advice` from `providerVisibleTools()` exactly once | Zero-cost dealer read leaves the ledger unchanged | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas` | source-verified |
| Reachability | `get_advice` available in every phase | `availableToolsForState` admits it because `tool.available` is undefined and no prerequisite exists; `phase: '*'` | Dispatcher `invokeTool` → `validateToolArgs` → handler | n/a | `enablingTool: 'get_advice'` returned on listing and stale-read responses | n/a | `src/farmbench/tools/registry.ts#availableToolsForState`; `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Conflict discoverable before acting | `get_machinery_status` returns `sellerConflict: true`; `get_advice` returns `conflictOfInterest: true` and `sources[].conflictOfInterest` | `get_machinery_status` phase `*`, no gate | `get_machinery_status` handler reads `adviceSource('equipment_dealer').sellsRecommendation` | No state change | Tool description names "the dealer seller-conflict flag"; `buildDayPrompt(..., { includeToolSignatures: true })` includes the declarations | n/a | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/info-network.ts#adviceSource` | source-verified |
| No alias collapse | `get_advice` `source` is an exact id; no source alias table maps `equipment_dealer` to `market_analyst` or `paid_weather_service` | `adviceSource` uses an exact `id` match and throws `RangeError` otherwise; handler catches and returns `UNKNOWN_ID` | Unknown source exits before any charge | n/a | `UNKNOWN_ID` lists `available: sources.map(entry => entry.id)` | Zero charge | `src/farmbench/engine/info-network.ts#adviceSource`; `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | source-verified |
| Source-specific payload | `get_advice({source: 'equipment_dealer', topic: 'equipment'})` returns `recommendation: { equipmentId, newOrUsed, confidence, enablingTool: 'buy_machine' }` | `equipmentTopic = topic === 'equipment'`; recommendation only when `source.id === 'equipment_dealer'` | `dealerEquipmentRecommendation` called only for the equipment topic | Recommendation persisted on the `AdviceRead` | `enablingTool: 'buy_machine'` published beside the recommendation | 0¢; 0.25 owner-hours charged through `chargeAdviceHours` | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` | source-verified |

## Trace

1. **Discovery.** `get_advice` with no `source` returns `sources[]`, including
   the `equipment_dealer` row with published accuracy, bias, cost, lag, owner
   hours and `conflictOfInterest`. `buildObservation`'s `info.adviceSources`
   repeats the same table with `sellsRecommendation` and `qualityMultiplier`.
   `get_machinery_status` publishes `sellerConflict` and the equipment catalog
   with `leadTimeDays`, `purchasePriceCents` and `usedPriceCents`.
2. **Schema admission.** The declared `inputSchema` is closed
   (`additionalProperties: false`) and admits every key the handler reads
   (`source`, `sourceId`, `source_id`, `topic`, `adviceReadId`, `read_id`,
   `signalRef`, plus the subject keys). `TOOL_REGISTRY` applies
   `withDeclaredRequiredArgs` and `canonicalizeProviderSchema`.
3. **Exposure.** `providerVisibleTools()` contains `get_advice` once;
   `exportToolSchemas()` is built from that list and therefore contains it
   once; `TOOL_BY_NAME` rejects duplicate registrations at module load.
4. **Availability.** `get_advice` has `phase: '*'`, no `available` predicate and
   no `prerequisite`, so `availableToolsForState(state, phase)` includes it in
   M/A/E/Night and fresh opening states.
5. **No alias.** There is no tool-name or source-name alias for the dealer
   source. Exact-id lookup in `adviceSource` is the only routing authority.

## Defects touching this stage

- None. The conflict flag is visible before the purchase (in both `get_advice`
  and `get_machinery_status`, and in the provider tool declarations) and no
  alias routes the dealer to another source.

## Evidence class

All rows are `source-verified`. The existing
`tests/unit/entity-readiness/contractors-equipment-dealer.test.ts` (ED-04/ED-09)
is a `committed-artifact` that asserts the same schema and conflict visibility;
it was read but not executed.

