# Stage 1 - Identity, service ID and discovery

**Result: Fully functional** for registration, identity and discovery. Two Low
findings (MA-110 alias asymmetry, MA-111 opening observation slice) limit, but do
not block, discovery.

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 1.1 | Exactly one `market_analyst` source exists in the published table, with accuracy 0.60, bias 0.10, fee 50,000c, lag 1 day, 0.25 owner-hours and `sellsRecommendation: false` (the no-conflict flag). | source-verified | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` lines 113-121 | Pass |
| 1.2 | The table has eight unique ids; no alias or duplicate collapses `market_analyst` into `equipment_dealer` or `paid_weather_service`. | source-verified | `src/farmbench/engine/info-network.ts#adviceSource` lines 134-143 (exact id match, throws otherwise); lines 51-132 | Pass |
| 1.3 | `get_advice` is registered exactly once, at order 54, domain `observe`, phase `*`, `readOnly: false`, with no placeholder flag and no alias entry. | source-verified | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` lines 235-242; `src/farmbench/tools/registry.ts` lines 144, 222 | Pass |
| 1.4 | `providerVisibleTools`/`exportToolSchemas` admit the entry through the single admission authority; no shadow `get_advice` exists in `TOOL_REGISTRY` or `ALIAS_TOOL_ENTRIES`. | source-verified | `src/farmbench/tools/registry.ts#isAgentAdmitted` lines 962-970; `#exportToolSchemas` lines 1157-1171; `TOOL_BY_NAME` uniqueness assert 907-917 | Pass |
| 1.5 | The exported schema is closed (`additionalProperties: false`) and admits every handler key: `source`, `sourceId`, `source_id`, `topic`, `crop_id`, `signalRef`, `adviceReadId`, `read_id`, plus the other entity ids and date fields the handler tolerates. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 247-271; handler reads lines 274-291 | Pass |
| 1.6 | `availableToolsForState` applies no `available` predicate or prerequisite domain to `get_advice`, so the phase index admits it in every phase with no hidden state. It is non-read-only, so the dispatcher's night and reflection windows still reject it there; those are specific, recoverable phase rejections, not hidden state. | source-verified | `src/farmbench/tools/registry.ts#availableToolsForState` lines 1053-1088; `lat.md/simulation.md` and `lat.md/tools.md` (night non-interactive; reflection limited to memory, `end_day`, `reflect` and read-only tools) | Pass |
| 1.7 | The no-conflict posture is discoverable: the source list and every paid result publish `conflictOfInterest`/`sellsRecommendation`, and the compact observation publishes the same flag. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 362-378, 769; `src/farmbench/engine/observe.ts` lines 4157-4166 | Pass |
| 1.8 | Dispatch accepts `cropId` for `get_advice` (alias expansion) but the handler reads only `crop_id`, so a camelCase-only caller silently gets corn. | source-verified | `src/farmbench/tools/registry.ts#aliasExpandedSchema` lines 416-432; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` line 277; `src/farmbench/tools/registry/info-advice.ts` line 278 | Fail (MA-110, Low) |
| 1.9 | In the opening state `extendedSystems.infoNetwork` is absent, so `buildObservation` emits no compact info slice (including `adviceSources`) until the first information purchase; discovery still works through the free `get_advice` read. | source-verified | `src/farmbench/engine/scenario.ts` lines 801-809; `src/farmbench/engine/observe.ts` lines 4112-4119; `src/farmbench/tools/registry/info-advice.ts` lines 389-435 | Partial (MA-111, Low) |

## Full trace

1. **Public tool/action and schema.** `get_advice` (`action: get_advice`),
   `inputSchema` object with `additionalProperties: false` and the property list
   in row 1.5; `source`/`sourceId`/`source_id` all name the provider,
   `topic` selects the read, `signalRef` reads a delivered signal and
   `adviceReadId`/`read_id` checks a retained read.
2. **Registration and availability predicate.** `infoAdviceToolEntries` order 54
   is spread into `orderedTools`; `availableToolsForState` has no per-tool gate
   for it and `isToolAvailableInPhase` admits phase `*`.
3. **Handler.** `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
   `invoke` resolves `sourceId = stringArgAny(input, 'source', 'sourceId', 'source_id')`,
   `topic = ... || 'price'`, `requestedCrop = stringArgAny(input, 'crop_id')`.
4. **Engine mutation.** None for a pure discovery call without `source`: the
   handler returns the same state with the free report (verified by the
   committed test `tests/market-advice-settlement.test.ts`, "a free read without
   a signal is a state no-op").
5. **Scheduler/Night caller.** Not applicable to discovery.
6. **Persisted state and invariants.** Nothing persisted on discovery;
   `assertStateInvariants` unchanged.
7. **Observation/alert.** The result lists all eight sources with accuracy,
   bias, cost, lag, owner-hours, conflict and subscription coverage, plus
   `freshnessDays`, `capBps`, `standingEffect: none` and `enablingTool`.
8. **Ledger/NAV settlement.** None.
9. **Repeat.** Deterministic and side-effect-free.

## Findings in this stage

- **MA-110 (Low)** - `cropId` alias accepted at the boundary but ignored by the
  handler. See [findings-and-fixes.md](findings-and-fixes.md#ma-110).
- **MA-111 (Low)** - the compact info observation is absent until an information
  purchase because the opening state has no `infoNetwork` seam.

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass (one entry, closed schema, no placeholder/shadow) |
| Reachable | Pass (no gate, opening cash pays the fee) |
| Executed | Pass for registration/discovery (handler is real; no side effect) |
| Effective | n/a (discovery only) |
| Observable and recoverable | Pass via `get_advice`; Partial via the default observation (MA-111) |
| Settled and durable | Pass (no state) |
| Repeatable and economical | Pass (free, deterministic) |

## Stage verdict

Fully functional. The analyst is one discoverable, correctly-parameterized
source with an honest no-conflict flag and a closed public schema; the two Low
issues are alias/observability polish, not identity failures.

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
