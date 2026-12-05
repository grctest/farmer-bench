# 49.1 Orientation — partially functional

Persona question: can the agent read phase needs, feed/water cover, quality, weight and condition, state-derived, with a named next action? Evidence class for all rows: **source-verified** unless noted. Runtime not probed.

| Tool/schema | Registration / availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Gate verdict |
|---|---|---|---|---|---|---|---|---|---|
| `get_herd_status` phase `*` | foundation entries; `providerVisibleTools` = non-placeholder (`registry.ts:771`) | foundation reader | none (read-only) | n/a | reads herd rows | herd status rows | none | `src/farmbench/tools/registry/foundation.ts:135,1006` | Exposed/Reachable pass |
| `manage_livestock inspect/reserves/growth_curve` `M/A/E`, `available: livestock.length>0`, `prerequisite: livestock` | `livestockToolEntries` (`livestock.ts:82-96`) in `TOOL_REGISTRY` | `manageLivestock` → depth layer | none for reads | n/a | reads `feedReserveKg`, `waterReserveL`, `avgWeightKg` | `reserveQualityReport`; `speciesStageReport` | none | `registry-livestock-depth.ts:191-234`; `livestock-reserves.ts:297` `reserveQualityReport` | Reachable only with herd+domain |
| `get_winter_ration` `*`, readOnly | field-work entries order 24.9 | inline handler | none | n/a | caller `tMinC/shelterKind/silageQuality` override state | ration + `enablingTool/manage_livestock`, heating `manage_water_ops`, shelter `move_herd` | none | `field-work.ts:1722-1784` `winterRationForHousing` | Observable partial: next actions named, but inputs forgeable |

Trace: `TOOL_REGISTRY`→`exportToolSchemas` (`registry.ts:837`)→`availableToolsForState` (`:745`)→`validateToolArgs`/`normalizeToolArgKeys` (`runner/tool-validation.ts:106`, `tools/registry-types.ts:358`)→`invokeTool` (`runner/dispatcher.ts:967,1362`)→handlers above. Common chain verified once here and referenced in every stage doc.

Defects in this stage:
- None of `get_herd_status` (as read at foundation `:1006` branch), `reserves`, or `growth_curve` re-publishes persisted `feedLot.components`, ration completeness/`outputMultiplier`, `rationOutputDebitPct`, or `bunkCmPerHead`. The agent must retain the `feed` response from 02; after a tick/phase boundary the ration score is hidden state. `reserves` accepts caller `tMinC`/`heatedWater` (`depth.ts:212-228`) and `get_winter_ration` accepts caller `tMinC/shelterKind/silageQuality` (`field-work.ts:1746-1756`) — advisory reads are not fully state-derived (Finding RF49-04, Low for winter read).
- `growth_curve` uses `ageFromWeightDays` fallback when `daysSinceBirth` absent (`depth.ts:192-195`) — weight-derived age can mislead phased feeding.

Gate: Exposed ✓, Reachable ✓ (herd present), Executed ✓ (reads), Effective ~ (forgeable thermal inputs), Observable ~ (no ration completeness re-read), Settled n/a, Repeatable ~.
