# Stage 1 — Identity, service ID and discovery

**Verdict: Partially functional.** The `equipment_dealer` source is published exactly once with the stated numbers, but the exported `get_advice` schema drops two handler-accepted aliases and the documented `info-network.ts#get_advice` symbol does not exist.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Partial | One registry entry, phase `*`, domain `observe`, provider-visible; exported schema admits `source`/`topic` but not `sourceId`/`source_id` (ED-04). |
| Reachable | Pass | `get_advice` has no state/phase/domain prerequisite; `isToolAvailableInPhase` returns true for every phase. |
| Executed | Pass (source-verified) | `invokeTool` → `validateToolArgs` → `normalizeToolArgKeys` → handler; no runtime probe. |
| Effective | Pass | Source parameters drive the observation and the fidelity multiplier. |
| Observable + recoverable | Pass | Source list (incl. `conflictOfInterest: true`) returned on a no-source call and by `get_info_network`. |
| Settled + durable | Pass | 0¢ fee posts no ledger row; owner-hours accumulate on `wellbeing.workedHoursToday`; `adviceVisits` persists. |
| Repeatable + economical | Pass | Free, 0-day lag, repeatable; no capacity gate beyond the 16 h owner-hours cap. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action | `get_advice`, domain `observe`, action `get_advice`, phase `*` | `src/farmbench/tools/registry/info-advice.ts:48-51` | source-verified |
| Exact schema | Generated closed fallback: keys `action, source, topic, …`, `additionalProperties:false`; **no** `sourceId`/`source_id` although handler reads all three | `src/farmbench/tools/input-schema-fallbacks.json` (`tools.get_advice`); `src/farmbench/tools/input-schema-fallbacks.ts:574`; `src/farmbench/tools/registry.ts:243-256`; handler `info-advice.ts:56` | source-verified |
| Registration / availability | Spread once into `orderedTools`; `TOOL_REGISTRY` uniqueness asserted; `providerVisibleTools()` includes it (no placeholder); `availableToolsForState` applies no predicate for it | `src/farmbench/tools/registry.ts:124, 380-441, 498-522`; `src/farmbench/tools/registry-types.ts:118-126` | source-verified |
| Handler | `adviceSource(sourceId)`; sources snapshot maps `sellsRecommendation → conflictOfInterest`; no-source branch uses `advisorAdvice` | `src/farmbench/tools/registry/info-advice.ts:54-112` | source-verified |
| Engine mutation | `postLedgerEntry` only when cost > 0 (dealer cost 0 → no row); `finance.cashCents` re-read from ledger; `wellbeing.workedHoursToday += 0.25` when wellbeing present; `infoNetwork.adviceVisits += 1` | `info-advice.ts:205-252`; `src/farmbench/engine/ledger.ts:132` | source-verified |
| Scheduler / Night caller | None (read/advice tool; no work order, no Night consumer) | `src/farmbench/engine/tick.ts:26-43` (no advice slot) | source-verified |
| Persisted state + invariants | `infoNetwork.adviceVisits`, `wellbeing.workedHoursToday`; `assertStateInvariants` has no advice-specific check and none is needed | `src/farmbench/engine/state/types.ts:231`; `src/farmbench/engine/state/invariants.ts:89` | source-verified |
| Observation / alert | `get_advice` data carries `accuracy`, `bias`, `conflictOfInterest`, `lagDays`, `ownerHours`, `costCents`, `observation`, `freshnessDays`; `get_info_network` also publishes `adviceSources` | `info-advice.ts:254-271`; `src/farmbench/tools/registry/info-economy.ts:119-126` | source-verified |
| Ledger / NAV settlement | Zero fee → no cash or NAV effect; no asset/liability created | `info-advice.ts:205-224` | source-verified |
| Published constants | accuracy `0.65`, bias `0.2`, `costCents 0`, `lagDays 0`, `ownerHours 0.25`, `sellsRecommendation true`, `kind 'dealer'` | `src/farmbench/engine/info-network.ts:100-108` | source-verified |

## Full trace

`TOOL_REGISTRY` assembles `infoAdviceToolEntries` once (`registry.ts:124`); duplicate names throw at `registry.ts:434-438`. `providerVisibleTools()` keeps it (`registry.ts:520-522`), `exportToolSchemas()` projects a closed schema (`registry.ts:586-643`). `availableToolsForState` filters by phase (`registry.ts:498-517`); phase `*` includes morning/afternoon/evening. `invokeTool` (`dispatcher.ts:798`) computes a content-addressed idempotency key (`dispatcher.ts:775-793`), calls `validateToolArgs` (`dispatcher.ts:1169`, `tool-validation.ts:39-71`), then `tool.invoke(..., normalizeToolArgKeys(args), ...)` (`dispatcher.ts:1385-1389`). The handler resolves `source` / `sourceId` / `source_id` via `stringArgAny` (`info-advice.ts:56`) and confirms `adviceSource('equipment_dealer')` returns the exact published entry (`info-network.ts:100-108, 132-140`). The seller conflict is published as `conflictOfInterest` (`info-advice.ts:75, 268`) and as `AdviceObservation.conflictOfInterest` (`info-network.ts:285, 326`) and is discoverable before any paid action; no alias collapses it into `market_analyst` or `paid_weather_service` (`info-network.ts:109-128`). **Defects:** ED-04 (schema drops `sourceId`/`source_id`) and ED-11 (`engine/info-network.ts#get_advice` does not exist; the engine symbol is `adviceObservation`).
