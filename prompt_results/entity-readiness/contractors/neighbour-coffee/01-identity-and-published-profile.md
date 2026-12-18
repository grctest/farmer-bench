# Stage 1 - Identity and published profile

**Question:** is `neighbour_coffee` a real, single, provider-visible advice source whose published
profile (id, kind, accuracy, bias, lag, owner hours, fee, conflict) is loaded, resolvable and disclosed
from the engine authority?

**Run record:** seed `farmbench-audit-neighbour-coffee-2026`, ruleset `realism_v1`, opening scenario
`standard`, horizon 365 days / 1,460 ticks. **Runtime not re-probed** (no operator authorisation for a
dispatcher probe; no tests or check chain run).

## Evidence matrix

| # | Gate / check | Expected | Observed in current source | Class | Verdict |
|---|---|---|---|---|---|
| 1 | E: exactly one registry entry | one `get_advice` entry | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` holds a single entry (order 54); `src/farmbench/tools/registry.ts#TOOL_REGISTRY` builds `TOOL_BY_NAME` and throws on a duplicate | source-verified | Pass |
| 2 | E: correct phase/domain | reachable in interactive phases | `get_advice` declares `phase: '*'`, `domain: 'observe'`, `action: 'get_advice'`, `readOnly: false` (`info-advice.ts` entry header) | source-verified | Pass |
| 3 | E: provider-visible | admitted by `isAgentAdmitted` | no `placeholder`/`agentSafe` flag; included by `src/farmbench/tools/registry.ts#providerVisibleTools` and `#exportToolSchemas` | source-verified | Pass |
| 4 | E: schema admits every handler argument and alias | `source`, `sourceId`, `source_id`, `topic`, `crop_id`, `signalRef`, `adviceReadId`, `read_id` accepted | all eight are declared on the hand-written `inputSchema`; `source_id` also mirrors to `sourceId` through `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` | source-verified | Pass (see NC-14 for the unused declared keys) |
| 5 | E: no placeholder or shadow registration | one live handler | no second `name: 'get_advice'` anywhere under `src/farmbench`; no alias entry maps to it | source-verified | Pass |
| 6 | R: active-domain / opening prerequisite | none hidden | entry has no `available(state)` predicate and no `prerequisite` domain; `src/farmbench/tools/registry.ts#availableToolsForState` therefore admits it in every phase (Night invocation is separately blocked for non-read-only tools) | source-verified | Pass |
| 7 | Identity: `PUBLISHED_ADVICE_SOURCES` loads `neighbour_coffee` | one row | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` first row: `{id:'neighbour_coffee', kind:'neighbour', accuracy:0.55, bias:0.08, costCents:0, lagDays:1, ownerHours:0.25, sellsRecommendation:false}` | source-verified | Pass |
| 8 | Identity: `adviceSource('neighbour_coffee')` resolves | returns the row | `src/farmbench/engine/info-network.ts#adviceSource` finds by id and throws `RangeError` only for an unknown id | source-verified | Pass |
| 9 | Identity: `get_advice` publishes the profile | id, kind, accuracy, bias, lag, owner hours visible | the `sources` array in `info-advice.ts` maps every `PUBLISHED_ADVICE_SOURCES` row to id/kind/accuracy/bias/costCents/lagDays/ownerHours/conflictOfInterest; a source read also returns `accuracy`, `bias`, `conflictOfInterest`, `ownerHours`, `publishedCostCents` and (when a signal is staged) `lagDays`/`publishedLagDays` | source-verified | Pass with caveat: `coveredBySubscription` is wrong for free sources (NC-13) and `lagDays` is absent from the read result when no signal is staged (NC-10) |

## Full trace

- **Public tool / action and exact schema:** `get_advice` (`info-advice.ts` order 54), hand-written closed
  `inputSchema` (`additionalProperties: false`) with `action`, `adviceReadId`, `read_id`, `signalRef`,
  `source`, `sourceId`, `source_id`, `topic`, `crop_id`, `field_id`, `herd_id`, `lot_id`, `machine_id`,
  `order_id`, `worker_id`, `work_order_id`, `yearIndex`, `fromDay`, `toDay`.
- **Registration and availability predicate:** spread from `infoAdviceToolEntries` into
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `availableToolsForState` applies phase lookup only
  (phase `'*'`), no state predicate, no prerequisite.
- **Handler:** `infoAdviceToolEntries[0].tool.invoke` (`info-advice.ts`).
- **Engine mutation:** the identity read itself resolves `PUBLISHED_ADVICE_SOURCES`, `adviceSource`,
  `adviceQualityMultiplier` and `adviceObservation` from `src/farmbench/engine/info-network.ts`.
- **Scheduler / Night caller:** no scheduler involvement for identity; `advanceAdviceNight` (Night
  finance pass, `src/farmbench/engine/finance-system.ts:185`) resolves any staged signal.
- **Persisted state and invariants:** the profile is a code constant, not farm state; the read id and
  values it produces are persisted on `extendedSystems.infoNetwork` and validated by
  `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState` and
  `.../invariants-sensing-marketing-water.ts#assertInfoNetworkExtendedState` through
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- **Observation / alert:** `src/farmbench/engine/observe.ts#buildObservation` publishes `adviceSources`
  from the same table (`observe.ts` info view) with `enablingTool: 'get_advice'`.
- **Ledger / NAV settlement:** none for identity; reading the table moves no cash and no NAV.
- **Exact source symbols:** `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`,
  `#AdviceSource`, `#adviceSource`; `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`;
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`,
  `#availableToolsForState`; `src/farmbench/engine/observe.ts#buildObservation`.
- **Evidence class:** source-verified for every row. No runtime call was made, so the exported-schema
  admission of a concrete call is not runtime-probed.

## Assessment

**Pass.** The source is one real registry entry, provider-visible, and its full profile is published both
by the tool and in the observation. Two disclosure defects are owned by later stages/findings: the
zero-cost "covered by subscription" label (NC-13) and the missing lag field on non-staged reads (NC-10).
