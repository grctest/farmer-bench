# Stage 1 - Identity, service ID and discovery

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState` (default home-place farm), horizon 365 days / 1,460 ticks. Source-only audit; runtime behavior is **not re-probed** (no dispatcher probe was authorized). Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

Is the `equipment_dealer` one identifiable advice source with the stated profile, exposed exactly once through `get_advice` and the provider schema export, discoverable before the agent acts, and not aliased to another source?

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Dealer source row | read through `get_advice` | in `PUBLISHED_ADVICE_SOURCES` exactly once: id `equipment_dealer`, kind `dealer`, accuracy `0.65`, bias `0.20`, `costCents: 0`, `lagDays: 0`, `ownerHours: 0.25`, `sellsRecommendation: true` | no mutation - a published constant | none | none | `get_advice` source list and the compact `info` view publish all fields, including `sellsRecommendation`/`conflictOfInterest` | no cash (0c) | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` (line 51; entry 102-111) | source-verified |
| Source lookup | any dealer call | exact-id lookup, throws `RangeError` for unknown ids | `adviceSource` returns the row; no fuzzy/alias match | none | none | unknown id is refused `UNKNOWN_ID` with the available list | none | `src/farmbench/engine/info-network.ts#adviceSource` (135-143) | source-verified |
| Tool registration | `get_advice` | one entry in `infoAdviceToolEntries`, order 54, domain `observe`, action `get_advice`, phase `*`, `readOnly: false` (paid read) | `invoke(state,args,context)` | none | writes `extendedSystems.infoNetwork` counters and `adviceReads` | result carries `conflictOfInterest`, `accuracy`, `bias` | 0c fee posts no ledger entry (`visitCostCents <= 0` branch) | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (235; entry 236-805) | source-verified |
| Provider schema | native `get_advice` | hand-written closed schema, `additionalProperties: false`, properties include `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, `crop_id`, `field_id`, `herd_id`, `lot_id`, `machine_id`, `order_id`, `worker_id`, `work_order_id`, `yearIndex`, `fromDay`, `toDay` | `normalizeToolArgKeys` then `validateToolArgs` at the dispatcher boundary | none | none | n/a | n/a | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (247-271) | source-verified |
| Schema export | `exportToolSchemas()` | projects `providerVisibleTools()`; `get_advice` admitted (`placeholder !== true`, `agentSafe !== false`) and appears once | n/a | n/a | n/a | n/a | n/a | `src/farmbench/tools/registry.ts#exportToolSchemas` (1157-1218), `#providerVisibleTools` (968-970) | source-verified |
| State availability | `availableToolsForState(state, phase)` | no `available` predicate and no `prerequisite` on the `get_advice` entry; phase `*` so it is listed in every phase; the dispatcher still refuses non-read calls during Night | n/a | n/a | n/a | listed tool set | n/a | `src/farmbench/tools/registry.ts#availableToolsForState` (1054-1088) | source-verified |
| Alias isolation | tool-name lookup | `TOOL_NAME_ALIASES` holds only environment and consultation aliases; no advice-source alias maps `equipment_dealer` to `market_analyst` or `paid_weather_service` | `findTool` resolves canonically | none | none | n/a | n/a | `src/farmbench/tools/registry.ts#TOOL_NAME_ALIASES` (936-945), `src/farmbench/tools/input-schema-fallbacks.ts#ENV_TOOL_NAME_ALIASES` (16) | source-verified |
| Conflict disclosure | `get_advice`, `get_machinery_status` | `conflictOfInterest: source.sellsRecommendation` in the advice result (769) and the source list (370); `sellerConflict: adviceSource('equipment_dealer').sellsRecommendation` in the machinery status (671-673) | read-only | none | none | prompt cheat-sheet line 155 names `sellerConflict` | none | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`, `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (638) | source-verified |
| Counterparty identity | standing read | `COUNTERPARTY` has no dealer key; `counterpartyKind('equipment_dealer')` falls through to `unknown` | no reputation write on any dealer path | none | neutral default score 50 | n/a | no NAV effect | `src/farmbench/engine/reputation.ts#COUNTERPARTY` (16-40), `src/farmbench/engine/negotiation.ts#counterpartyKind` (32-67) | source-verified |

## Full trace

1. An agent enters `get_advice`. `TOOL_REGISTRY` contains exactly one `get_advice` (the registry asserts unique names at construction, `registry.ts` 908-917), and `providerVisibleTools()` admits it, so `exportToolSchemas()` publishes one entry with the hand-written schema.
2. `availableToolsForState` filters only by phase and state predicates; `get_advice` has neither, so it is advertised in every interactive phase.
3. The dispatcher validates the args against the closed schema, normalizes aliases (`source_id` -> `sourceId`), and calls the handler.
4. With `sourceId: 'equipment_dealer'`, the handler resolves the row through `adviceSource` (throws only for unknown ids) and builds the public `sources` array, which carries `conflictOfInterest: true` for the dealer.
5. The compact observation republishes every source's `accuracy`, `bias`, `costCents`, `lagDays`, `ownerHours` and `sellsRecommendation` (`observe.ts` 4157-4166), so the conflict is discoverable before any purchase call.
6. No alias table maps the dealer to another advice source, and no dealer path writes reputation: the counterparty list simply has no dealer key.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | One registry entry, correct domain/phase, provider-visible, closed schema admits the handler's arguments and aliases. |
| Reachable | **Pass** | No prerequisite, capacity, cash or certification gate on a free advice read; negative cash is explicitly allowed for a 0c read. |
| Executed | **Pass (source-verified)** | Dispatcher validation and normalization route to the one handler; the handler persists counters and a read. Not runtime-probed. |
| Effective | **Partial** | The accuracy/bias/conflict chain is applied to the read (stage 7), but the recommendation's context and economic effect are limited (EQD-07). |
| Observable/recoverable | **Pass** | Terms and conflict are published in the result and the observation; unknown sources are refused with the available-id list. |
| Settled/durable | **n/a** | No money moves for a 0c read. |
| Repeatable/economical | **Pass (source-verified)** | Per-day request key dedupes a repeat (`DUPLICATE_ADVICE_REQUEST`); the read expires after 3 days. |

## Findings touched

- EQD-10 (Low): `coveredBySubscription`/`subscriptionWaiver` are true for the free dealer without a subscription.
- EQD-15 (Low): no counterparty identity; standing neutrality is by omission.

## Verdict

**Pass for identity and discovery** (source-verified). The dealer is one correctly-shaped source, exposed exactly once, with its seller conflict visible at the point of choice and no alias collapsing it into another service. No runtime claim is made.
